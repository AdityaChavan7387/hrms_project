import { Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { sendSuccess, sendList } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';
import { createAuditLog } from '../../common/utils/audit';
import { calculateDailyAttendance } from './attendance.service';

export const punch = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { punchType, source } = z.object({
      punchType: z.enum(['IN', 'OUT']),
      source: z.enum(['WEB', 'MOBILE', 'BIOMETRIC', 'API']).default('WEB'),
    }).parse(req.body);

    const employeeId = req.user!.employeeId;
    if (!employeeId) throw new AppError('NO_EMPLOYEE', 'No employee linked to account', 400);

    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee || employee.status !== 'ACTIVE') {
      throw new AppError(ErrorCodes.ATT_EMPLOYEE_INACTIVE, 'Employee is not active', 400);
    }

    // Check if attendance is locked for today
    const today = new Date();
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const lock = await prisma.attendanceLock.findUnique({ where: { month } });
    if (lock) throw new AppError(ErrorCodes.ATT_LOCKED, 'Attendance is locked for this period', 400);

    // Get today's punches
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date();
    dayEnd.setUTCHours(23, 59, 59, 999);

    const todayPunches = await prisma.attendancePunch.findMany({
      where: { employeeId, punchTime: { gte: dayStart, lte: dayEnd } },
      orderBy: { punchTime: 'asc' },
    });

    // Validate punch sequence
    const lastPunch = todayPunches[todayPunches.length - 1];
    if (punchType === 'IN' && lastPunch?.punchType === 'IN') {
      throw new AppError(ErrorCodes.ATT_DOUBLE_IN, 'Already punched in', 400);
    }
    if (punchType === 'OUT' && (!lastPunch || lastPunch.punchType === 'OUT')) {
      throw new AppError(ErrorCodes.ATT_OUT_WITHOUT_IN, 'No punch-in found', 400);
    }

    const punchRecord = await prisma.attendancePunch.create({
      data: { employeeId, punchTime: new Date(), punchType, source },
    });

    // Recalculate daily attendance
    const calc = await calculateDailyAttendance(employeeId, new Date());
    if (calc) {
      await prisma.attendanceDaily.upsert({
        where: { employeeId_attendanceDate: { employeeId, attendanceDate: dayStart } },
        create: {
          employeeId,
          attendanceDate: dayStart,
          shiftId: employee.shiftId,
          status: calc.status,
          workMinutes: calc.workMinutes,
          lateMinutes: calc.lateMinutes,
          earlyMinutes: calc.earlyMinutes,
          overtimeMinutes: calc.overtimeMinutes,
          firstInTime: calc.firstInTime,
          lastOutTime: calc.lastOutTime,
        },
        update: {
          status: calc.status,
          workMinutes: calc.workMinutes,
          lateMinutes: calc.lateMinutes,
          earlyMinutes: calc.earlyMinutes,
          overtimeMinutes: calc.overtimeMinutes,
          firstInTime: calc.firstInTime,
          lastOutTime: calc.lastOutTime,
        },
      });
    }

    sendSuccess(res, punchRecord, 201);
  } catch (err) {
    next(err);
  }
};

export const getDailyAttendance = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { employeeId, month, page = '1', limit = '31' } = req.query as Record<string, string>;

    let targetEmployeeId = employeeId;
    if (req.user!.role === 'EMPLOYEE') {
      let targetEmployeeId: string | undefined = employeeId;
    }

    const where: any = {};
    if (targetEmployeeId) where.employeeId = targetEmployeeId;
    if (month) {
      const [y, m] = month.split('-');
      const start = new Date(`${y}-${m}-01`);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      where.attendanceDate = { gte: start, lt: end };
    }

    const [records, total] = await Promise.all([
      prisma.attendanceDaily.findMany({
        where,
        include: {
          employee: { select: { firstName: true, lastName: true, employeeCode: true } },
          shift: { select: { name: true, startTime: true, endTime: true } },
        },
        orderBy: { attendanceDate: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
      }),
      prisma.attendanceDaily.count({ where }),
    ]);

    sendList(res, records, { page: parseInt(page), limit: parseInt(limit), total });
  } catch (err) {
    next(err);
  }
};

export const processAttendanceForDay = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { date } = z.object({ date: z.string() }).parse(req.body);
    const targetDate = new Date(date);

    const employees = await prisma.employee.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });

    let processed = 0;
    for (const emp of employees) {
      const calc = await calculateDailyAttendance(emp.id, targetDate);
      if (calc) {
        const dayStart = new Date(date);
        dayStart.setUTCHours(0, 0, 0, 0);
        await prisma.attendanceDaily.upsert({
          where: { employeeId_attendanceDate: { employeeId: emp.id, attendanceDate: dayStart } },
          create: {
            employeeId: emp.id,
            attendanceDate: dayStart,
            status: calc.status,
            workMinutes: calc.workMinutes,
            lateMinutes: calc.lateMinutes,
            earlyMinutes: calc.earlyMinutes,
            overtimeMinutes: calc.overtimeMinutes,
            firstInTime: calc.firstInTime,
            lastOutTime: calc.lastOutTime,
          },
          update: {
            status: calc.status,
            workMinutes: calc.workMinutes,
            lateMinutes: calc.lateMinutes,
            earlyMinutes: calc.earlyMinutes,
            overtimeMinutes: calc.overtimeMinutes,
            firstInTime: calc.firstInTime,
            lastOutTime: calc.lastOutTime,
          },
        });
        processed++;
      }
    }

    sendSuccess(res, { message: `Processed attendance for ${processed} employees`, date });
  } catch (err) {
    next(err);
  }
};

export const lockAttendance = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);

    const existing = await prisma.attendanceLock.findUnique({ where: { month } });
    if (existing) throw new AppError(ErrorCodes.ATT_LOCKED, 'Attendance already locked for this month', 400);

    await prisma.$transaction(async (tx) => {
      await tx.attendanceLock.create({
        data: { month, lockedById: req.user!.id },
      });

      const [y, m] = month.split('-');
      const start = new Date(`${y}-${m}-01`);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);

      await tx.attendanceDaily.updateMany({
        where: { attendanceDate: { gte: start, lt: end } },
        data: { isLocked: true },
      });
    });

    await createAuditLog({
      entityType: 'Attendance',
      entityId: month,
      action: 'ATTENDANCE_LOCK',
      afterData: { month },
      performedById: req.user!.id,
      ipAddress: req.ip,
    });

    sendSuccess(res, { message: `Attendance locked for ${month}` });
  } catch (err) {
    next(err);
  }
};

export const createRegularization = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({
      attendanceDate: z.string(),
      reason: z.string().min(10),
      requestedIn: z.string().optional(),
      requestedOut: z.string().optional(),
    }).parse(req.body);

    const employeeId = req.user!.employeeId;
    if (!employeeId) throw new AppError('NO_EMPLOYEE', 'No employee linked', 400);

    // Check if locked
    const date = new Date(data.attendanceDate);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const lock = await prisma.attendanceLock.findUnique({ where: { month } });
    if (lock) throw new AppError(ErrorCodes.ATT_LOCKED, 'Cannot regularize locked attendance', 400);

    const reg = await prisma.attendanceRegularization.create({
      data: {
        employeeId,
        attendanceDate: new Date(data.attendanceDate),
        reason: data.reason,
        requestedIn: data.requestedIn ? new Date(data.requestedIn) : undefined,
        requestedOut: data.requestedOut ? new Date(data.requestedOut) : undefined,
      },
    });

    sendSuccess(res, reg, 201);
  } catch (err) {
    next(err);
  }
};

export const getRegularizations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const where: any = {};
    if (req.user!.role === 'EMPLOYEE') {
      where.employeeId = req.user!.employeeId;
    }

    const regs = await prisma.attendanceRegularization.findMany({
      where,
      include: { employee: { select: { firstName: true, lastName: true, employeeCode: true } } },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, regs);
  } catch (err) {
    next(err);
  }
};

export const approveRegularization = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const reg = await prisma.attendanceRegularization.findUnique({ where: { id } });
    if (!reg) throw new AppError(ErrorCodes.ATT_NOT_FOUND, 'Regularization not found', 404);

    await prisma.$transaction(async (tx) => {
      await tx.attendanceRegularization.update({
        where: { id },
        data: { status: 'APPROVED', approvedById: req.user!.id, approvedAt: new Date() },
      });

      // Update attendance_daily with regularized times
      if (reg.requestedIn || reg.requestedOut) {
        const dayStart = new Date(reg.attendanceDate);
        dayStart.setUTCHours(0, 0, 0, 0);

        await tx.attendanceDaily.upsert({
          where: { employeeId_attendanceDate: { employeeId: reg.employeeId, attendanceDate: dayStart } },
          create: {
            employeeId: reg.employeeId,
            attendanceDate: dayStart,
            status: 'P',
            workMinutes: 480,
            isRegularized: true,
            firstInTime: reg.requestedIn,
            lastOutTime: reg.requestedOut,
          },
          update: {
            isRegularized: true,
            ...(reg.requestedIn && { firstInTime: reg.requestedIn }),
            ...(reg.requestedOut && { lastOutTime: reg.requestedOut }),
            status: 'P',
          },
        });
      }
    });

    await createAuditLog({
      entityType: 'AttendanceRegularization',
      entityId: id,
      action: 'ATTENDANCE_REGULARIZE',
      afterData: { status: 'APPROVED' },
      performedById: req.user!.id,
      ipAddress: req.ip,
    });

    sendSuccess(res, { message: 'Regularization approved' });
  } catch (err) {
    next(err);
  }
};

export const rejectRegularization = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    await prisma.attendanceRegularization.update({
      where: { id },
      data: { status: 'REJECTED' },
    });
    sendSuccess(res, { message: 'Regularization rejected' });
  } catch (err) {
    next(err);
  }
};