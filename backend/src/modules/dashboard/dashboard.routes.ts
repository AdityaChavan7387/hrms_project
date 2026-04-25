import { Router } from 'express';
import { authenticate } from '../../common/middleware/auth';
import { getDashboard } from './dashboard.controller';

const router = Router();
router.use(authenticate);
router.get('/', getDashboard);
export default router;