export type AnalyticsTab = 'attendance' | 'performance' | 'progress';
export type PeriodMode = 'month' | 'prev' | 'year' | '90' | 'custom';
export type Trend = 'growth' | 'decline' | 'stable';

export interface FilterOption {
  id: string | number;
  name?: string;
  title?: string;
  email?: string;
}

export interface AnalyticsFilters {
  groups: FilterOption[];
  athletes: FilterOption[];
  exercises: FilterOption[];
}

export interface AttendanceAnalytics {
  kpi?: {
    presentCount?: number;
    missedCount?: number;
    attendanceRate?: number;
    riskAthletes?: Array<Record<string, unknown>>;
  };
  byDate?: Array<Record<string, unknown>>;
  byTraining?: Array<Record<string, unknown>>;
  byAthlete?: Array<Record<string, unknown>>;
}

export interface PerformanceAnalytics {
  kpi?: {
    accuracy?: number;
    assignedItemsCount?: number;
    completedItemsCount?: number;
    totalAttempts?: number;
  };
  accuracyByDate?: Array<Record<string, unknown>>;
  volumeByDate?: Array<Record<string, unknown>>;
  table?: {
    mode?: 'summary' | 'detail';
    rows?: Array<Record<string, unknown>>;
  };
}

export interface ProgressAnalytics {
  pairsCount?: number;
  growthCount?: number;
  declineCount?: number;
  stableCount?: number;
  chartSeries?: Array<Record<string, unknown>>;
  rows?: Array<Record<string, unknown>>;
}
