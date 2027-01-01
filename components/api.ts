export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const json = typeof init.body === 'string';
  const response = await fetch(url, {
    ...init,
    headers: json ? { 'Content-Type': 'application/json' } : undefined,
  }).catch(() => {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Request failed');
  return data as T;
}
