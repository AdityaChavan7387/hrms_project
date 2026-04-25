import { Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { sendSuccess, sendList } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';
import { createAuditLog } from '../../common/utils/audit';
import bcrypt from 'bcryptjs';

const employeeSchema = z.object({
  employeeCode: z.string().min(1).max(20),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  joiningDate: z.string(),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).default('FULL_TIME'),
  departmentId: z.string().uuid().optional(),
  designationId: z.string().uuid().optional(),
  reportingManagerId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  shiftId: z.string().uuid().optional(),
  salaryStructureId: z.string().uuid().optional(),
  paymentMode: z.enum(['BANK_TRANSFER', 'CASH', 'CHEQUE']).default('BANK_TRANSFER'),
  bankAccountNumber: z.string().optional(),
  bankName: z.string().optional(),
  ifscCode: z.string().optional(),
  panNumber: z.string().optional(),
  createUserAccount: z.boolean().default(true),
  password: z.string().min(8).optional(),
});

export const createEmployee = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = employeeSchema.parse(req.body);

    // Check duplicates
    const existing = await prisma.employee.findFirst({
      where: { OR: [{ email: data.email }, { employeeCode: data.employeeCode }] },
    });
    if (existing) {
      if (existing.email === data.email)
        throw new AppError(ErrorCodes.EMP_DUP_EMAIL, 'Email already exists', 409);
      throw new AppError(ErrorCodes.EMP_DUP_CODE, 'Employee code already exists', 409);
    }

    // Validate manager
    if (data.reportingManagerId) {
      const manager = await prisma.employee.findUnique({ where: { id: data.reportingManagerId } });
      if (!manager || manager.status !== 'ACTIVE') {
        throw new AppError(ErrorCodes.EMP_INVALID_MANAGER, 'Reporting manager must be an active employee', 400);
      }
    }

    const employee = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.create({
        data: {
          employeeCode: data.employeeCode,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
          joiningDate: new Date(data.joiningDate),
          employmentType: data.employmentType,
          status: 'ACTIVE',
          departmentId: data.departmentId,
          designationId: data.designationId,
          reportingManagerId: data.reportingManagerId,
          locationId: data.locationId,
          shiftId: data.shiftId,
          salaryStructureId: data.salaryStructureId,
          paymentMode: data.paymentMode,
          bankAccountNumber: data.bankAccountNumber,
          bankName: data.bankName,
          ifscCode: data.ifscCode,
          panNumber: data.panNumber,
        },
      });

      if (data.createUserAccount) {
        const password = data.password || 'Welcome@123';
        const hash = await bcrypt.hash(password, 12);
        const user = await tx.user.create({
          data: {
            email: data.email,
            passwordHash: hash,
            role: 'EMPLOYEE',
          },
        });
        await tx.employee.update({ where: { id: emp.id }, data: { userId: user.id } });
      }

      return emp;
    });

    await createAuditLog({
      entityType: 'Employee',
      entityId: employee.id,
      action: 'CREATE',
      afterData: data,
      performedById: req.user!.id,
      employeeId: employee.id,
      ipAddress: req.ip,
    });

    sendSuccess(res, employee, 201);
  } catch (err) {
    next(err);
  }
};

export const getEmployees = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const status = req.query.status as string;
    const departmentId = req.query.departmentId as string;

    const where: any = {};
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = status;
    if (departmentId) where.departmentId = departmentId;

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: {
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, title: true } },
          location: { select: { id: true, name: true } },
          reportingManager: { select: { id: true, firstName: true, lastName: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { employeeCode: 'asc' },
      }),
      prisma.employee.count({ where }),
    ]);

    sendList(res, employees, { page, limit, total });
  } catch (err) {
    next(err);
  }
};

export const getEmployee = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;

    // Access control: employee can only view self
    if (req.user!.role === 'EMPLOYEE' && req.user!.employeeId !== id) {
      throw new AppError(ErrorCodes.EMP_ACCESS_DENIED, 'Access denied', 403);
    }

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        designation: true,
        location: true,
        shift: true,
        salaryStructure: { include: { components: true } },
        reportingManager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
        user: { select: { id: true, email: true, role: true, status: true } },
      },
    });

    if (!employee) throw new AppError(ErrorCodes.EMP_NOT_FOUND, 'Employee not found', 404);

    sendSuccess(res, employee);
  } catch (err) {
    next(err);
  }
};

export const updateEmployee = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) throw new AppError(ErrorCodes.EMP_NOT_FOUND, 'Employee not found', 404);

    const data = employeeSchema.partial().parse(req.body);

    // Cannot change employee code
    if (data.employeeCode && data.employeeCode !== existing.employeeCode) {
      throw new AppError('EMP_CODE_IMMUTABLE', 'Employee code cannot be changed', 400);
    }

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        ...(data.firstName && { firstName: data.firstName }),
        ...(data.lastName && { lastName: data.lastName }),
        ...(data.phone && { phone: data.phone }),
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.designationId && { designationId: data.designationId }),
        ...(data.reportingManagerId && { reportingManagerId: data.reportingManagerId }),
        ...(data.locationId && { locationId: data.locationId }),
        ...(data.shiftId && { shiftId: data.shiftId }),
        ...(data.salaryStructureId && { salaryStructureId: data.salaryStructureId }),
        ...(data.paymentMode && { paymentMode: data.paymentMode }),
        ...(data.bankAccountNumber !== undefined && { bankAccountNumber: data.bankAccountNumber }),
        ...(data.bankName !== undefined && { bankName: data.bankName }),
        ...(data.ifscCode !== undefined && { ifscCode: data.ifscCode }),
        ...(data.panNumber !== undefined && { panNumber: data.panNumber }),
      },
    });

    await createAuditLog({
      entityType: 'Employee',
      entityId: id,
      action: 'UPDATE',
      beforeData: existing,
      afterData: updated,
      performedById: req.user!.id,
      employeeId: id,
      ipAddress: req.ip,
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
};

export const updateEmployeeStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const { status, exitDate } = z.object({
      status: z.enum(['DRAFT', 'ACTIVE', 'ON_NOTICE', 'EXITED', 'ARCHIVED']),
      exitDate: z.string().optional(),
    }).parse(req.body);

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) throw new AppError(ErrorCodes.EMP_NOT_FOUND, 'Employee not found', 404);

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        status,
        ...(exitDate && { exitDate: new Date(exitDate) }),
      },
    });

    await createAuditLog({
      entityType: 'Employee',
      entityId: id,
      action: 'STATUS_CHANGE',
      beforeData: { status: existing.status },
      afterData: { status },
      performedById: req.user!.id,
      employeeId: id,
      ipAddress: req.ip,
    });

    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
};

export const getEmployeesByManager = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employees = await prisma.employee.findMany({
      where: { reportingManagerId: req.user!.employeeId },
      include: {
        department: { select: { name: true } },
        designation: { select: { title: true } },
      },
    });
    sendSuccess(res, employees);
  } catch (err) {
    next(err);
  }
};