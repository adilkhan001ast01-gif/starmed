export const apiOrigin = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
export const demo = import.meta.env.MODE === 'pages' && !apiOrigin;
let accessKey = '';
export const hasAccessKey = () => Boolean(accessKey);

export function setAccessKey(key: string) {
  accessKey = key;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (accessKey && !url.startsWith('/api/public/')) headers.set('Authorization', 'Bearer ' + accessKey);
  const response = await fetch(apiOrigin + url, { ...options, headers, cache: 'no-store' });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.error || 'Нет ответа от API клиники', response.status);
  }
  return data as T;
}
