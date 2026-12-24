import multer from 'multer';
import { randomUUID } from 'crypto';
import path from 'path';
import fs from 'fs';

export const UPLOAD_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export class UnsupportedPdfError extends Error {
  constructor() {
    super('Only PDF documents are supported.');
    this.name = 'UnsupportedPdfError';
  }
}

export function resolveUploadPath(storedPath: string): string {
  const resolvedUploadDir = path.resolve(UPLOAD_DIR);
  const resolvedFile = path.resolve(resolvedUploadDir, storedPath);
  const relativePath = path.relative(resolvedUploadDir, resolvedFile);

  if (
    !relativePath ||
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Stored upload path is outside the upload directory.');
  }

  return resolvedFile;
}

export async function hasPdfSignature(storedPath: string): Promise<boolean> {
  const fileHandle = await fs.promises.open(resolveUploadPath(storedPath), 'r');
  try {
    const header = Buffer.alloc(5);
    const { bytesRead } = await fileHandle.read(header, 0, header.length, 0);
    return bytesRead === header.length && header.toString('ascii') === '%PDF-';
  } finally {
    await fileHandle.close();
  }
}

export function safeUnlinkUpload(storedPath?: string): boolean {
  if (!storedPath) return true;

  try {
    fs.unlinkSync(resolveUploadPath(storedPath));
    return true;
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return true;
    console.warn('[Upload Cleanup Error] Failed to safely remove an uploaded file.');
    return false;
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, _file, cb) => {
    cb(null, `doc-${randomUUID()}.pdf`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdfMime && isPdfExt) {
      cb(null, true);
    } else {
      cb(new UnsupportedPdfError());
    }
  }
});
