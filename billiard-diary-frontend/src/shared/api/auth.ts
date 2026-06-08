import type { User } from '../types/domain';
import { apiFetch } from './client';

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'coach' | 'athlete';
}

export async function login(payload: LoginPayload) {
  return apiFetch<{ ok: true; accessToken: string; user: User }>('/auth/login', null, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerUser(token: string, payload: RegisterPayload) {
  return apiFetch<{ ok: true; accessToken: string; user: User }>('/auth/register', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getCurrentUser(token: string) {
  const data = await apiFetch<{ ok: true; user: User }>('/auth/me', token);
  return data.user;
}
