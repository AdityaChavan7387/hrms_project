import { Router } from 'express';
import { authenticate, authorize } from '../../common/middleware/auth';
import { applyLeave, getMyLeaves, getTeamLeaves, approveLeave, rejectLeave, getLeaveBalance } from './leave.controller';

const router = Router();
router.use(authenticate);

router.post('/apply', applyLeave);
router.get('/my', getMyLeaves);
router.get('/team', authorize('MANAGER', 'HR', 'ADMIN'), getTeamLeaves);
router.post('/:id/approve', authorize('MANAGER', 'HR', 'ADMIN'), approveLeave);
router.post('/:id/reject', authorize('MANAGER', 'HR', 'ADMIN'), rejectLeave);
router.get('/balance/:employeeId', getLeaveBalance);

export default router;