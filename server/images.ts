// Profile photo processing with ffmpeg: square-crop to 512×512 JPEG and drop all metadata (EXIF/GPS).
import fs from 'fs';
import os from 'os';
import path from 'path';
import nodeCrypto from 'node:crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegPath from 'ffmpeg-static';
import { sniffIdDocType } from './idDocuments';

const execFileAsync = promisify(execFile);
export const PHOTO_MAX_BYTES = 6 * 1024 * 1024;

/** Returns the processed JPEG, or an error message for the user. */
export function processProfilePhoto(input: Buffer): Promise<{ jpeg?: Buffer; error?: string }> {
  return processImage(input, 512, 512);
}

/** Crops an image to exactly width×height (filling it, centred) as a metadata-free JPEG. Used for banners and news covers too. */
export async function processImage(input: Buffer, width: number, height: number): Promise<{ jpeg?: Buffer; error?: string }> {
  const type = sniffIdDocType(input);
  if (!type || type === 'application/pdf') return { error: 'The photo must be a JPG, PNG or WebP image.' };
  if (!ffmpegPath) return { error: 'Photo processing is not available on this server.' };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zema-img-'));
  const inPath = path.join(dir, `in-${nodeCrypto.randomUUID()}`);
  const outPath = path.join(dir, 'out.jpg');
  try {
    fs.writeFileSync(inPath, input);
    await execFileAsync(
      ffmpegPath,
      [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-i', inPath,
        '-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
        '-frames:v', '1',
        '-map_metadata', '-1',
        '-q:v', '4',
        outPath,
      ],
      { timeout: 20_000 }
    );
    const jpeg = fs.readFileSync(outPath);
    if (jpeg.length < 100) return { error: "We couldn't read that image. Please try another photo." };
    return { jpeg };
  } catch {
    return { error: "We couldn't read that image. Please try another photo." };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
