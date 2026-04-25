export interface User {
  id: string;
  email: string;
  role: 'EMPLOYEE' | 'MANAGER' | 'HR' | 'ADMIN';
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
}

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  joiningDate: string;
  status: 'DRAFT' | 'ACTIVE' | 'ON_NOTICE' | 'EXITED' | 'ARCHIVED';
  employmentType: string;
  department?: { id: string; name: string };
  designation?: { id: string; title: string };
  location?: { id: string; name: string };
  reportingManager?: { id: string; firstName: string; lastName: string };
}

export interface AttendanceDaily {
  id: string;
  employeeId: string;
  attendanceDate: string;
  status: 'P' | 'A' | 'HD' | 'LOP';
  workMinutes: number;
  lateMinutes: number;
  earlyMinutes: number;
  overtimeMinutes: number;
  firstInTime?: string;
  lastOutTime?: string;
  isLocked: boolean;
  isRegularized: boolean;
  employee?: { firstName: string; lastName: string; employeeCode: string };
  shift?: { name: string; startTime: string; endTime: string };
}

export interface LeaveApplication {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: 'APPLIED' | 'MANAGER_APPROVED' | 'HR_APPROVED' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  appliedAt: string;
  employee?: { firstName: string; lastName: string; employeeCode: string };
  leaveType?: { name: string; code: string };
}

export interface LeaveBalance {
  id: string;
  leaveTypeId: string;
  balance: number;
  usedDays: number;
  year: number;
  leaveType: { name: string; code: string };
}

export interface PayrollRun {
  id: string;
  month: string;
  status: 'DRAFT' | 'PROCESSED' | 'LOCKED';
  processedAt?: string;
  lockedAt?: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  _count?: { employees: number };
}

export interface Designation {
  id: string;
  title: string;
  level: number;
  isActive: boolean;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  graceMinutes: number;
  isNightShift: boolean;
  isActive: boolean;
}