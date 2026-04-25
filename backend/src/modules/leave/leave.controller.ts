import { Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';
import { createAuditLog } from '../../common/utils/audit';

const countBusinessDays = (start: Date, end: Date): number => {
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
};

export const applyLeave = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({
      leaveTypeId: z.string().uuid(),
      startDate: z.string(),
      endDate: z.string(),
      reason: z.string().min(5),
    }).parse(req.body);

    const employeeId = req.user!.employeeId;
    if (!employeeId) throw new AppError('NO_EMPLOYEE', 'No employee linked', 400);

    const start = new Date(data.startDate);
    const end = new Date(data.endDate);

    if (start > end) throw new AppError(ErrorCodes.LEAVE_INVALID_DATE, 'Start date must be before end date', 400);

    const totalDays = countBusinessDays(start, end);

    const leaveType = await prisma.leaveType.findUnique({ where: { id: data.leaveTypeId } });
    if (!leaveType) throw new AppError(ErrorCodes.LEAVE_NOT_FOUND, 'Leave type not found', 404);

    // Check balance for paid leave
    if (leaveType.isPaid && leaveType.code !== 'LOP') {
      const year = start.getFullYear();
      const balance = await prisma.leaveBalance.findUnique({
        where: { employeeId_leaveTypeId_year: { employeeId, leaveTypeId: data.leaveTypeId, year } },
      });
      const available = parseFloat(balance?.balance.toString() || '0');
      if (available < totalDays) {
        throw new AppError(ErrorCodes.LEAVE_INSUFFICIENT_BALANCE, `Insufficient leave balance. Available: ${available}, Requested: ${totalDays}`, 400);
      }
    }

    const leave = await prisma.leaveApplication.create({
      data: {
        employeeId,
        leaveTypeId: data.leaveTypeId,
        startDate: start,
        endDate: end,
        totalDays,
        reason: data.reason,
      },
    });

    sendSuccess(res, leave, 201);
  } catch (err) {
    next(err);
  }
};

export const getMyLeaves = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const leaves = await prisma.leaveApplication.findMany({
      where: { employeeId: req.user!.employeeId },
      include: { leaveType: true },
      orderBy: { appliedAt: 'desc' },
    });
    sendSuccess(res, leaves);
  } catch (err) {
    next(err);
  }
};

export const getTeamLeaves = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const where: any = { status: 'APPLIED' };
    if (req.user!.role === 'MANAGER') {
      const team = await prisma.employee.findMany({ where: { reportingManagerId: req.user!.employeeId }, select: { id: true } });
      where.employeeId = { in: team.map(e => e.id) };
    }

    const leaves = await prisma.leaveApplication.findMany({
      where,
      include: {
        employee: { select: { firstName: true, lastName: true, employeeCode: true } },
        leaveType: true,
      },
      orderBy: { appliedAt: 'desc' },
    });
    sendSuccess(res, leaves);
  } catch (err) {
    next(err);
  }
};

export const approveLeave = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
      const id = req.params.id as string;
      const leave = await prisma.leaveApplication.findUnique({
      where: { id },
      include: { leaveType: true },
    });
    if (!leave) throw new AppError(ErrorCodes.LEAVE_NOT_FOUND, 'Leave not found', 404);

    const year = leave.startDate.getFullYear();

    await prisma.$transaction(async (tx) => {
      await tx.leaveApplication.update({
        where: { id: leave.id },
        data: { status: 'APPROVED', approvedById: req.user!.id },
      });

      // Deduct from balance if paid leave
      if (leave.leaveType.isPaid) {
        const existing = await tx.leaveBalance.findUnique({
          where: { employeeId_leaveTypeId_year: { employeeId: leave.employeeId, leaveTypeId: leave.leaveTypeId, year } },
        });

        if (existing) {
          await tx.leaveBalance.update({
            where: { id: existing.id },
            data: {
              balance: { decrement: leave.totalDays as any },
              usedDays: { increment: leave.totalDays as any },
              lastUpdated: new Date(),
            },
          });
        }
      }
    });

    await createAuditLog({
      entityType: 'Leave',
      entityId: leave.id,
      action: 'LEAVE_APPROVE',
      afterData: { status: 'APPROVED' },
      performedById: req.user!.id,
      employeeId: leave.employeeId,
      ipAddress: req.ip,
    });

    sendSuccess(res, { message: 'Leave approved' });
  } catch (err) {
    next(err);
  }
};

export const rejectLeave = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const leave = await prisma.leaveApplication.findUnique({ where: { id } });
    if (!leave) throw new AppError(ErrorCodes.LEAVE_NOT_FOUND, 'Leave not found', 404);

    await prisma.leaveApplication.update({
      where: { id: leave.id },
      data: { status: 'REJECTED', rejectedById: req.user!.id },
    });

    await createAuditLog({
      entityType: 'Leave',
      entityId: leave.id,
      action: 'LEAVE_REJECT',
      afterData: { status: 'REJECTED' },
      performedById: req.user!.id,
      employeeId: leave.employeeId,
      ipAddress: req.ip,
    });

    sendSuccess(res, { message: 'Leave rejected' });
  } catch (err) {
    next(err);
  }
};

export const getLeaveBalance = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employeeId = req.params.employeeId as string;

    if (req.user!.role === 'EMPLOYEE' && req.user!.employeeId !== employeeId) {
      throw new AppError(ErrorCodes.LEAVE_ACCESS_DENIED, 'Access denied', 403);
    }

    const year = new Date().getFullYear();
    const balances = await prisma.leaveBalance.findMany({
      where: { employeeId, year },
      include: { leaveType: true },
    });

    sendSuccess(res, balances);
  } catch (err) {
    next(err);
  }
};