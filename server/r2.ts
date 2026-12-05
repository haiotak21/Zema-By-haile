import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3Endpoint = process.env.S3_ENDPOINT;
const accessKeyId = process.env.S3_ACCESS_KEY_ID;
const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
export const bucketName = process.env.S3_BUCKET_NAME || 'zema-media';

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

/**
 * The storage key behind a stored audio address, or null if it isn't one of ours. Handles our own
 * stream route and the raw private R2 address (https://<account>.r2.cloudflarestorage.com/<bucket>/<key>),
 * which older versions saved and which a browser cannot open.
 */
export function r2KeyFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith(R2_STREAM_PREFIX)) return decodeURIComponent(url.slice(R2_STREAM_PREFIX.length).split('?')[0]);
  const m = /^https?:\/\/[^/]+\.r2\.cloudflarestorage\.com\/([^/?#]+)\/([^?#]+)/.exec(url);
  if (m && m[1] === bucketName) return decodeURIComponent(m[2]);
  return null;
}

/** Our same-origin address for a storage key: it never exposes the storage account. */
export const r2StreamRoute = (key: string) => `${R2_STREAM_PREFIX}${encodeURIComponent(key)}`;

export async function getPresignedR2StreamUrl(key: string, expiresInSeconds = 3600): Promise<string> {
  if (!s3Client || !isR2Configured) {
    return `/api/audio/synthesize/tizita`;
  }
  try {
    const command = new GetObjectCommand({ Bucket: bucketName, Key: key });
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

export async function getAudioObjectStream(key: string, range?: string) {
  if (!s3Client || !isR2Configured) return null;
  try {
    const command = new GetObjectCommand({ Bucket: bucketName, Key: key, Range: range });
    const data = await s3Client.send(command);
    return data;
  } catch (err) {
    console.error(`❌ [R2 STREAM FETCH ERROR]:`, (err as Error).message);
    return null;
  }
}
