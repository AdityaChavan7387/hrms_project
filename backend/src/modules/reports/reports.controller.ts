import { Response, NextFunction } from 'express';
import prisma from '../../prisma/client';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';

export const attendanceSummary = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month, departmentId } = req.query as Record<string, string>;

    const empWhere: any = { status: 'ACTIVE' };
    if (departmentId) empWhere.departmentId = departmentId;

    const employees = await prisma.employee.findMany({
      where: empWhere,
      select: { id: true, firstName: true, lastName: true, employeeCode: true, department: { select: { name: true } } },
    });

    const results = await Promise.all(employees.map(async emp => {
      const where: any = { employeeId: emp.id };
      if (month) {
        const [y, m] = month.split('-');
        const start = new Date(`${y}-${m}-01`);
        const end = new Date(start); end.setMonth(end.getMonth() + 1);
        where.attendanceDate = { gte: start, lt: end };
      }

      const records = await prisma.attendanceDaily.findMany({ where });

      return {
        employee: emp,
        presentDays: records.filter(r => r.status === 'P').length,
        absentDays: records.filter(r => r.status === 'A').length,
        halfDays: records.filter(r => r.status === 'HD').length,
        lopDays: records.filter(r => r.status === 'LOP').length,
        lateMinutes: records.reduce((s, r) => s + r.lateMinutes, 0),
        overtimeMinutes: records.reduce((s, r) => s + r.overtimeMinutes, 0),
      };
    }));

    sendSuccess(res, results);
  } catch (err) { next(err); }
};

export const leaveBalance = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const year = parseInt(req.query.year as string) || new Date().getFullYear();
    const balances = await prisma.leaveBalance.findMany({
      where: { year },
      include: {
        employee: { select: { firstName: true, lastName: true, employeeCode: true } },
        leaveType: { select: { name: true, code: true } },
      },
    });
    sendSuccess(res, balances);
  } catch (err) { next(err); }
};

export const payrollRegisterReport = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = req.query as Record<string, string>;
    const run = month ? await prisma.payrollRun.findUnique({ where: { month } }) : null;

    const employees = await prisma.payrollEmployee.findMany({
      where: run ? { payrollRunId: run.id } : {},
      include: {
        employee: { select: { employeeCode: true, firstName: true, lastName: true, department: { select: { name: true } } } },
        payrollRun: { select: { month: true } },
      },
    });

    sendSuccess(res, employees);
  } catch (err) { next(err); }
};

export const deptPayrollCost = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = req.query as Record<string, string>;
    const run = month ? await prisma.payrollRun.findUnique({ where: { month } }) : null;
    if (!run) { sendSuccess(res, []); return; }

    const data = await prisma.payrollEmployee.groupBy({
      by: ['employeeId'],
      where: { payrollRunId: run.id },
      _sum: { grossAmount: true, netPay: true },
    });

    // Enrich with department
    const employees = await prisma.employee.findMany({
      where: { id: { in: data.map(d => d.employeeId) } },
      select: { id: true, department: { select: { id: true, name: true } } },
    });

    const deptMap = new Map<string, { name: string; count: number; totalGross: number; totalNet: number }>();

    for (const d of data) {
      const emp = employees.find(e => e.id === d.employeeId);
      const deptName = emp?.department?.name || 'Unknown';
      const deptId = emp?.department?.id || 'unknown';
      if (!deptMap.has(deptId)) deptMap.set(deptId, { name: deptName, count: 0, totalGross: 0, totalNet: 0 });
      const entry = deptMap.get(deptId)!;
      entry.count++;
      entry.totalGross += parseFloat(d._sum.grossAmount?.toString() || '0');
      entry.totalNet += parseFloat(d._sum.netPay?.toString() || '0');
    }

    sendSuccess(res, Array.from(deptMap.entries()).map(([id, v]) => ({ departmentId: id, ...v })));
  } catch (err) { next(err); }
};

export const auditLogs = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        include: { performedBy: { select: { email: true, role: true } } },
        orderBy: { performedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count(),
    ]);

    res.json({ success: true, data: logs, pagination: { page, limit, total } });
  } catch (err) { next(err); }
};