import type { Group } from '../types/domain';
import { apiFetch } from './client';

export async function getGroups(token: string) {
  const data = await apiFetch<{ ok: true; groups: Group[] }>('/groups', token);
  return data.groups ?? [];
}

export async function getGroup(token: string, groupId: string | number) {
  const data = await apiFetch<{ ok: true; group: Group }>(`/groups/${groupId}`, token);
  return data.group;
}

export async function getGroupsWithDetails(token: string) {
  const groups = await getGroups(token);
  return Promise.all(groups.map((group) => getGroup(token, group.id)));
}

export async function createGroup(token: string, payload: { name?: string; title?: string; description?: string | null }) {
  const data = await apiFetch<{ ok: true; group: Group }>('/groups', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.group;
}

export async function updateGroup(token: string, groupId: string | number, payload: { name?: string; title?: string; description?: string | null }) {
  const data = await apiFetch<{ ok: true; group: Group }>(`/groups/${groupId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return data.group;
}

export async function deleteGroup(token: string, groupId: string | number) {
  const data = await apiFetch<{ ok: true; group?: Group }>(`/groups/${groupId}`, token, {
    method: 'DELETE',
  });
  return data.group;
}

export async function addAthleteToGroup(token: string, groupId: string | number, athleteId: string | number) {
  await apiFetch<{ ok: true }>(`/groups/${groupId}/athletes`, token, {
    method: 'POST',
    body: JSON.stringify({ athleteId }),
  });
}

export async function removeAthleteFromGroup(token: string, groupId: string | number, athleteId: string | number) {
  await apiFetch<{ ok: true }>(`/groups/${groupId}/athletes/${athleteId}`, token, {
    method: 'DELETE',
  });
}
