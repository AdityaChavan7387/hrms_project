import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  console.log('🌱 Seeding database...');

  // Clean up in order
  await prisma.auditLog.deleteMany();
  await prisma.payrollAudit.deleteMany();
  await prisma.payslip.deleteMany();
  await prisma.payrollComponent.deleteMany();
  await prisma.payrollEmployee.deleteMany();
  await prisma.payrollRun.deleteMany();
  await prisma.leaveBalance.deleteMany();
  await prisma.leaveApplication.deleteMany();
  await prisma.attendanceRegularization.deleteMany();
  await prisma.attendanceDaily.deleteMany();
  await prisma.attendanceLock.deleteMany();
  await prisma.attendancePunch.deleteMany();
  await prisma.employee.updateMany({ data: { userId: null } });
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.salaryComponent.deleteMany();
  await prisma.salaryStructure.deleteMany();
  await prisma.leaveType.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.shift.deleteMany();
  await prisma.department.deleteMany();
  await prisma.designation.deleteMany();
  await prisma.location.deleteMany();

  // Locations
  const pune = await prisma.location.create({ data: { name: 'Pune Office', country: 'India', state: 'Maharashtra', timezone: 'Asia/Kolkata' } });
  const satara = await prisma.location.create({ data: { name: 'Satara Office', country: 'India', state: 'Maharashtra', timezone: 'Asia/Kolkata' } });

  // Departments
  const engineering = await prisma.department.create({ data: { code: 'ENG', name: 'Engineering' } });
  const hr = await prisma.department.create({ data: { code: 'HR', name: 'Human Resources' } });
  const finance = await prisma.department.create({ data: { code: 'FIN', name: 'Finance' } });
  const ops = await prisma.department.create({ data: { code: 'OPS', name: 'Operations' } });

  // Designations
  const swe = await prisma.designation.create({ data: { title: 'Software Engineer', level: 3 } });
  const hrExec = await prisma.designation.create({ data: { title: 'HR Executive', level: 2 } });
  const finMgr = await prisma.designation.create({ data: { title: 'Finance Manager', level: 4 } });
  const opsMgr = await prisma.designation.create({ data: { title: 'Operations Manager', level: 4 } });
  const admin = await prisma.designation.create({ data: { title: 'System Administrator', level: 5 } });

  // Shifts
  const generalShift = await prisma.shift.create({
    data: { name: 'General Shift', startTime: '09:00', endTime: '18:00', breakMinutes: 60, graceMinutes: 15, isNightShift: false },
  });
  const nightShift = await prisma.shift.create({
    data: { name: 'Night Shift', startTime: '22:00', endTime: '06:00', breakMinutes: 30, graceMinutes: 15, isNightShift: true },
  });

  // Leave Types
  const cl = await prisma.leaveType.create({ data: { code: 'CL', name: 'Casual Leave', isPaid: true, maxBalance: 12, carryForward: false } });
  const sl = await prisma.leaveType.create({ data: { code: 'SL', name: 'Sick Leave', isPaid: true, maxBalance: 12, carryForward: false } });
  const el = await prisma.leaveType.create({ data: { code: 'EL', name: 'Earned Leave', isPaid: true, maxBalance: 30, carryForward: true } });
  const lop = await prisma.leaveType.create({ data: { code: 'LOP', name: 'Leave Without Pay', isPaid: false, maxBalance: 365, carryForward: false } });
  const wfh = await prisma.leaveType.create({ data: { code: 'WFH', name: 'Work From Home', isPaid: true, maxBalance: 52, carryForward: false } });

  // Holidays 2025
  await prisma.holiday.createMany({
    data: [
      { date: new Date('2025-01-26'), name: 'Republic Day', locationId: pune.id },
      { date: new Date('2025-08-15'), name: 'Independence Day', locationId: pune.id },
      { date: new Date('2025-10-02'), name: 'Gandhi Jayanti', locationId: pune.id },
      { date: new Date('2025-11-01'), name: 'Diwali', locationId: pune.id },
      { date: new Date('2025-12-25'), name: 'Christmas', locationId: pune.id },
    ],
  });

  // Salary Structure for Software Engineer (50k gross)
  const salStruct50k = await prisma.salaryStructure.create({
    data: {
      name: 'Software Engineer - 50K',
      effectiveFrom: new Date('2024-01-01'),
      components: {
        create: [
          { componentName: 'BASIC', componentType: 'EARNING', amount: 20000, percentage: 40 },
          { componentName: 'HRA', componentType: 'EARNING', amount: 8000, percentage: 16 },
          { componentName: 'ALLOWANCES', componentType: 'EARNING', amount: 22000, percentage: 44 },
          { componentName: 'PF', componentType: 'DEDUCTION', amount: 2400, percentage: 12, calculationRule: '12% of BASIC' },
          { componentName: 'PROFESSIONAL_TAX', componentType: 'DEDUCTION', amount: 200, calculationRule: 'FIXED' },
        ],
      },
    },
  });

  // Salary Structure for HR (35k)
  const salStruct35k = await prisma.salaryStructure.create({
    data: {
      name: 'HR Executive - 35K',
      effectiveFrom: new Date('2024-01-01'),
      components: {
        create: [
          { componentName: 'BASIC', componentType: 'EARNING', amount: 15000, percentage: 43 },
          { componentName: 'HRA', componentType: 'EARNING', amount: 6000, percentage: 17 },
          { componentName: 'ALLOWANCES', componentType: 'EARNING', amount: 14000, percentage: 40 },
          { componentName: 'PF', componentType: 'DEDUCTION', amount: 1800, percentage: 12 },
          { componentName: 'PROFESSIONAL_TAX', componentType: 'DEDUCTION', amount: 200 },
        ],
      },
    },
  });

  // Admin User
  const adminPw = await bcrypt.hash('Admin@1234', 12);
  const adminUser = await prisma.user.create({ data: { email: 'admin@hrms.com', passwordHash: adminPw, role: 'ADMIN' } });

  // HR User
  const hrPw = await bcrypt.hash('Hr@1234', 12);
  const hrUser = await prisma.user.create({ data: { email: 'hr@hrms.com', passwordHash: hrPw, role: 'HR' } });

  // Admin Employee
  const adminEmp = await prisma.employee.create({
    data: {
      employeeCode: 'EMP000',
      firstName: 'System',
      lastName: 'Admin',
      email: 'admin@hrms.com',
      joiningDate: new Date('2020-01-01'),
      status: 'ACTIVE',
      employmentType: 'FULL_TIME',
      departmentId: ops.id,
      designationId: admin.id,
      locationId: pune.id,
      shiftId: generalShift.id,
      userId: adminUser.id,
    },
  });
  await prisma.user.update({ where: { id: adminUser.id }, data: {} });
  await prisma.employee.update({ where: { id: adminEmp.id }, data: { userId: adminUser.id } });

  // HR Employee
  const hrEmp = await prisma.employee.create({
    data: {
      employeeCode: 'EMP099',
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'hr@hrms.com',
      joiningDate: new Date('2021-03-01'),
      status: 'ACTIVE',
      employmentType: 'FULL_TIME',
      departmentId: hr.id,
      designationId: hrExec.id,
      locationId: pune.id,
      shiftId: generalShift.id,
      salaryStructureId: salStruct35k.id,
      userId: hrUser.id,
    },
  });

  // Rahul Sharma - Main Demo Employee
  const empPw = await bcrypt.hash('Employee@1234', 12);
  const emp1User = await prisma.user.create({ data: { email: 'rahul@hrms.com', passwordHash: empPw, role: 'EMPLOYEE' } });

  const rahul = await prisma.employee.create({
    data: {
      employeeCode: 'EMP001',
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul@hrms.com',
      phone: '+919876543210',
      joiningDate: new Date('2023-01-15'),
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      departmentId: engineering.id,
      designationId: swe.id,
      reportingManagerId: adminEmp.id,
      locationId: pune.id,
      shiftId: generalShift.id,
      salaryStructureId: salStruct50k.id,
      paymentMode: 'BANK_TRANSFER',
      panNumber: 'ABCDE1234F',
      bankName: 'HDFC Bank',
      bankAccountNumber: '1234567890',
      ifscCode: 'HDFC0001234',
      userId: emp1User.id,
    },
  });

  // More employees
  const emp2Pw = await bcrypt.hash('Employee@1234', 12);
  const emp2User = await prisma.user.create({ data: { email: 'anita@hrms.com', passwordHash: emp2Pw, role: 'EMPLOYEE' } });
  const anita = await prisma.employee.create({
    data: {
      employeeCode: 'EMP002',
      firstName: 'Anita',
      lastName: 'Patil',
      email: 'anita@hrms.com',
      joiningDate: new Date('2023-03-01'),
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      departmentId: engineering.id,
      designationId: swe.id,
      reportingManagerId: adminEmp.id,
      locationId: pune.id,
      shiftId: generalShift.id,
      salaryStructureId: salStruct50k.id,
      userId: emp2User.id,
    },
  });

  // Leave Balances for Rahul
  const currentYear = new Date().getFullYear();
  await prisma.leaveBalance.createMany({
    data: [
      { employeeId: rahul.id, leaveTypeId: cl.id, balance: 12, usedDays: 0, year: currentYear },
      { employeeId: rahul.id, leaveTypeId: sl.id, balance: 12, usedDays: 0, year: currentYear },
      { employeeId: rahul.id, leaveTypeId: el.id, balance: 15, usedDays: 0, year: currentYear },
    ],
  });

  // Leave Balances for Anita
  await prisma.leaveBalance.createMany({
    data: [
      { employeeId: anita.id, leaveTypeId: cl.id, balance: 12, usedDays: 0, year: currentYear },
      { employeeId: anita.id, leaveTypeId: sl.id, balance: 12, usedDays: 0, year: currentYear },
      { employeeId: anita.id, leaveTypeId: el.id, balance: 15, usedDays: 0, year: currentYear },
    ],
  });

  // Seed some attendance for current month for Rahul
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  for (let day = 1; day <= Math.min(now.getDate() - 1, 20); day++) {
    const date = new Date(year, month, day);
    if (date.getDay() === 0 || date.getDay() === 6) continue; // skip weekends

    const dayStart = new Date(year, month, day, 9, 10, 0); // ~9:10 AM IN
    const dayEnd = new Date(year, month, day, 18, 5, 0); // ~6:05 PM OUT

    await prisma.attendancePunch.create({ data: { employeeId: rahul.id, punchTime: dayStart, punchType: 'IN', source: 'WEB' } });
    await prisma.attendancePunch.create({ data: { employeeId: rahul.id, punchTime: dayEnd, punchType: 'OUT', source: 'WEB' } });

    const workMinutes = Math.floor((dayEnd.getTime() - dayStart.getTime()) / 60000);
    const lateMinutes = Math.max(0, 10 - 15); // 9:10 vs 9:00 shift, 15 min grace -> no late

    await prisma.attendanceDaily.create({
      data: {
        employeeId: rahul.id,
        attendanceDate: new Date(year, month, day, 0, 0, 0),
        shiftId: generalShift.id,
        firstInTime: dayStart,
        lastOutTime: dayEnd,
        workMinutes,
        lateMinutes: Math.max(0, lateMinutes),
        status: 'P',
        overtimeMinutes: Math.max(0, workMinutes - 480),
      },
    });
  }

  console.log('✅ Seeding complete!');
  console.log('');
  console.log('📋 DEFAULT LOGIN CREDENTIALS:');
  console.log('');
  console.log('  Admin:    admin@hrms.com     / Admin@1234');
  console.log('  HR:       hr@hrms.com        / Hr@1234');
  console.log('  Employee: rahul@hrms.com     / Employee@1234');
  console.log('  Employee: anita@hrms.com     / Employee@1234');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });