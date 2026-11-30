// Upload + validation of artist ID documents (passport / ID card / official artist documentation).
// Stored in Postgres (ArtistIdDocument), readable only by staff, deleted once the application is decided.
import type { Request, Response, NextFunction } from 'express';
import nodeCrypto from 'node:crypto';
import multer from 'multer';

export const ID_DOC_MAX_BYTES = 8 * 1024 * 1024;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: ID_DOC_MAX_BYTES, files: 1, fields: 30 } });

/** Accepts an optional `idDocument` file on multipart requests; JSON requests pass straight through. */
export const idDocUpload = (req: Request, res: Response, next: NextFunction) => {
  upload.single('idDocument')(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'The ID document is too large (max 8 MB).' });
    return res.status(400).json({ error: `Upload failed: ${err.message}` });
  });
};

/** Detects the real file type from its first bytes — never trust the browser's mime type or file name. */
export function sniffIdDocType(buf: Buffer): 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

/** Validates the uploaded file and returns the row data to store, or an error message. */
export interface IdDocRow {
  fileName: string;
  mimeType: string;
  size: number;
  sha256: string;
  data: Buffer;
}
export function prepareIdDocument(file: Express.Multer.File | undefined): { doc: IdDocRow; error?: undefined } | { doc?: undefined; error: string } {
  if (!file) return { error: 'Please attach proof of identity (passport, ID card or official artist document).' };
  const mimeType = sniffIdDocType(file.buffer);
  if (!mimeType) return { error: 'The ID document must be a PDF, JPG, PNG or WebP file.' };
  const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mimeType];
  // Keep only a safe display name (no paths, no control characters).
  const base = (file.originalname || 'id-document').replace(/^.*[\\/]/, '').replace(/[^\w .()-]/g, '_').slice(0, 80) || 'id-document';
  const fileName = base.toLowerCase().endsWith(`.${ext}`) ? base : `${base.replace(/\.[^.]*$/, '')}.${ext}`;
  return {
    doc: {
      fileName,
      mimeType,
      size: file.buffer.length,
      sha256: nodeCrypto.createHash('sha256').update(file.buffer).digest('hex'),
      data: file.buffer,
    },
  };
}

/** Multipart form fields arrive as strings; JSON bodies arrive typed. Parse lists/objects either way. */
export function parseJsonField<T>(value: unknown): T | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}
