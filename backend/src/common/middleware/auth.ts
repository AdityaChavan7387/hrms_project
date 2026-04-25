import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config/env';
import { AppError, ErrorCodes } from '../errors/AppError';
import prisma from '../../prisma/client';
import { RoleType } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: RoleType;
    employeeId?: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(ErrorCodes.AUTH_TOKEN_MISSING, 'Authentication token required', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret) as { userId: string };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { employee: { select: { id: true } } },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(ErrorCodes.AUTH_TOKEN_INVALID, 'Invalid or expired token', 401);
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employee?.id,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError(ErrorCodes.AUTH_TOKEN_INVALID, 'Invalid token', 401));
  }
};

export const authorize = (...roles: RoleType[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(ErrorCodes.AUTH_TOKEN_MISSING, 'Not authenticated', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(ErrorCodes.AUTH_ACCESS_DENIED, 'Insufficient permissions', 403));
    }
    next();
  };
};