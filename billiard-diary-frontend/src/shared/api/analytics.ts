import type { AnalyticsFilters, AttendanceAnalytics, PerformanceAnalytics, ProgressAnalytics } from '../../pages/AnalyticsPage/analyticsTypes';
import { apiFetch } from './client';

export async function getAnalyticsFilters(token: string, query: string) {
  const data = await apiFetch<{ ok: true; filters: AnalyticsFilters }>(`/analytics/filters${query}`, token);
  return data.filters;
}

export async function getAttendanceAnalytics(token: string, query: string) {
  const data = await apiFetch<{ ok: true; attendance: AttendanceAnalytics }>(`/analytics/attendance${query}`, token);
  return data.attendance;
}

export async function getPerformanceAnalytics(token: string, query: string) {
  const data = await apiFetch<{ ok: true; performance: PerformanceAnalytics }>(`/analytics/performance${query}`, token);
  return data.performance;
}

export async function getProgressAnalytics(token: string, query: string) {
  const data = await apiFetch<{ ok: true; progress: ProgressAnalytics }>(`/analytics/progress${query}`, token);
  return data.progress;
}
