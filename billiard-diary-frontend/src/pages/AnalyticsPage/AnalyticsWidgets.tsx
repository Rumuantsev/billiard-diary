import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../../shared/ui/EmptyState';
import type { Trend } from './analyticsTypes';
import { chartColors, numberOf, percent, stringOf, valueOf } from './analyticsUtils';

export function RiskAthletesList({ athletes }: { athletes: Array<{ name: string; rate: number }> }) {
  if (!athletes.length) {
    return <small className="analytics-risk-empty">Нет спортсменов ниже 50%</small>;
  }

  return (
    <ul className="analytics-risk-list">
      {athletes.map((athlete) => (
        <li key={`${athlete.name}-${athlete.rate}`}>
          <span>{athlete.name}</span>
          <strong>{Math.round(athlete.rate)}%</strong>
        </li>
      ))}
    </ul>
  );
}
export function KpiCard({ label, value, tone = 'default' }: { label: string; value: ReactNode; tone?: 'default' | 'success' | 'danger' | 'info' | 'warning' | 'violet' }) {
  return (
    <article className={`analytics-kpi-card tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel analytics-chart-card recharts-card">
      <h3>{title}</h3>
      <div className="analytics-chart-box recharts-box">{children}</div>
    </section>
  );
}

export function AttendanceByDateChart({ rows }: { rows: Array<Record<string, unknown>> }) {
  const data = rows.slice(0, 14).map((row) => ({
    label: shortDateLabel(stringOf(valueOf(row, ['date', 'trainingDate']))),
    fullLabel: formatDateLabel(stringOf(valueOf(row, ['date', 'trainingDate']))),
    present: numberOf(valueOf(row, ['presentCount', 'present'])),
    missed: numberOf(valueOf(row, ['missedCount', 'missed'])),
  }));
  if (!data.length) return <EmptyState text="Данных пока нет." />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}>
        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={{ fill: chartColors.text, fontSize: 13 }} />
        <YAxis allowDecimals={false} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''} formatter={(value, _, props) => [value, props.dataKey === 'present' ? 'Был' : 'Не пришел']} />
        <Legend formatter={(_, entry) => (entry.dataKey === 'present' ? 'Был' : 'Не пришел')} />
        <Bar dataKey="present" name="Был" stackId="attendance" fill={chartColors.green} />
        <Bar dataKey="missed" name="Не пришел" stackId="attendance" fill={chartColors.red} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AthleteAttendanceChart({ rows }: { rows: Array<Record<string, unknown>> }) {
  const data = rows.slice(0, 12).map((row) => {
    const rate = numberOf(valueOf(row, ['attendanceRate', 'rate']));
    return {
      name: stringOf(valueOf(row, ['athleteName', 'name'])),
      rate,
      present: numberOf(valueOf(row, ['presentCount', 'present'])),
      missed: numberOf(valueOf(row, ['missedCount', 'missed'])),
      fill: rate >= 70 ? chartColors.green : chartColors.red,
    };
  });
  if (!data.length) return <EmptyState text="Данных пока нет." />;

  return (
    <ResponsiveContainer width="100%" height={Math.max(300, data.length * 30)}>
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 24, bottom: 8 }}>
        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 100]} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <YAxis type="category" dataKey="name" width={92} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <Tooltip formatter={(value, _, props) => [`${Math.round(Number(value))}%`, `Посещаемость (${props.payload.present} был, ${props.payload.missed} не пришел)`]} />
        <Bar dataKey="rate">
          {data.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AccuracyChart({ rows }: { rows: Array<Record<string, unknown>> }) {
  const data = rows.slice(0, 18).map((row) => ({
    label: shortDateLabel(stringOf(valueOf(row, ['date']))),
    fullLabel: formatDateLabel(stringOf(valueOf(row, ['date']))),
    accuracy: numberOf(valueOf(row, ['accuracy'])),
  }));
  if (!data.length) return <EmptyState text="Данных пока нет." />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsLineChart data={data} margin={{ top: 12, right: 24, left: 0, bottom: 8 }}>
        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={{ fill: chartColors.text, fontSize: 13 }} />
        <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''} formatter={(value) => [`${Math.round(Number(value))}%`, 'Точность']} />
        <Legend />
        <Line type="monotone" dataKey="accuracy" name="Точность" stroke={chartColors.blue} strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} />
      </RechartsLineChart>
    </ResponsiveContainer>
  );
}

export function WorkVolumeChart({ rows }: { rows: Array<Record<string, unknown>> }) {
  const data = rows.slice(0, 14).map((row) => ({
    label: shortDateLabel(stringOf(valueOf(row, ['date']))),
    fullLabel: formatDateLabel(stringOf(valueOf(row, ['date']))),
    assigned: numberOf(valueOf(row, ['assignedItemsCount', 'assignedCount', 'assigned'])),
    completed: numberOf(valueOf(row, ['completedItemsCount', 'completedCount', 'completed'])),
  }));
  if (!data.length) return <EmptyState text="Данных пока нет." />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}>
        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={{ fill: chartColors.text, fontSize: 13 }} />
        <YAxis allowDecimals={false} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''} formatter={(value, _, props) => [value, props.dataKey === 'assigned' ? 'Назначено' : 'Выполнено']} />
        <Legend formatter={(_, entry) => (entry.dataKey === 'assigned' ? 'Назначено' : 'Выполнено')} />
        <Bar dataKey="assigned" name="Назначено" fill={chartColors.blue} />
        <Bar dataKey="completed" name="Выполнено" fill={chartColors.green} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProgressChart({ series, fallbackRows }: { series: Array<Record<string, unknown>>; fallbackRows: Array<Record<string, unknown>> }) {
  const seriesData = normalizeProgressRows(series);
  const fallbackData = normalizeProgressRows(fallbackRows);
  const dataSource = hasVisibleProgress(seriesData) ? seriesData : fallbackData;
  const data = dataSource.slice(0, 12);
  if (!data.length) return <EmptyState text="Данных пока нет." />;

  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={data} margin={{ top: 12, right: 24, left: 0, bottom: 24 }}>
        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" />
        <XAxis dataKey="shortName" interval={0} tick={{ fill: chartColors.text, fontSize: 12 }} />
        <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: chartColors.text, fontSize: 13 }} />
        <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ''} formatter={(value, _, props) => [`${Math.round(Number(value))}%`, props.dataKey === 'first' ? 'Первые выполнения' : `Последние выполнения, дельта ${props.payload.delta > 0 ? '+' : ''}${Math.round(props.payload.delta)} п.п.`]} />
        <Legend formatter={(_, entry) => (entry.dataKey === 'first' ? 'Первые выполнения' : 'Последние выполнения')} />
        <Bar dataKey="first" fill={chartColors.blue} />
        <Bar dataKey="last" fill={chartColors.violet} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function normalizeProgressRows(rows: Array<Record<string, unknown>>) {
  return rows.map((row) => {
    const athleteName = stringOf(valueOf(row, ['athleteName', 'name', 'athlete']));
    const exerciseTitle = stringOf(valueOf(row, ['exerciseTitle', 'title', 'exerciseName', 'exercise']));
    const first = numberOf(valueOf(row, ['firstAvg', 'firstAccuracy', 'startAccuracy', 'first', 'firstValue']));
    const last = numberOf(valueOf(row, ['lastAvg', 'lastAccuracy', 'endAccuracy', 'avgAccuracy', 'last', 'lastValue']));
    const trend = stringOf(valueOf(row, ['trend'])) as Trend;
    return {
      name: exerciseTitle === '-' ? athleteName : `${athleteName} / ${exerciseTitle}`,
      shortName: exerciseTitle === '-' ? shortLabel(athleteName) : `${shortLabel(athleteName)} / ${shortLabel(exerciseTitle)}`,
      first,
      last,
      delta: numberOf(valueOf(row, ['delta'])),
      trend,
    };
  });
}

function hasVisibleProgress(data: Array<{ first: number; last: number }>) {
  return data.some((row) => row.first > 0 || row.last > 0);
}

export function AnalyticsTable({ rows, columns }: { rows: Array<Record<string, unknown>>; columns: Array<[string, string[]]> }) {
  if (!rows.length) return <EmptyState text="Данных пока нет." />;
  return (
    <div className="analytics-table-wrap">
      <table className="analytics-table">
        <thead>
          <tr>{columns.map(([label]) => <th key={label}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.slice(0, 250).map((row, index) => (
            <tr key={index}>
              {columns.map(([label, keys]) => {
                  const value = valueOf(row, keys);
                  return (
                    <td key={label} className={getAnalyticsCellClass(value, keys)}>
                      {formatCell(value, label, keys)}
                    </td>
                  );
                })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCell(value: unknown, label: string, keys: string[]) {
  if (value === '-') return value;
  if (keys.includes('trend')) {
    const labels: Record<string, string> = { growth: 'Растет', decline: 'Снижается', stable: 'Ровно' };
    return <span className={`analytics-badge trend-${String(value)}`}>{labels[String(value)] ?? String(value)}</span>;
  }
  if (keys.includes('delta')) {
    const number = numberOf(value);
    return <span className={`analytics-badge ${getDeltaTone(number)}`}>{number > 0 ? '+' : ''}{Math.round(number)} п.п.</span>;
  }
  if (isPercentColumn(keys, label)) {
    return <span className={`analytics-badge ${getPercentTone(numberOf(value))}`}>{percent(value)}</span>;
  }
  if (isPositiveCountColumn(keys)) {
    return <span className="analytics-count-pill good">{stringOf(value)}</span>;
  }
  if (isNegativeCountColumn(keys)) {
    return <span className="analytics-count-pill bad">{stringOf(value)}</span>;
  }
  return stringOf(value);
}

function getAnalyticsCellClass(value: unknown, keys: string[]) {
  if (keys.includes('trend')) return `analytics-cell-colored trend-${String(value)}`;
  if (keys.includes('delta')) return `analytics-cell-colored ${getDeltaTone(numberOf(value))}`;
  if (isPercentColumn(keys, '')) return `analytics-cell-colored ${getPercentTone(numberOf(value))}`;
  if (isPositiveCountColumn(keys)) return 'analytics-cell-colored good';
  if (isNegativeCountColumn(keys)) return 'analytics-cell-colored bad';
  return undefined;
}

function isPercentColumn(keys: string[], label: string) {
  return keys.some((key) => ['attendanceRate', 'rate', 'accuracy', 'avgAccuracy', 'firstAvg', 'lastAvg'].includes(key)) || label === '%';
}

function isPositiveCountColumn(keys: string[]) {
  return keys.some((key) => ['presentCount', 'present', 'completedItemsCount', 'completedCount', 'executions'].includes(key));
}

function isNegativeCountColumn(keys: string[]) {
  return keys.some((key) => ['missedCount', 'missed'].includes(key));
}

function getPercentTone(value: number) {
  if (value >= 75) return 'good';
  if (value >= 45) return 'warn';
  return 'bad';
}

function getDeltaTone(value: number) {
  if (value > 0) return 'good';
  if (value < 0) return 'bad';
  return 'neutral';
}

function formatDateLabel(value: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
  }
  return value;
}

function shortDateLabel(value: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [year, month, day] = value.slice(0, 10).split('-');
    return `${day}.${month}.${year.slice(2)}`;
  }
  return shortLabel(value);
}

function shortLabel(value: string) {
  return value.length > 12 ? `${value.slice(0, 12)}...` : value;
}

