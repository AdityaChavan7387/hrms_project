import prisma from '../../prisma/client';
import { AuditAction } from '@prisma/client';

export const createAuditLog = async (params: {
  entityType: string;
  entityId: string;
  action: AuditAction;
  beforeData?: any;
  afterData?: any;
  performedById: string;
  employeeId?: string;
  ipAddress?: string;
}) => {
  try {
    await prisma.auditLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        beforeData: params.beforeData || null,
        afterData: params.afterData || null,
        performedById: params.performedById,
        employeeId: params.employeeId || null,
        ipAddress: params.ipAddress || null,
      },
    });
  } catch (err) {
    console.error('Audit log creation failed:', err);
  }
};