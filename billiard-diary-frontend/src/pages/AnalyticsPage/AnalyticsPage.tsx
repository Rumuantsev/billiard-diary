import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAnalyticsFilters, getAttendanceAnalytics, getPerformanceAnalytics, getProgressAnalytics } from '../../shared/api/analytics';
import type { Notice } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { AttendanceSection, PerformanceSection, ProgressSection } from './AnalyticsSections';
import type { AnalyticsFilters, AnalyticsTab, AttendanceAnalytics, PerformanceAnalytics, PeriodMode, ProgressAnalytics } from './analyticsTypes';
import { buildQuery, getOptionLabel, getRange, tabLabels } from './analyticsUtils';

export function AnalyticsPage({ token }: { token: string }) {
  const defaultRange = useMemo(() => getRange('month'), []);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('attendance');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [dateFrom, setDateFrom] = useState(defaultRange.from);
  const [dateTo, setDateTo] = useState(defaultRange.to);
  const [groupId, setGroupId] = useState('');
  const [athleteId, setAthleteId] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [filters, setFilters] = useState<AnalyticsFilters>({ groups: [], athletes: [], exercises: [] });
  const [attendance, setAttendance] = useState<AttendanceAnalytics | null>(null);
  const [performance, setPerformance] = useState<PerformanceAnalytics | null>(null);
  const [progress, setProgress] = useState<ProgressAnalytics | null>(null);
  const [attendanceMode, setAttendanceMode] = useState<'trainings' | 'athletes'>('trainings');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const baseParams = useMemo(
    () => ({ dateFrom, dateTo, groupId: groupId || undefined, athleteId: athleteId || undefined }),
    [athleteId, dateFrom, dateTo, groupId],
  );

  const applyPeriod = (mode: PeriodMode) => {
    setPeriodMode(mode);
    if (mode !== 'custom') {
      const range = getRange(mode);
      setDateFrom(range.from);
      setDateTo(range.to);
    }
  };

  const resetFilters = () => {
    const range = getRange('month');
    setPeriodMode('month');
    setDateFrom(range.from);
    setDateTo(range.to);
    setGroupId('');
    setAthleteId('');
    setExerciseId('');
  };

  const loadFilters = useCallback(async () => {
    try {
      const data = await getAnalyticsFilters(token, buildQuery(baseParams));
      setFilters(data);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить фильтры аналитики.' });
    }
  }, [baseParams, token]);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setNotice(null);
    try {
      const attendanceQuery = buildQuery(baseParams);
      const detailQuery = buildQuery({ ...baseParams, exerciseId: exerciseId || undefined });
      const [attendanceData, performanceData, progressData] = await Promise.all([
        getAttendanceAnalytics(token, attendanceQuery),
        getPerformanceAnalytics(token, detailQuery),
        getProgressAnalytics(token, detailQuery),
      ]);
      setAttendance(attendanceData);
      setPerformance(performanceData);
      setProgress(progressData);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить аналитику.' });
    } finally {
      setIsLoading(false);
    }
  }, [baseParams, exerciseId, token]);

  useEffect(() => {
    void loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleGroupChange = (value: string) => {
    setGroupId(value);
    setAthleteId('');
    setExerciseId('');
  };

  const handleAthleteChange = (value: string) => {
    setAthleteId(value);
    setExerciseId('');
  };

  return (
    <main className="page analytics-page analytics-dashboard">
      <PageTitle title="Аналитика" subtitle="Посещаемость, результативность и прогресс спортсменов." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="panel analytics-filter-card">
        <div className="analytics-filter-head">
          <div>
            <h2>Фильтры</h2>
            <small>Выберите период, группу и детализацию для графиков.</small>
          </div>
          <button className="ghost-button compact-button" type="button" onClick={resetFilters}>
            Сбросить фильтры
          </button>
        </div>
        <div className="analytics-filter-grid compact">
          <label>
            Период
            <select value={periodMode} onChange={(event) => applyPeriod(event.target.value as PeriodMode)}>
              <option value="month">Текущий месяц</option>
              <option value="prev">Прошлый месяц</option>
              <option value="year">Текущий год</option>
              <option value="90">Последние 90 дней</option>
              <option value="custom">Произвольный период</option>
            </select>
          </label>
          <label>
            С даты
            <input type="date" value={dateFrom} disabled={periodMode !== 'custom'} onChange={(event) => setDateFrom(event.target.value)} />
          </label>
          <label>
            По дату
            <input type="date" value={dateTo} disabled={periodMode !== 'custom'} onChange={(event) => setDateTo(event.target.value)} />
          </label>
          <label>
            Группа
            <select value={groupId} onChange={(event) => handleGroupChange(event.target.value)}>
              <option value="">Все группы</option>
              {filters.groups.map((group) => (
                <option key={group.id} value={group.id}>{getOptionLabel(group)}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <nav className="analytics-tabs" aria-label="Разделы аналитики">
        {(Object.keys(tabLabels) as AnalyticsTab[]).map((tab) => (
          <button key={tab} className={activeTab === tab ? 'active' : ''} type="button" onClick={() => setActiveTab(tab)}>
            {tabLabels[tab]}
          </button>
        ))}
      </nav>

      {isLoading && <span className="pill analytics-loading-pill">Загрузка...</span>}

      {activeTab === 'attendance' && (
        <AttendanceSection
          attendance={attendance}
          athletes={filters.athletes}
          athleteId={athleteId}
          groupSelected={Boolean(groupId)}
          mode={attendanceMode}
          onModeChange={setAttendanceMode}
          onAthleteChange={handleAthleteChange}
        />
      )}

      {activeTab === 'performance' && (
        <PerformanceSection
          performance={performance}
          athletes={filters.athletes}
          exercises={filters.exercises}
          athleteId={athleteId}
          exerciseId={exerciseId}
          groupSelected={Boolean(groupId)}
          onAthleteChange={handleAthleteChange}
          onExerciseChange={setExerciseId}
        />
      )}

      {activeTab === 'progress' && (
        <ProgressSection
          progress={progress}
          athletes={filters.athletes}
          exercises={filters.exercises}
          athleteId={athleteId}
          exerciseId={exerciseId}
          groupSelected={Boolean(groupId)}
          onAthleteChange={handleAthleteChange}
          onExerciseChange={setExerciseId}
        />
      )}
    </main>
  );
}
