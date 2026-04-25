import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';

// Parse time string "HH:MM" to minutes since midnight
export const timeToMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

// Calculate attendance for a specific employee on a date
export const calculateDailyAttendance = async (employeeId: string, date: Date) => {
  const dateStr = date.toISOString().split('T')[0];
  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);

  // For night shifts, we need to look across days
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: { shift: true },
  });

  if (!employee || !employee.shift) return null;

  const shift = employee.shift;

  // Get punches for this date (and next day for night shift)
  let punchStart = dayStart;
  let punchEnd = dayEnd;
  if (shift.isNightShift) {
    punchEnd = new Date(`${dateStr}T23:59:59.999Z`);
    punchEnd.setDate(punchEnd.getDate() + 1);
  }

  const punches = await prisma.attendancePunch.findMany({
    where: {
      employeeId,
      punchTime: { gte: punchStart, lte: punchEnd },
    },
    orderBy: { punchTime: 'asc' },
  });

  if (punches.length === 0) {
    return {
      status: 'A' as const,
      workMinutes: 0,
      lateMinutes: 0,
      earlyMinutes: 0,
      overtimeMinutes: 0,
      firstInTime: null,
      lastOutTime: null,
    };
  }

  // Pair IN/OUT punches into sessions
  let sessions: { in: Date; out: Date }[] = [];
  let lastIn: Date | null = null;

  for (const punch of punches) {
    if (punch.punchType === 'IN') {
      lastIn = punch.punchTime;
    } else if (punch.punchType === 'OUT' && lastIn) {
      sessions.push({ in: lastIn, out: punch.punchTime });
      lastIn = null;
    }
  }

  if (sessions.length === 0) {
    return {
      status: 'A' as const,
      workMinutes: 0,
      lateMinutes: 0,
      earlyMinutes: 0,
      overtimeMinutes: 0,
      firstInTime: null,
      lastOutTime: null,
    };
  }

  const totalWorkMinutes = sessions.reduce((sum, s) => {
    return sum + Math.floor((s.out.getTime() - s.in.getTime()) / 60000);
  }, 0);

  const shiftDurationMinutes = (() => {
    const startMins = timeToMinutes(shift.startTime);
    let endMins = timeToMinutes(shift.endTime);
    if (shift.isNightShift && endMins < startMins) endMins += 1440;
    return endMins - startMins - shift.breakMinutes;
  })();

  const halfDayThreshold = shiftDurationMinutes / 2;

  let status: 'P' | 'A' | 'HD' | 'LOP';
  if (totalWorkMinutes === 0) status = 'A';
  else if (totalWorkMinutes < halfDayThreshold) status = 'HD';
  else status = 'P';

  const firstIn = sessions[0].in;
  const lastOut = sessions[sessions.length - 1].out;

  // Calculate late minutes
  const shiftStartDate = new Date(dateStr);
  const [sh, sm] = shift.startTime.split(':').map(Number);
  shiftStartDate.setUTCHours(sh, sm, 0, 0);
  const lateMinutes = Math.max(
    0,
    Math.floor((firstIn.getTime() - shiftStartDate.getTime()) / 60000) - shift.graceMinutes
  );

  // Calculate early minutes
  const shiftEndDate = new Date(dateStr);
  const [eh, em] = shift.endTime.split(':').map(Number);
  shiftEndDate.setUTCHours(eh, em, 0, 0);
  if (shift.isNightShift) shiftEndDate.setDate(shiftEndDate.getDate() + 1);
  const earlyMinutes = Math.max(0, Math.floor((shiftEndDate.getTime() - lastOut.getTime()) / 60000));

  const overtimeMinutes = Math.max(0, totalWorkMinutes - shiftDurationMinutes - shift.breakMinutes);

  return {
    status,
    workMinutes: totalWorkMinutes,
    lateMinutes,
    earlyMinutes,
    overtimeMinutes,
    firstInTime: firstIn,
    lastOutTime: lastOut,
  };
};