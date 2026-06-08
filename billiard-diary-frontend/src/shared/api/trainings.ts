import { apiFetch } from './client';
import type { AthleteTraining, AttendanceStatus, GroupTraining, TrainingEnvelope, TrainingItemStatus, TrainingStatus } from '../types/domain';

export type TrainingsQuery = {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
};

export type TrainingItemPayload = {
  exerciseId: number;
  orderIndex: number;
  targetAttempts: number;
};

export type CreateTrainingPayload = {
  groupId: number;
  startsAt: string;
  endsAt: string;
  athleteTrainings: Array<{
    athleteId: number;
    items: TrainingItemPayload[];
  }>;
};

// Keep query building in one place to avoid hand-written URL strings in pages.
function buildTrainingsQuery(query: TrainingsQuery = {}) {
  const params = new URLSearchParams();

  if (query.date) params.set('date', query.date);
  if (query.dateFrom) params.set('dateFrom', query.dateFrom);
  if (query.dateTo) params.set('dateTo', query.dateTo);
  if (query.limit) params.set('limit', String(query.limit));

  const value = params.toString();
  return value ? `?${value}` : '';
}

export function getTrainings(token: string, query: TrainingsQuery = {}) {
  return apiFetch<{ ok?: true; trainings?: TrainingEnvelope[]; athleteTrainings?: AthleteTraining[]; data?: TrainingEnvelope[] | AthleteTraining[] }>(`/trainings${buildTrainingsQuery(query)}`, token);
}

export function createTraining(token: string, payload: CreateTrainingPayload) {
  return apiFetch<{ ok: true; training: TrainingEnvelope }>('/trainings', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getGroupTraining(token: string, trainingId: string) {
  return apiFetch<{ ok: true; groupTraining: GroupTraining }>(`/trainings/group/${trainingId}`, token);
}

export function getAthleteTraining(token: string, trainingId: string) {
  return apiFetch<{ ok: true; athleteTraining: AthleteTraining }>(`/trainings/athlete/${trainingId}`, token);
}

export function updateGroupTrainingStatus(token: string, trainingId: string, status: TrainingStatus) {
  return apiFetch<{ ok: true; groupTraining: GroupTraining }>(`/trainings/group/${trainingId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateAthleteTrainingStatus(token: string, trainingId: string, status: TrainingStatus) {
  return apiFetch<{ ok: true; athleteTraining: AthleteTraining }>(`/trainings/athlete/${trainingId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function deleteGroupTraining(token: string, trainingId: string) {
  return apiFetch(`/trainings/group/${trainingId}`, token, { method: 'DELETE' });
}

export function deleteAthleteTraining(token: string, trainingId: string) {
  return apiFetch(`/trainings/athlete/${trainingId}`, token, { method: 'DELETE' });
}

export function updateAthleteTrainingAttendance(token: string, trainingId: string, attendanceStatus: AttendanceStatus) {
  return apiFetch<{ ok: true; athleteTraining: AthleteTraining }>(`/trainings/athlete/${trainingId}/attendance`, token, {
    method: 'PATCH',
    body: JSON.stringify({ attendanceStatus }),
  });
}

export function createAthleteTrainingItem(token: string, trainingId: string, payload: TrainingItemPayload) {
  return apiFetch(`/trainings/athlete/${trainingId}/items`, token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAthleteTrainingItem(token: string, trainingId: string, itemId: string, payload: TrainingItemPayload) {
  return apiFetch(`/trainings/athlete/${trainingId}/items/${itemId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAthleteTrainingItem(token: string, trainingId: string, itemId: string) {
  return apiFetch(`/trainings/athlete/${trainingId}/items/${itemId}`, token, { method: 'DELETE' });
}

export function updateAthleteTrainingItemStatus(token: string, trainingId: string, itemId: string, status: TrainingItemStatus) {
  return apiFetch(`/trainings/athlete/${trainingId}/items/${itemId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateAthleteTrainingItemResult(token: string, trainingId: string, itemId: string, resultAttempts: number, resultSuccesses: number) {
  return apiFetch(`/trainings/athlete/${trainingId}/items/${itemId}/result`, token, {
    method: 'PATCH',
    body: JSON.stringify({ resultAttempts, resultSuccesses }),
  });
}

// The deployed backend and older local versions used slightly different response wrappers.
export function readAthleteTraining(data: unknown): AthleteTraining | null {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    return (record.athleteTraining ?? record.training ?? record.data ?? null) as AthleteTraining | null;
  }

  return null;
}

// Athlete pages consume a flat list even when the API returns training envelopes.
export function normalizeAthleteTrainings(data: { trainings?: TrainingEnvelope[]; athleteTrainings?: AthleteTraining[]; data?: TrainingEnvelope[] | AthleteTraining[] }): AthleteTraining[] {
  const source = data.trainings ?? data.athleteTrainings ?? data.data ?? [];

  return source
    .map((item) => {
      if ('athleteTraining' in item) return item.athleteTraining;
      return item as AthleteTraining;
    })
    .filter(Boolean) as AthleteTraining[];
}
