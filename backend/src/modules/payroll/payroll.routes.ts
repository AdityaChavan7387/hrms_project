import { Router } from 'express';
import { authenticate, authorize } from '../../common/middleware/auth';
import { runPayroll, lockPayroll, rerunPayroll, getPayrollRun, getPayslip, getPayrollRegister } from './payroll.controller';

const router = Router();
router.use(authenticate);

router.post('/run', authorize('HR', 'ADMIN'), runPayroll);
router.post('/lock', authorize('ADMIN'), lockPayroll);
router.post('/rerun', authorize('ADMIN'), rerunPayroll);
router.get('/run/:id', authorize('HR', 'ADMIN'), getPayrollRun);
router.get('/payslip', getPayslip);
router.get('/register', authorize('HR', 'ADMIN'), getPayrollRegister);

export default router;