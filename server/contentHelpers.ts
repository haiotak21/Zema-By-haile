// Shared pieces for the content staff publish: banners, news posts and podcasts.
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { prisma } from './db';
import { processImage } from './images';

export const IMAGE_PREFIX = '/api/media/images/';

/** Multipart form with optional picture fields (and optionally one audio file). */
export function formUpload(fields: { name: string; maxCount: number }[], maxMb: number) {
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxMb * 1024 * 1024, files: fields.length } });
  return (req: Request, res: Response, next: NextFunction) =>
    upload.fields(fields)(req, res, (err: any) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `The file is too large (max ${maxMb} MB).` });
      return res.status(400).json({ error: `Upload failed: ${err.message}` });
    });
}

export const uploadedFile = (req: Request, field: string) => (req.files as Record<string, Express.Multer.File[]> | undefined)?.[field]?.[0];

/** Crops and stores a picture; returns its public address, or an error for the user. */
export async function saveImage(file: Express.Multer.File, width: number, height: number, ownerId: string): Promise<{ url?: string; error?: string }> {
  const { jpeg, error } = await processImage(file.buffer, width, height);
  if (!jpeg) return { error };
  const img = await prisma.profileImage.create({ data: { ownerId, size: jpeg.length, data: jpeg } });
  return { url: `${IMAGE_PREFIX}${img.id}` };
}

/** Deletes a stored picture we no longer use (only our own /api/media/images/ ones). */
export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url?.startsWith(IMAGE_PREFIX)) return;
  await prisma.profileImage.deleteMany({ where: { id: url.slice(IMAGE_PREFIX.length) } }).catch(() => {});
}

/**
 * A link staff may attach: a path inside Zema ("/song/abc", "/podcast/xyz") or an outside https address.
 * Returns '' for none, or null when it isn't allowed (javascript:, http:, "//evil.com" …).
 */
export function cleanLink(v: unknown): string | null {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') return null;
  const link = v.trim();
  if (!link) return '';
  if (link.length > 500) return null;
  if (/^\/(?!\/)[A-Za-z0-9/_\-?=&.%#]*$/.test(link)) return link;
  try {
    const u = new URL(link);
    return u.protocol === 'https:' && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

/** A date from a form ("2026-12-24T18:00" or ISO). undefined = not given, null = empty, 'bad' = unreadable. */
export function parseDate(v: unknown): Date | null | undefined | 'bad' {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  if (typeof v !== 'string') return 'bad';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? 'bad' : d;
}

/** Form fields arrive as strings ("true"/"false"); JSON bodies as booleans. */
export const bool = (v: unknown): boolean | undefined => (v === undefined ? undefined : v === true || v === 'true' || v === '1' || v === 'on');
