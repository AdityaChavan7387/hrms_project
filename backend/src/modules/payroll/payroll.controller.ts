import { Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';
import { createAuditLog } from '../../common/utils/audit';
import { getAttendanceSummary, calculatePayroll } from './payroll.service';

export const runPayroll = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);

    // Check attendance is locked
    const attLock = await prisma.attendanceLock.findUnique({ where: { month } });
    if (!attLock) throw new AppError(ErrorCodes.PAYROLL_ATTENDANCE_NOT_LOCKED, 'Attendance must be locked before running payroll', 400);

    // Check if payroll already exists and locked
    const existing = await prisma.payrollRun.findUnique({ where: { month } });
    if (existing?.status === 'LOCKED') throw new AppError(ErrorCodes.PAYROLL_ALREADY_LOCKED, 'Payroll is already locked', 400);

    const attendanceSummaries = await getAttendanceSummary(month);
    if (attendanceSummaries.length === 0) throw new AppError(ErrorCodes.PAYROLL_INVALID_MONTH, 'No attendance data found for this month', 400);

    const payrollRun = await prisma.$transaction(async (tx) => {
      const run = existing
        ? await tx.payrollRun.update({ where: { month }, data: { status: 'PROCESSED', processedById: req.user!.id, processedAt: new Date() } })
        : await tx.payrollRun.create({ data: { month, status: 'PROCESSED', processedById: req.user!.id, processedAt: new Date() } });

      // Delete existing payroll employees if re-processing
      if (existing) {
        await tx.payrollComponent.deleteMany({ where: { payrollEmployee: { payrollRunId: run.id } } });
        await tx.payrollEmployee.deleteMany({ where: { payrollRunId: run.id } });
      }

      for (const summary of attendanceSummaries) {
        try {
          const calc = await calculatePayroll(summary.employeeId, month, summary);

          const pe = await tx.payrollEmployee.create({
            data: {
              payrollRunId: run.id,
              employeeId: summary.employeeId,
              grossAmount: calc.grossAmount,
              payableDays: calc.payableDays,
              lopDays: calc.lopDays,
              lopAmount: calc.lopAmount,
              overtimeMinutes: calc.overtimeMinutes,
              overtimeAmount: calc.overtimeAmount,
              totalEarnings: calc.totalEarnings,
              totalDeductions: calc.totalDeductions,
              netPay: calc.netPay,
            },
          });

          await tx.payrollComponent.createMany({
            data: calc.components.map(c => ({
              payrollEmployeeId: pe.id,
              componentName: c.componentName,
              componentType: c.componentType,
              amount: c.amount,
            })),
          });

          // Create payslip record
          await tx.payslip.upsert({
            where: { payrollEmployeeId: pe.id },
            create: { employeeId: summary.employeeId, payrollRunId: run.id, payrollEmployeeId: pe.id },
            update: { generatedAt: new Date() },
          });
        } catch (e) {
          console.error(`Payroll calc failed for employee ${summary.employeeId}:`, e);
        }
      }

      return run;
    });

    await createAuditLog({
      entityType: 'PayrollRun',
      entityId: payrollRun.id,
      action: 'PAYROLL_RUN',
      afterData: { month, status: 'PROCESSED' },
      performedById: req.user!.id,
      ipAddress: req.ip,
    });

    // Create payroll audit
    await prisma.payrollAudit.create({
      data: {
        payrollRunId: payrollRun.id,
        action: 'PAYROLL_RUN',
        snapshot: { month, processedBy: req.user!.id, employeeCount: attendanceSummaries.length },
        performedById: req.user!.id,
      },
    });

    sendSuccess(res, payrollRun, 201);
  } catch (err) {
    next(err);
  }
};

export const lockPayroll = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);

    const run = await prisma.payrollRun.findUnique({ where: { month } });
    if (!run) throw new AppError(ErrorCodes.PAYROLL_NOT_FOUND, 'Payroll not found', 404);
    if (run.status === 'LOCKED') throw new AppError(ErrorCodes.PAYROLL_ALREADY_LOCKED, 'Payroll already locked', 400);

    const updated = await prisma.payrollRun.update({
      where: { month },
      data: { status: 'LOCKED', lockedById: req.user!.id, lockedAt: new Date() },
    });

    await prisma.payrollAudit.create({
      data: {
        payrollRunId: run.id,
        action: 'PAYROLL_LOCK',
        snapshot: { month, lockedBy: req.user!.id },
        performedById: req.user!.id,
      },
    });

    await createAuditLog({
      entityType: 'PayrollRun',
      entityId: run.id,
      action: 'PAYROLL_LOCK',
      afterData: { month, status: 'LOCKED' },
      performedById: req.user!.id,
      ipAddress: req.ip,
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
};

export const rerunPayroll = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);

    if (req.user!.role !== 'ADMIN') throw new AppError(ErrorCodes.PAYROLL_RERUN_REQUIRES_ADMIN, 'Only admin can re-run payroll', 403);

    const run = await prisma.payrollRun.findUnique({ where: { month } });
    if (!run) throw new AppError(ErrorCodes.PAYROLL_NOT_FOUND, 'Payroll not found', 404);

    // Reset to DRAFT to allow re-processing
    await prisma.payrollRun.update({ where: { month }, data: { status: 'DRAFT' } });

    await prisma.payrollAudit.create({
      data: {
        payrollRunId: run.id,
        action: 'PAYROLL_RERUN',
        snapshot: { month, rerunBy: req.user!.id, previousStatus: run.status },
        performedById: req.user!.id,
      },
    });

    sendSuccess(res, { message: 'Payroll reset to DRAFT. Run payroll again to process.' });
  } catch (err) {
    next(err);
  }
};

export const getPayrollRun = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const run = await prisma.payrollRun.findUnique({
      where: { id: req.params.id as string },
      include: {
        employees: {
          include: {
            employee: { select: { firstName: true, lastName: true, employeeCode: true, department: { select: { name: true } }, designation: { select: { title: true } } } },
            components: true,
          },
        },
      },
    });
    if (!run) throw new AppError(ErrorCodes.PAYROLL_NOT_FOUND, 'Payroll run not found', 404);
    sendSuccess(res, run);
  } catch (err) {
    next(err);
  }
};

export const getPayslip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month, employeeId } = req.query as Record<string, string>;

    let targetEmployeeId: string | undefined = employeeId;
    if (req.user!.role === 'EMPLOYEE') targetEmployeeId = req.user!.employeeId;

    const where: any = {};
    if (targetEmployeeId) where.employeeId = targetEmployeeId;
    if (month) {
      const run = await prisma.payrollRun.findUnique({ where: { month } });
      if (run) where.payrollRunId = run.id;
    }

    const payslips = await prisma.payslip.findMany({
      where,
      include: {
        employee: {
          include: {
            department: { select: { name: true } },
            designation: { select: { title: true } },
          },
        },
        payrollRun: { select: { month: true, status: true } },
        payrollEmployee: { include: { components: true } },
      },
      orderBy: { generatedAt: 'desc' },
    });

    sendSuccess(res, payslips);
  } catch (err) {
    next(err);
  }
};

export const getPayrollRegister = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = req.query as Record<string, string>;

    const where: any = {};
    if (month) {
      const run = await prisma.payrollRun.findUnique({ where: { month } });
      if (run) where.payrollRunId = run.id;
    }

    const employees = await prisma.payrollEmployee.findMany({
      where,
      include: {
        employee: {
          select: {
            employeeCode: true, firstName: true, lastName: true,
            department: { select: { name: true } },
            designation: { select: { title: true } },
          },
        },
        components: true,
        payrollRun: { select: { month: true, status: true } },
      },
      orderBy: { employee: { employeeCode: 'asc' } },
    });

    sendSuccess(res, employees);
  } catch (err) {
    next(err);
  }
};