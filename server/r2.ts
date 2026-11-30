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

    const streamRoute = `/api/audio/r2-stream/${encodeURIComponent(key)}`;
    console.log(`✅ [R2 STORAGE]: Successfully uploaded media object to Cloudflare R2: ${key}`);
    return streamRoute;
  } catch (err) {
    console.error(`❌ [R2 STORAGE UPLOAD ERROR]:`, (err as Error).message);
    throw new Error(`Could not store ${key}: ${(err as Error).message}`);
  }
}

export async function getAudioObjectStream(key: string) {
  if (!s3Client || !isR2Configured) return null;
  try {
    const command = new GetObjectCommand({ Bucket: bucketName, Key: key });
    const data = await s3Client.send(command);
    return data;
  } catch (err) {
    console.error(`❌ [R2 STREAM FETCH ERROR]:`, (err as Error).message);
    return null;
  }
}
