import { Router } from 'express';
import { login, getMe, changePassword } from './auth.controller';
import { authenticate } from '../../common/middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, changePassword);

export default router;