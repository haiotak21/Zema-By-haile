import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegPath from 'ffmpeg-static';
import { uploadMediaToR2 } from './r2';

const execFileAsync = promisify(execFile);

export interface TranscodeResult {
  fileUrls: {
    '32k': string;
    '64k': string;
    '128k': string;
    '192k': string;
  };
  hlsMasterUrl: string;
}

export async function transcodeAndUploadTrack(songId: string, inputBuffer: Buffer): Promise<TranscodeResult> {
  const tmpDir = path.join(process.cwd(), 'scratch', `transcode-${songId}`);
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }

  const inputFilePath = path.join(tmpDir, 'input.raw');
  fs.writeFileSync(inputFilePath, inputBuffer);

  const bitrates = ['32k', '64k', '128k', '192k'] as const;
  const fileUrls: Record<string, string> = {};

  if (!ffmpegPath) {
    console.warn('⚠️ [TRANSCODER]: FFmpeg binary missing, falling back to direct upload');
    for (const br of bitrates) {
      const s3Key = `tracks/${songId}/${br}.mp3`;
      fileUrls[br] = await uploadMediaToR2(s3Key, inputBuffer, 'audio/mpeg');
    }
    return {
      fileUrls: fileUrls as TranscodeResult['fileUrls'],
      hlsMasterUrl: fileUrls['64k'],
    };
  }

  try {
    for (const br of bitrates) {
      const outPath = path.join(tmpDir, `output-${br}.mp3`);
      await execFileAsync(ffmpegPath, [
        '-y',
        '-i', inputFilePath,
        '-b:a', br,
        '-ac', '2',
        '-ar', '44100',
        outPath,
      ]);

      const transcodedBuffer = fs.readFileSync(outPath);
      const s3Key = `tracks/${songId}/${br}.mp3`;
      fileUrls[br] = await uploadMediaToR2(s3Key, transcodedBuffer, 'audio/mpeg');
    }

    const hlsOutPath = path.join(tmpDir, 'master.m3u8');
    await execFileAsync(ffmpegPath, [
      '-y',
      '-i', inputFilePath,
      '-c:a', 'aac',
      '-b:a', '128k',
      '-hls_time', '6',
      '-hls_list_size', '0',
      '-f', 'hls',
      hlsOutPath,
    ]);

    let hlsMasterUrl = fileUrls['128k'];
    if (fs.existsSync(hlsOutPath)) {
      const hlsBuffer = fs.readFileSync(hlsOutPath);
      const hlsS3Key = `tracks/${songId}/hls/master.m3u8`;
      hlsMasterUrl = await uploadMediaToR2(hlsS3Key, hlsBuffer, 'application/x-mpegURL');
    }

    console.log(`✅ [FFMPEG TRANSCODER]: Transcoded track ${songId} into 32k, 64k, 128k, 192k & HLS master playlist!`);

    return {
      fileUrls: fileUrls as TranscodeResult['fileUrls'],
      hlsMasterUrl,
    };
  } catch (err) {
    console.error('❌ [TRANSCODER ERROR]:', (err as Error).message);
    for (const br of bitrates) {
      const s3Key = `tracks/${songId}/${br}.mp3`;
      fileUrls[br] = await uploadMediaToR2(s3Key, inputBuffer, 'audio/mpeg');
    }
    return {
      fileUrls: fileUrls as TranscodeResult['fileUrls'],
      hlsMasterUrl: fileUrls['64k'],
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}
