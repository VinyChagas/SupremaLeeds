export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export function authHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function postJson<T>(url: string, body: any, extraHeaders: Record<string,string> = {}) {
  const r = await fetch(`${API_URL}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err?.error || `Erro HTTP ${r.status}`);
  }
  return r.json() as Promise<T>;
}

export async function login(user: string, pass: string) {
  return postJson<{ token: string }>('/auth/login', { user, pass });
}