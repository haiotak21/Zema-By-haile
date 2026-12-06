// Small helpers for the admin forms that upload files (banners, news covers, podcast audio).
import { ApiError } from '../../../lib/api';

/** Sends a multipart form; reports upload progress (0–100) for big files like podcast episodes. */
export function sendForm<T>(method: 'POST' | 'PATCH', url: string, form: FormData, onProgress?: (pct: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.responseType = 'json';
    if (onProgress) xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      const data = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as T);
      else
        reject(
          new ApiError(
            xhr.status,
            data?.error || (xhr.status === 413 ? 'The file is too large.' : xhr.status === 401 ? 'Your session has ended. Please sign in again.' : `Request failed (${xhr.status})`)
          )
        );
    };
    xhr.onerror = () => reject(new ApiError(0, "Couldn't reach Zema. Check your connection."));
    xhr.send(form);
  });
}

/** A date for <input type="datetime-local"> (local time, no seconds). */
export function toLocalInput(d: string | Date | null | undefined): string {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Back from the input to an ISO time the server reads ('' stays empty). */
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : '');
