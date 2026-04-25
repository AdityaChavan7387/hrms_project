import { Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { AppError } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';

// ---- DEPARTMENTS ----
export const getDepartments = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const departments = await prisma.department.findMany({
      include: { headEmployee: { select: { id: true, firstName: true, lastName: true } }, _count: { select: { employees: true } } },
      orderBy: { name: 'asc' },
    });
    sendSuccess(res, departments);
  } catch (err) { next(err); }
};

export const createDepartment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ code: z.string().min(1), name: z.string().min(1), headEmployeeId: z.string().uuid().optional() }).parse(req.body);
    const dept = await prisma.department.create({ data });
    sendSuccess(res, dept, 201);
  } catch (err) { next(err); }
};

export const updateDepartment = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ name: z.string().optional(), headEmployeeId: z.string().uuid().optional().nullable(), isActive: z.boolean().optional() }).parse(req.body);
    const dept = await prisma.department.update({ where: { id: req.params.id as string }, data });
    sendSuccess(res, dept);
  } catch (err) { next(err); }
};

// ---- DESIGNATIONS ----
export const getDesignations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const desigs = await prisma.designation.findMany({ orderBy: { level: 'asc' } });
    sendSuccess(res, desigs);
  } catch (err) { next(err); }
};

export const createDesignation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ title: z.string().min(1), level: z.number().int().default(1) }).parse(req.body);
    const desig = await prisma.designation.create({ data });
    sendSuccess(res, desig, 201);
  } catch (err) { next(err); }
};

export const updateDesignation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ title: z.string().optional(), level: z.number().optional(), isActive: z.boolean().optional() }).parse(req.body);
    const desig = await prisma.designation.update({ where: { id: req.params.id as string }, data });
    sendSuccess(res, desig);
  } catch (err) { next(err); }
};

// ---- LOCATIONS ----
export const getLocations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const locs = await prisma.location.findMany({ orderBy: { name: 'asc' } });
    sendSuccess(res, locs);
  } catch (err) { next(err); }
};

export const createLocation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ name: z.string().min(1), country: z.string(), state: z.string(), timezone: z.string().default('Asia/Kolkata') }).parse(req.body);
    const loc = await prisma.location.create({ data });
    sendSuccess(res, loc, 201);
  } catch (err) { next(err); }
};

export const updateLocation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ name: z.string().optional(), country: z.string().optional(), state: z.string().optional(), timezone: z.string().optional(), isActive: z.boolean().optional() }).parse(req.body);
    const loc = await prisma.location.update({ where: { id: req.params.id as string }, data });
    sendSuccess(res, loc);
  } catch (err) { next(err); }
};

// ---- SHIFTS ----
export const getShifts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const shifts = await prisma.shift.findMany({ orderBy: { name: 'asc' } });
    sendSuccess(res, shifts);
  } catch (err) { next(err); }
};

export const createShift = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({
      name: z.string().min(1), startTime: z.string(), endTime: z.string(),
      breakMinutes: z.number().default(60), graceMinutes: z.number().default(15),
      isNightShift: z.boolean().default(false),
    }).parse(req.body);
    const shift = await prisma.shift.create({ data });
    sendSuccess(res, shift, 201);
  } catch (err) { next(err); }
};

export const updateShift = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ name: z.string().optional(), startTime: z.string().optional(), endTime: z.string().optional(), breakMinutes: z.number().optional(), graceMinutes: z.number().optional(), isNightShift: z.boolean().optional(), isActive: z.boolean().optional() }).parse(req.body);
    const shift = await prisma.shift.update({ where: { id: req.params.id as string }, data });
    sendSuccess(res, shift);
  } catch (err) { next(err); }
};

// ---- HOLIDAYS ----
export const getHolidays = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const year = req.query.year ? parseInt(req.query.year as string) : new Date().getFullYear();
    const holidays = await prisma.holiday.findMany({
      where: { date: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } },
      include: { location: { select: { name: true } } },
      orderBy: { date: 'asc' },
    });
    sendSuccess(res, holidays);
  } catch (err) { next(err); }
};

export const createHoliday = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ date: z.string(), name: z.string().min(1), locationId: z.string().uuid().optional(), isOptional: z.boolean().default(false) }).parse(req.body);
    const holiday = await prisma.holiday.create({ data: { ...data, date: new Date(data.date) } });
    sendSuccess(res, holiday, 201);
  } catch (err) { next(err); }
};

export const deleteHoliday = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.holiday.delete({ where: { id: req.params.id as string } });
    sendSuccess(res, { message: 'Holiday deleted' });
  } catch (err) { next(err); }
};

// ---- LEAVE TYPES ----
export const getLeaveTypes = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const types = await prisma.leaveType.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } });
    sendSuccess(res, types);
  } catch (err) { next(err); }
};

export const createLeaveType = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ code: z.string().min(1), name: z.string().min(1), isPaid: z.boolean().default(true), maxBalance: z.number().default(30), carryForward: z.boolean().default(false) }).parse(req.body);
    const lt = await prisma.leaveType.create({ data });
    sendSuccess(res, lt, 201);
  } catch (err) { next(err); }
};

export const updateLeaveType = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({ name: z.string().optional(), isPaid: z.boolean().optional(), maxBalance: z.number().optional(), carryForward: z.boolean().optional(), isActive: z.boolean().optional() }).parse(req.body);
    const lt = await prisma.leaveType.update({ where: { id: req.params.id as string }, data });
    sendSuccess(res, lt);
  } catch (err) { next(err); }
};

// ---- SALARY STRUCTURES ----
export const getSalaryStructures = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const structs = await prisma.salaryStructure.findMany({ include: { components: true }, orderBy: { createdAt: 'desc' } });
    sendSuccess(res, structs);
  } catch (err) { next(err); }
};

export const createSalaryStructure = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = z.object({
      name: z.string().min(1),
      effectiveFrom: z.string(),
      components: z.array(z.object({
        componentName: z.string(),
        componentType: z.enum(['EARNING', 'DEDUCTION']),
        amount: z.number().default(0),
        percentage: z.number().default(0),
        calculationRule: z.string().optional(),
      })),
    }).parse(req.body);

    const struct = await prisma.salaryStructure.create({
      data: {
        name: data.name,
        effectiveFrom: new Date(data.effectiveFrom),
        components: {
          create: data.components,
        },
      },
      include: { components: true },
    });
    sendSuccess(res, struct, 201);
  } catch (err) { next(err); }
};