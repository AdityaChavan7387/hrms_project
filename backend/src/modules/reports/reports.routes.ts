import { Router } from 'express';
import { authenticate, authorize } from '../../common/middleware/auth';
import { attendanceSummary, leaveBalance, payrollRegisterReport, deptPayrollCost, auditLogs } from './reports.controller';

const router = Router();
router.use(authenticate, authorize('HR', 'ADMIN', 'MANAGER'));

router.get('/attendance-summary', attendanceSummary);
router.get('/leave-balance', leaveBalance);
router.get('/payroll-register', payrollRegisterReport);
router.get('/dept-payroll-cost', deptPayrollCost);
router.get('/audit-logs', authorize('ADMIN'), auditLogs);

export default router;