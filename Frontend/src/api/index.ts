const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const TRIMMED_API_URL = RAW_API_URL.replace(/\/+$/, '');
export const API_BASE_URL = TRIMMED_API_URL.endsWith('/api')
  ? TRIMMED_API_URL.slice(0, -4)
  : TRIMMED_API_URL;

export function apiUrl(path: string) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized.startsWith('/api/')) {
    return `${API_BASE_URL}${normalized}`;
  }
  return `${API_BASE_URL}/api${normalized}`;
}

export function authHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function postJson<T>(url: string, body: any, extraHeaders: Record<string, string> = {}) {
  const r = await fetch(apiUrl(url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body)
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
