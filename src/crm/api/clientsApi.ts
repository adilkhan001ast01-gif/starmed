import { request } from './http';

export interface ApiClient {
  id: number;
  name: string;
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
