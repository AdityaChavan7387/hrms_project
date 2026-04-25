import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../../prisma/client';
import { config } from '../../config/env';
import { AppError, ErrorCodes } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/utils/response';
import { AuthRequest } from '../../common/middleware/auth';
import { createAuditLog } from '../../common/utils/audit';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } } },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(ErrorCodes.AUTH_INVALID_CREDENTIALS, 'Invalid email or password', 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new AppError(ErrorCodes.AUTH_INVALID_CREDENTIALS, 'Invalid email or password', 401);
    }

    const token = jwt.sign({ userId: user.id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    } as jwt.SignOptions);

    await createAuditLog({
      entityType: 'User',
      entityId: user.id,
      action: 'LOGIN',
      afterData: { email: user.email, role: user.role },
      performedById: user.id,
      ipAddress: req.ip,
    });

    sendSuccess(res, {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employee: user.employee,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        employee: {
          include: {
            department: true,
            designation: true,
            location: true,
            shift: true,
          },
        },
      },
    });

    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { currentPassword, newPassword } = z.object({
      currentPassword: z.string(),
      newPassword: z.string().min(8),
    }).parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new AppError(ErrorCodes.AUTH_TOKEN_INVALID, 'User not found', 404);

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) throw new AppError(ErrorCodes.AUTH_INVALID_CREDENTIALS, 'Current password is incorrect', 400);

    const hash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hash } });

    sendSuccess(res, { message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
};