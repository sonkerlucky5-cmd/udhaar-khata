import { supabase } from './supabase';
export type Shop = { id: string; name: string; role: 'OWNER' | 'STAFF' };
export function selectShop(user: string, id?: string) {
  const key = 'khata.shop.' + user;
  if (id) localStorage.setItem(key, id);
  return localStorage.getItem(key);
}
export class ApiError extends Error {
  constructor(
    status: number,
    public code: string,
  ) {
    super(String(status));
  }
}
export async function api<T>(path: string, method = 'GET', body?: object, key?: string): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Error('401');
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';
  const res = await fetch(base + path, {
    method,
    cache: 'no-store',
    redirect: 'error',
    headers: {
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json',
      ...(key ? { 'Idempotency-Key': key } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new ApiError(res.status, error?.error?.code || String(res.status));
  }
  return (await res.json()).data;
}
