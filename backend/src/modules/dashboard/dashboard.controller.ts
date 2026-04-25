import { Response, NextFunction } from 'express';
import prisma from '../../prisma/client';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';

export const getDashboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const [
      totalEmployees, activeEmployees, presentToday,
      pendingLeaves, pendingRegularizations, currentPayroll
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: 'ACTIVE' } }),
      prisma.attendanceDaily.count({ where: { attendanceDate: today, status: 'P' } }),
      prisma.leaveApplication.count({ where: { status: 'APPLIED' } }),
      prisma.attendanceRegularization.count({ where: { status: 'APPLIED' } }),
      prisma.payrollRun.findUnique({ where: { month } }),
    ]);

    sendSuccess(res, {
      totalEmployees,
      activeEmployees,
      presentToday,
      pendingLeaves,
      pendingRegularizations,
      currentPayrollStatus: currentPayroll?.status || 'NOT_STARTED',
      month,
    });
  } catch (err) {
    next(err);
  }
};