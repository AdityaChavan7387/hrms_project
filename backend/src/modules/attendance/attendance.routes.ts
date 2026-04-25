import { Router } from 'express';
import { authenticate, authorize } from '../../common/middleware/auth';
import {
  punch, getDailyAttendance, lockAttendance,
  createRegularization, approveRegularization, rejectRegularization,
  getRegularizations, processAttendanceForDay
} from './attendance.controller';

const router = Router();
router.use(authenticate);

router.post('/punch', punch);
router.get('/daily', getDailyAttendance);
router.post('/process', authorize('HR', 'ADMIN'), processAttendanceForDay);
router.post('/lock', authorize('HR', 'ADMIN'), lockAttendance);
router.post('/regularize', createRegularization);
router.get('/regularize', getRegularizations);
router.post('/regularize/:id/approve', authorize('HR', 'ADMIN', 'MANAGER'), approveRegularization);
router.post('/regularize/:id/reject', authorize('HR', 'ADMIN', 'MANAGER'), rejectRegularization);

export default router;