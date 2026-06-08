import { apiFetch } from './client';

export async function getFolders(token: string) {
  return apiFetch<unknown>('/folders', token);
}

export async function createFolder(token: string, title: string) {
  return apiFetch<unknown>('/folders', token, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function renameFolder(token: string, folderId: string | number, title: string) {
  await apiFetch(`/folders/${folderId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  });
}
