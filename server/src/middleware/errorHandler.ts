import { Request, Response, NextFunction } from 'express';
import multer from 'multer';

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File too large. Maximum allowed PDF size is 15MB.' });
      return;
    }
    res.status(400).json({ error: `Upload error: ${err.message}` });
    return;
  }

  const errorObj = err as { status?: number; message?: string; stack?: string };
  console.error('[Server Error]', errorObj?.stack || errorObj?.message || err);

  const message = errorObj?.message || 'Internal Server Error';
  const status = errorObj?.status || (message === 'Only PDF documents are supported' ? 400 : 500);

  res.status(status).json({
    error: status === 500 && process.env.NODE_ENV === 'production' ? 'Internal Server Error' : message,
    ...(process.env.NODE_ENV === 'development' && errorObj?.stack ? { stack: errorObj.stack } : {}),
  });
};
