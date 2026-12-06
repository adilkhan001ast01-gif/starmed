export interface ApiClient {
  id: number;
  name: string;
}

interface ApiError {
  error?: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const apiError = typeof data === 'object' && data !== null
      ? data as ApiError
      : {};
    const message = apiError.error
      ? apiError.error
      : `Ошибка запроса: ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export const clientsApi = {
  getAll: () => request<ApiClient[]>('/api/clients'),

  create: (name: string) => request<ApiClient>('/api/clients', {
    method: 'POST',
    body: JSON.stringify({ name }),
  }),

  update: (id: number, name: string) => request<ApiClient>(`/api/clients/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  }),

  delete: (id: number) => request<{ message: string; client: ApiClient }>(`/api/clients/${id}`, {
    method: 'DELETE',
  }),
};
