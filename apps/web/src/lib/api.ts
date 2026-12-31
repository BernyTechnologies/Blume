import { supabase } from './supabase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiGet<T>(path: string, auth = false): Promise<T> {
  const headers: Record<string, string> = auth ? await getAuthHeaders() : {};
  const res = await fetch(path, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error HTTP ${res.status}`);
  return data as T;
}

export async function apiJson<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  auth = false
): Promise<T> {
  const authHeaders = auth ? await getAuthHeaders() : {};
  const res = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || (Array.isArray(data.details) ? data.details.join(', ') : `Error HTTP ${res.status}`));
  return data as T;
}

export async function apiFormData<T>(
  path: string,
  method: 'POST' | 'PUT',
  formData: FormData,
  auth = false
): Promise<T> {
  const authHeaders = auth ? await getAuthHeaders() : {};
  const res = await fetch(path, {
    method,
    headers: authHeaders,
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || (Array.isArray(data.details) ? data.details.join(', ') : `Error HTTP ${res.status}`));
  return data as T;
}
