import type { TrainingComment } from '../types/domain';
import { apiFetch } from './client';

function normalizeComment(data: unknown): TrainingComment | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  return (record.comment ?? data) as TrainingComment;
}

export async function getTrainingComments(token: string, athleteTrainingId: string | number) {
  const data = await apiFetch<{ ok: true; comments: TrainingComment[] }>(`/trainings/athlete/${athleteTrainingId}/comments`, token);
  return data.comments ?? [];
}

export async function createTrainingComment(token: string, athleteTrainingId: string | number, text: string) {
  const data = await apiFetch<{ ok: true; comment: TrainingComment }>(`/trainings/athlete/${athleteTrainingId}/comments`, token, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return normalizeComment(data.comment);
}

export async function updateTrainingComment(token: string, athleteTrainingId: string | number, commentId: string | number, text: string) {
  const data = await apiFetch<{ ok: true; comment: TrainingComment }>(`/trainings/athlete/${athleteTrainingId}/comments/${commentId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ text }),
  });
  return normalizeComment(data.comment);
}

export async function deleteTrainingComment(token: string, athleteTrainingId: string | number, commentId: string | number) {
  await apiFetch(`/trainings/athlete/${athleteTrainingId}/comments/${commentId}`, token, { method: 'DELETE' });
}
