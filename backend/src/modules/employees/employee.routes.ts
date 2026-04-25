import { Router } from 'express';
import {
  createEmployee, getEmployees, getEmployee,
  updateEmployee, updateEmployeeStatus, getEmployeesByManager
} from './employee.controller';
import { authenticate, authorize } from '../../common/middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', authorize('HR', 'ADMIN'), createEmployee);
router.get('/', authorize('HR', 'ADMIN', 'MANAGER'), getEmployees);
router.get('/my-team', authorize('MANAGER'), getEmployeesByManager);
router.get('/:id', getEmployee);
router.put('/:id', authorize('HR', 'ADMIN'), updateEmployee);
router.patch('/:id/status', authorize('HR', 'ADMIN'), updateEmployeeStatus);

export default router;