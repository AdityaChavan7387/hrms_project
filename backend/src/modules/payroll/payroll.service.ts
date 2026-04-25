import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { Prisma } from "@prisma/client";

interface AttendanceSummary {
  employeeId: string;
  payableDays: number;
  lopDays: number;
  overtimeMinutes: number;
}

export const getAttendanceSummary = async (month: string): Promise<AttendanceSummary[]> => {
  const [y, m] = month.split('-');
  const start = new Date(`${y}-${m}-01`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  const records = await prisma.attendanceDaily.findMany({
    where: { attendanceDate: { gte: start, lt: end }, isLocked: true },
  });

  const summaryMap = new Map<string, AttendanceSummary>();

  for (const rec of records) {
    if (!summaryMap.has(rec.employeeId)) {
      summaryMap.set(rec.employeeId, { employeeId: rec.employeeId, payableDays: 0, lopDays: 0, overtimeMinutes: 0 });
    }
    const s = summaryMap.get(rec.employeeId)!;
    if (rec.status === 'P') s.payableDays += 1;
    else if (rec.status === 'HD') { s.payableDays += 0.5; s.lopDays += 0.5; }
    else if (rec.status === 'A' || rec.status === 'LOP') s.lopDays += 1;
    s.overtimeMinutes += rec.overtimeMinutes;
  }

  return Array.from(summaryMap.values());
};

export const calculatePayroll = async (employeeId: string, month: string, attendanceSummary: AttendanceSummary) => {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: {
      salaryStructure: { include: { components: { where: { isActive: true } } } },
      location: true,
    },
  });

  if (!employee) throw new AppError(ErrorCodes.EMP_NOT_FOUND, `Employee ${employeeId} not found`, 404);
  if (!employee.salaryStructure) throw new AppError(ErrorCodes.PAYROLL_MISSING_SALARY_STRUCTURE, `No salary structure for employee ${employeeId}`, 400);

  const [y, m] = month.split('-');
  const daysInMonth = new Date(parseInt(y), parseInt(m), 0).getDate();

  // Count working days (exclude Sundays; simplified - weekends could be shift-based)
  let workingDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const day = new Date(parseInt(y), parseInt(m) - 1, d).getDay();
    if (day !== 0) workingDays++; // exclude Sundays
  }

  // Get gross from EARNING components
  const earnings = employee.salaryStructure.components.filter(c => c.componentType === 'EARNING');
  const deductions = employee.salaryStructure.components.filter(c => c.componentType === 'DEDUCTION');

  const grossAmount = earnings.reduce((sum, c) => sum + parseFloat(c.amount.toString()), 0);

  const dailySalary = grossAmount / workingDays;
  const lopAmount = dailySalary * attendanceSummary.lopDays;
  const payableGross = grossAmount - lopAmount;

  // Find basic for OT calculation
  const basic = earnings.find(c => c.componentName.toUpperCase() === 'BASIC')?.amount || new Prisma.Decimal(0);
  const basicNum = parseFloat(basic.toString());
  const shiftHours = 9; // configurable later
  const hourlyRate = basicNum / (workingDays * shiftHours);
  const overtimeHours = attendanceSummary.overtimeMinutes / 60;
  const overtimePay = hourlyRate * overtimeHours * 1.5;

  // Scaled earnings
  const scaledEarnings = earnings.map(c => {
    const originalAmount = parseFloat(c.amount.toString());
    const scaledAmount = (originalAmount / grossAmount) * payableGross;
    return { componentName: c.componentName, componentType: 'EARNING' as const, amount: Math.round(scaledAmount * 100) / 100 };
  });

  // Deductions
  const pfBasic = Math.min(basicNum * 0.12, 1800); // PF cap
  const calculatedDeductions = deductions.map(c => {
    let amount = parseFloat(c.amount.toString());
    if (c.componentName.toUpperCase() === 'PF') amount = pfBasic;
    return { componentName: c.componentName, componentType: 'DEDUCTION' as const, amount: Math.round(amount * 100) / 100 };
  });

  const totalEarnings = scaledEarnings.reduce((s, c) => s + c.amount, 0) + overtimePay;
  const totalDeductions = calculatedDeductions.reduce((s, c) => s + c.amount, 0);
  const netPay = totalEarnings - totalDeductions;

  return {
    grossAmount: Math.round(grossAmount * 100) / 100,
    payableDays: attendanceSummary.payableDays,
    lopDays: attendanceSummary.lopDays,
    lopAmount: Math.round(lopAmount * 100) / 100,
    overtimeMinutes: attendanceSummary.overtimeMinutes,
    overtimeAmount: Math.round(overtimePay * 100) / 100,
    totalEarnings: Math.round(totalEarnings * 100) / 100,
    totalDeductions: Math.round(totalDeductions * 100) / 100,
    netPay: Math.round(netPay * 100) / 100,
    components: [...scaledEarnings, ...calculatedDeductions],
  };
};