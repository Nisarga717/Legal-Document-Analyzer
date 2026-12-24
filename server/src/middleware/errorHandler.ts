import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { UnsupportedPdfError } from './uploadMiddleware';

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof UnsupportedPdfError) {
    res.status(415).json({ error: 'Only PDF documents are supported.' });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File too large. Maximum allowed PDF size is 15MB.' });
      return;
    }
    res.status(400).json({ error: 'Invalid PDF upload request.' });
    return;
  }

  const errorObj = err as { message?: string; type?: string };
  if (errorObj?.message?.startsWith('CORS:')) {
    res.status(403).json({ error: 'Request origin is not allowed.' });
    return;
  }

  if (errorObj?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body is too large.' });
    return;
  }

  if (errorObj?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal Server Error.' });
};
