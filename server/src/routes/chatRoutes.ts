import { Router } from 'express';
import { askQuestion, getChatHistory, clearChatHistory } from '../controllers/chatController';
import { requireAuth } from '../middleware/authMiddleware';
import { createRateLimiter } from '../middleware/rateLimit';

const router = Router();

const chatLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 15,
  message: 'Too many chat requests. Please pause briefly before sending another question.',
});

router.post('/ask', requireAuth, chatLimiter, askQuestion);
router.get('/history/:documentId', requireAuth, getChatHistory);
router.delete('/history/:documentId', requireAuth, clearChatHistory);

export default router;
