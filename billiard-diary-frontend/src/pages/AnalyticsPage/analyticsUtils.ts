import type { AnalyticsTab, FilterOption, PeriodMode } from './analyticsTypes';

export const tabLabels: Record<AnalyticsTab, string> = {
  attendance: 'Посещаемость',
  performance: 'Результативность',
  progress: 'Прогресс по упражнениям',
};

export const chartColors = {
  blue: '#0f63ce',
  green: '#55c461',
  red: '#df4f63',
  orange: '#f0a319',
  violet: '#7c5cff',
  grid: '#d8e2ef',
  text: '#607089',
};

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRange(mode: PeriodMode) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (mode === 'prev') {
    return {
      from: toDateInputValue(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
      to: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 0)),
    };
  }

  if (mode === 'year') {
    return {
      from: toDateInputValue(new Date(today.getFullYear(), 0, 1)),
      to: toDateInputValue(new Date(today.getFullYear(), 11, 31)),
    };
  }

  if (mode === '90') {
    const from = new Date(today);
    from.setDate(from.getDate() - 90);
    return { from: toDateInputValue(from), to: toDateInputValue(today) };
  }

  return {
    from: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 1)),
    to: toDateInputValue(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  };
}

export function getOptionLabel(option: FilterOption) {
  return option.name ?? option.title ?? option.email ?? `#${option.id}`;
}

export function valueOf(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '-';
}

export function stringOf(value: unknown) {
  return value === undefined || value === null ? '-' : String(value);
}

export function numberOf(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

export function percent(value: unknown) {
  return `${Math.round(numberOf(value))}%`;
}

export function buildQuery(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const value = query.toString();
  return value ? `?${value}` : '';
}

export function getRiskAthletes(rows: Array<Record<string, unknown>>) {
  return rows
    .map((row) => ({
      name: stringOf(valueOf(row, ['athleteName', 'name', 'fullName', 'email'])),
      rate: numberOf(valueOf(row, ['attendanceRate', 'rate'])),
    }))
    .filter((athlete) => athlete.name !== '-' && athlete.rate <= 50)
    .sort((left, right) => left.rate - right.rate)
    .slice(0, 3);
}
