// Tiny fetch wrapper for the Zema API. Session cookies are sent automatically (same origin).
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // empty / non-JSON body
  }
  if (!res.ok) {
    const fallback =
      res.status === 401 ? 'Your session has ended. Please sign in again.' : res.status === 403 ? 'You do not have permission to do that.' : `Request failed (${res.status})`;
    throw new ApiError(res.status, data?.error || fallback, data?.code);
  }
  return data as T;
}

export const api = {
  get: <T,>(url: string) => request<T>('GET', url),
  post: <T,>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  patch: <T,>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? {}),
  put: <T,>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  del: <T,>(url: string) => request<T>('DELETE', url),
};
