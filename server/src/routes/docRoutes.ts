import { Router } from 'express';
import {
  uploadAndAnalyzeDocument,
  reanalyzeDocument,
  getAllDocuments,
  getDocumentById,
  deleteDocument,
} from '../controllers/docController';
import { upload } from '../middleware/uploadMiddleware';
import { requireAuth } from '../middleware/authMiddleware';
import { createRateLimiter } from '../middleware/rateLimit';

const router = Router();

const aiUploadLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 6,
  message: 'Too many document analysis requests. Please wait a minute before uploading again.',
});

router.post('/upload', requireAuth, aiUploadLimiter, upload.single('file'), uploadAndAnalyzeDocument);
router.post('/:id/reanalyze', requireAuth, aiUploadLimiter, reanalyzeDocument);
router.get('/', requireAuth, getAllDocuments);
router.get('/:id', requireAuth, getDocumentById);
router.delete('/:id', requireAuth, deleteDocument);

export default router;
