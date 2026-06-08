import type { Exercise, ExercisePosition } from '../types/domain';
import { apiFetch } from './client';

interface ExercisePayload {
  title: string;
  description?: string | null;
  folderId?: string | number | null;
  position: ExercisePosition;
}

function readArray<T>(data: unknown, keys: string[]): T[] {
  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === 'object') {
    for (const key of keys) {
      const value = (data as Record<string, unknown>)[key];
      if (Array.isArray(value)) return value as T[];
    }
  }

  return [];
}

export function readExercise(data: unknown): Exercise | null {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const value = record.exercise ?? record.data;
    if (value && typeof value === 'object') return value as Exercise;
  }

  return null;
}

export async function getExercises(token: string, limit = 100) {
  const data = await apiFetch<unknown>(`/exercises?limit=${limit}`, token);
  return readArray<Exercise>(data, ['exercises', 'items', 'data']);
}

export async function getExercise(token: string, id: string | number) {
  const data = await apiFetch<unknown>(`/exercises/${id}`, token);
  return readExercise(data);
}

export async function createExercise(token: string, payload: ExercisePayload) {
  const data = await apiFetch<{ ok: true; exercise: Exercise }>('/exercises', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.exercise;
}

export async function updateExercise(token: string, id: string | number, payload: ExercisePayload) {
  const data = await apiFetch<{ ok: true; exercise: Exercise }>(`/exercises/${id}`, token, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.exercise;
}

export async function moveExerciseToFolder(token: string, exerciseId: string | number, folderId: string | number | null) {
  await apiFetch(`/exercises/${exerciseId}`, token, {
    method: 'PUT',
    body: JSON.stringify({ folderId }),
  });
}
