import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpegStaticPath from 'ffmpeg-static';
import { uploadMediaToR2 } from './r2';

const execFileAsync = promisify(execFile);

/**
 * The ffmpeg program: the copy bundled by ffmpeg-static if it was really downloaded at install time,
 * otherwise a system ffmpeg (installed in the Docker image), otherwise none.
 */
const ffmpegPath: string | null = (() => {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  if (ffmpegStaticPath && fs.existsSync(ffmpegStaticPath)) return ffmpegStaticPath;
  for (const p of ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/opt/homebrew/bin/ffmpeg']) if (fs.existsSync(p)) return p;
  return null;
})();
export const hasAudioConverter = () => Boolean(ffmpegPath);

export interface TranscodeResult {
  fileUrls: {
    '32k': string;
    '64k': string;
    '128k': string;
    '192k': string;
    '320k': string;
  };
  hlsMasterUrl: string;
  /** Length in whole seconds, read from the file. Null if it couldn't be determined. */
  durationSec: number | null;
}

/** Reads the duration ffmpeg reports for a file ("Duration: 00:03:25.12"). ffmpeg exits non-zero with no output file; that's expected. */
export async function probeDurationSec(filePath: string): Promise<number | null> {
  if (!ffmpegPath) return null;
  let stderr = '';
  try {
    const r = await execFileAsync(ffmpegPath, ['-hide_banner', '-i', filePath], { timeout: 20_000 });
    stderr = String(r.stderr);
  } catch (err: any) {
    stderr = String(err?.stderr || '');
  }
  return parseFfmpegDuration(stderr);
}

export function parseFfmpegDuration(output: string): number | null {
  const m = /Duration:\s*(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/.exec(output);
  if (!m) return null;
  const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return Number.isFinite(sec) && sec > 0 ? Math.max(1, Math.round(sec)) : null;
}

export async function transcodeAndUploadTrack(songId: string, inputBuffer: Buffer): Promise<TranscodeResult> {
  // Never store one file under four quality names: that would quietly break Data Saver.
  if (!ffmpegPath) throw new Error('Audio converter (ffmpeg) is missing on the server');
  // The system temp folder: the app folder is read-only for the server user in the Docker image.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `zema-transcode-${songId.replace(/[^A-Za-z0-9_-]/g, '')}-`));

  const inputFilePath = path.join(tmpDir, 'input.raw');
  fs.writeFileSync(inputFilePath, inputBuffer);

  const bitrates = ['32k', '64k', '128k', '192k', '320k'] as const;
  const fileUrls: Record<string, string> = {};

  const durationSec = await probeDurationSec(inputFilePath);

  try {
    for (const br of bitrates) {
      const outPath = path.join(tmpDir, `output-${br}.mp3`);
      await execFileAsync(ffmpegPath, [
        '-y',
        '-i', inputFilePath,
        // Audio only: cover pictures embedded in MP3/M4A files would otherwise go into the output.
        '-map', '0:a:0',
        '-vn',
        '-b:a', br,
        '-ac', '2',
        '-ar', '44100',
        outPath,
      ]);

      const transcodedBuffer = fs.readFileSync(outPath);
      const s3Key = `tracks/${songId}/${br}.mp3`;
      fileUrls[br] = await uploadMediaToR2(s3Key, transcodedBuffer, 'audio/mpeg');
    }

    // The player streams these MP3 files directly (with automatic quality), so no HLS playlist is made.
    const hlsMasterUrl = fileUrls['128k'];

    console.log(`✅ [FFMPEG TRANSCODER]: Transcoded track ${songId} into 32k, 64k, 128k, 192k and 320k MP3`);

    return {
      fileUrls: fileUrls as TranscodeResult['fileUrls'],
      hlsMasterUrl,
      durationSec,
    };
  } catch (err) {
    const stderr = String((err as { stderr?: string }).stderr || '');
    console.error('❌ [TRANSCODER ERROR]:', (err as Error).message.split('\n')[0], stderr.slice(-600));
    // A file ffmpeg can't read is the uploader's problem (400); anything else is ours (500).
    const unreadable = /Invalid data found|does not contain any stream|matches no streams|could not find codec|Invalid argument/i.test(stderr);
    throw Object.assign(new Error(unreadable ? 'UNREADABLE_AUDIO' : `Could not convert the audio: ${(err as Error).message.split('\n')[0]}`), {
      unreadable,
    });
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}
