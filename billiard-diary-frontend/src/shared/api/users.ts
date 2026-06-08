import type { User } from '../types/domain';
import { apiFetch } from './client';

export async function getUsersByRole(token: string, role: User['role']) {
  const data = await apiFetch<{ ok: true; users: User[] }>(`/users?role=${role}`, token);
  return data.users ?? [];
}

export async function getUser(token: string, userId: string | number) {
  const data = await apiFetch<{ ok: true; user: User }>(`/users/${userId}`, token);
  return data.user;
}

export async function updateUser(token: string, userId: string | number, payload: Partial<Pick<User, 'name' | 'email'>> & { password?: string }) {
  const data = await apiFetch<{ ok: true; user: User }>(`/users/${userId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function deleteUser(token: string, userId: string | number) {
  const data = await apiFetch<{ ok: true; user?: User }>(`/users/${userId}`, token, {
    method: 'DELETE',
  });
  return data.user;
}
