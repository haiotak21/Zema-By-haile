import { LRCLine } from '../types';

export function parseLRC(lrcText: string): LRCLine[] {
  if (!lrcText) return [];
  const lines = lrcText.split('\n');
  const result: LRCLine[] = [];

  const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/;

  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const msStr = match[3] || '0';
      const ms = msStr.length === 2 ? parseInt(msStr, 10) * 10 : parseInt(msStr, 10);
      const totalSeconds = minutes * 60 + seconds + ms / 1000;

      const text = line.replace(timeRegex, '').trim();
      if (text) {
        result.push({
          time: totalSeconds,
          text: text,
        });
      }
    } else {
      // Plain line without timestamp
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('[')) {
        result.push({
          time: result.length * 4, // auto assign approximate fallback spacing
          text: trimmed,
        });
      }
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

export function exportLRC(lines: LRCLine[]): string {
  return lines
    .map((line) => {
      const mins = Math.floor(line.time / 60);
      const secs = Math.floor(line.time % 60);
      const ms = Math.floor((line.time % 1) * 100);
      const minStr = String(mins).padStart(2, '0');
      const secStr = String(secs).padStart(2, '0');
      const msStr = String(ms).padStart(2, '0');
      return `[${minStr}:${secStr}.${msStr}] ${line.text}`;
    })
    .join('\n');
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
