import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3Endpoint = process.env.S3_ENDPOINT;
const accessKeyId = process.env.S3_ACCESS_KEY_ID;
const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
// Trimmed: a space pasted into the setting would otherwise make every stored address look foreign.
export const bucketName = (process.env.S3_BUCKET_NAME || 'zema-media').trim();
const endpointHost = (() => {
  try {
    return s3Endpoint ? new URL(s3Endpoint).host.toLowerCase() : '';
  } catch {
    return '';
  }
})();

export const isR2Configured = Boolean(s3Endpoint && accessKeyId && secretAccessKey);

export const s3Client = isR2Configured
  ? new S3Client({
      region: 'auto',
      endpoint: s3Endpoint,
      credentials: {
        accessKeyId: accessKeyId!,
        secretAccessKey: secretAccessKey!,
      },
    })
  : null;

export const R2_STREAM_PREFIX = '/api/audio/r2-stream/';

export interface R2Location {
  bucket: string;
  key: string;
}

/**
 * Where a stored audio address points in our storage, or null if it isn't ours. Handles our own
 * stream route and the raw private R2 address (https://<account>.r2.cloudflarestorage.com/<bucket>/<key>),
 * which older versions saved and which a browser cannot open. A raw address counts as ours when it is
 * on our storage account (the S3_ENDPOINT host), whichever bucket it names.
 */
export function r2LocationFromUrl(url: string | null | undefined): R2Location | null {
  if (!url) return null;
  if (url.startsWith(R2_STREAM_PREFIX)) {
    const [path, query = ''] = url.slice(R2_STREAM_PREFIX.length).split('?');
    const bucket = new URLSearchParams(query).get('bucket');
    return { bucket: bucket || bucketName, key: decodeURIComponent(path) };
  }
  const m = /^https?:\/\/([^/]+\.r2\.cloudflarestorage\.com)\/([^/?#]+)\/([^?#]+)/i.exec(url);
  if (!m) return null;
  const [, host, bucket, key] = m;
  const ours = bucket === bucketName || (endpointHost !== '' && host.toLowerCase() === endpointHost);
  return ours ? { bucket, key: decodeURIComponent(key) } : null;
}

export const r2KeyFromUrl = (url: string | null | undefined): string | null => r2LocationFromUrl(url)?.key ?? null;

/** Our same-origin address for a stored file: it never exposes the storage account. */
export const r2StreamRoute = (key: string, bucket = bucketName) =>
  `${R2_STREAM_PREFIX}${encodeURIComponent(key)}${bucket !== bucketName ? `?bucket=${encodeURIComponent(bucket)}` : ''}`;

export async function getPresignedR2StreamUrl(key: string, expiresInSeconds = 3600, bucket = bucketName): Promise<string> {
  if (!s3Client || !isR2Configured) {
    return `/api/audio/synthesize/tizita`;
  }
  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
    return signedUrl;
  } catch (err) {
    console.error(`❌ [R2 SIGNED URL ERROR]:`, (err as Error).message);
    return `/api/audio/synthesize/tizita`;
  }
}

export async function uploadMediaToR2(key: string, buffer: Buffer, contentType = 'audio/mpeg'): Promise<string> {
  if (!s3Client || !isR2Configured) {
    // In production an upload must really be stored — never swap the artist's song for a placeholder.
    if (process.env.NODE_ENV === 'production') throw new Error('Media storage (Cloudflare R2) is not configured');
    console.warn(`[R2 STORAGE]: R2 credentials unconfigured (development). Using the synthesized preview for key: ${key}`);
    return `/api/audio/synthesize/tizita`;
  }

  try {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    });
    await s3Client.send(command);

    const streamRoute = r2StreamRoute(key);
    console.log(`✅ [R2 STORAGE]: Successfully uploaded media object to Cloudflare R2: ${key}`);
    return streamRoute;
  } catch (err) {
    console.error(`❌ [R2 STORAGE UPLOAD ERROR]:`, (err as Error).message);
    throw new Error(`Could not store ${key}: ${(err as Error).message}`);
  }
}

export async function getAudioObjectStream(key: string, range?: string, bucket = bucketName) {
  if (!s3Client || !isR2Configured) return null;
  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key, Range: range });
    const data = await s3Client.send(command);
    return data;
  } catch (err) {
    console.error(`❌ [R2 STREAM FETCH ERROR]:`, (err as Error).message);
    return null;
  }
}

/** Deletes stored files by their saved addresses (ours only). Never throws: a leftover file costs little. */
export async function deleteMediaFromR2(urls: string[]): Promise<void> {
  if (!s3Client || !isR2Configured) return;
  for (const url of urls) {
    const loc = r2LocationFromUrl(url);
    if (!loc) continue;
    try {
      await s3Client.send(new DeleteObjectCommand({ Bucket: loc.bucket, Key: loc.key }));
    } catch (err) {
      console.error(`⚠️ [R2 DELETE]: could not delete ${loc.key}:`, (err as Error).message);
    }
  }
}
