import type { AttendanceAnalytics, FilterOption, PerformanceAnalytics, ProgressAnalytics } from './analyticsTypes';
import { getOptionLabel, getRiskAthletes, percent } from './analyticsUtils';
import { AccuracyChart, AnalyticsTable, AthleteAttendanceChart, AttendanceByDateChart, ChartCard, KpiCard, ProgressChart, RiskAthletesList, WorkVolumeChart } from './AnalyticsWidgets';

function ScopedFilters({
  athletes,
  exercises,
  athleteId,
  exerciseId,
  groupSelected,
  showExercise,
  onAthleteChange,
  onExerciseChange,
}: {
  athletes: FilterOption[];
  exercises?: FilterOption[];
  athleteId: string;
  exerciseId?: string;
  groupSelected: boolean;
  showExercise?: boolean;
  onAthleteChange: (value: string) => void;
  onExerciseChange?: (value: string) => void;
}) {
  return (
    <section className={`panel analytics-filter-card ${showExercise ? 'two' : 'one'}`}>
      <label>
        Спортсмен
        <select value={athleteId} disabled={!groupSelected} onChange={(event) => onAthleteChange(event.target.value)}>
          <option value="">{groupSelected ? 'Все спортсмены' : 'Сначала выберите группу'}</option>
          {athletes.map((athlete) => (
            <option key={athlete.id} value={athlete.id}>{getOptionLabel(athlete)}</option>
          ))}
        </select>
      </label>
      {showExercise && (
        <label>
          Упражнение
          <select value={exerciseId} onChange={(event) => onExerciseChange?.(event.target.value)}>
            <option value="">Все упражнения</option>
            {(exercises ?? []).map((exercise) => (
              <option key={exercise.id} value={exercise.id}>{getOptionLabel(exercise)}</option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}

export function AttendanceSection({
  attendance,
  athletes,
  athleteId,
  groupSelected,
  mode,
  onModeChange,
  onAthleteChange,
}: {
  attendance: AttendanceAnalytics | null;
  athletes: FilterOption[];
  athleteId: string;
  groupSelected: boolean;
  mode: 'trainings' | 'athletes';
  onModeChange: (mode: 'trainings' | 'athletes') => void;
  onAthleteChange: (value: string) => void;
}) {
  const kpi = attendance?.kpi;
  const byDate = attendance?.byDate ?? [];
  const byTraining = attendance?.byTraining ?? [];
  const byAthlete = attendance?.byAthlete ?? [];
  const risks = getRiskAthletes(kpi?.riskAthletes?.length ? kpi.riskAthletes : byAthlete);

  return (
    <section className="analytics-tab-content">
      <ScopedFilters athletes={athletes} athleteId={athleteId} groupSelected={groupSelected} onAthleteChange={onAthleteChange} />

      <div className="analytics-kpi-grid four">
        <KpiCard label="Посещений" value={kpi?.presentCount ?? 0} tone="success" />
        <KpiCard label="Пропусков" value={kpi?.missedCount ?? 0} tone="danger" />
        <KpiCard label="Средняя посещаемость" value={percent(kpi?.attendanceRate ?? 0)} tone="info" />
        <KpiCard label="Зона внимания" value={<RiskAthletesList athletes={risks} />} tone="warning" />
      </div>

      <div className="analytics-chart-grid two">
        <ChartCard title="Посещаемость по датам">
          <AttendanceByDateChart rows={byDate} />
        </ChartCard>
        <ChartCard title="Посещаемость спортсменов">
          <AthleteAttendanceChart rows={byAthlete} />
        </ChartCard>
      </div>

      <div className="panel analytics-table-card">
        <div className="analytics-table-headline">
          <h3>Детализация посещаемости</h3>
          <div className="analytics-mode-toggle">
            <button type="button" className={mode === 'trainings' ? 'active' : ''} onClick={() => onModeChange('trainings')}>По тренировкам</button>
            <button type="button" className={mode === 'athletes' ? 'active' : ''} onClick={() => onModeChange('athletes')}>По спортсменам</button>
          </div>
        </div>
        {mode === 'trainings' ? (
          <AnalyticsTable rows={byTraining} columns={[["Дата", ['date', 'startsAt']], ["Группа", ['groupName']], ["Было", ['presentCount']], ["Не пришло", ['missedCount']], ["Посещаемость", ['attendanceRate']]]} />
        ) : (
          <AnalyticsTable rows={byAthlete} columns={[["Спортсмен", ['athleteName', 'name']], ["Группа", ['groupName']], ["Был", ['presentCount']], ["Не пришел", ['missedCount']], ["Посещаемость", ['attendanceRate']]]} />
        )}
      </div>
    </section>
  );
}

export function PerformanceSection({
  performance,
  athletes,
  exercises,
  athleteId,
  exerciseId,
  groupSelected,
  onAthleteChange,
  onExerciseChange,
}: {
  performance: PerformanceAnalytics | null;
  athletes: FilterOption[];
  exercises: FilterOption[];
  athleteId: string;
  exerciseId: string;
  groupSelected: boolean;
  onAthleteChange: (value: string) => void;
  onExerciseChange: (value: string) => void;
}) {
  const kpi = performance?.kpi;

  return (
    <section className="analytics-tab-content">
      <ScopedFilters athletes={athletes} exercises={exercises} athleteId={athleteId} exerciseId={exerciseId} groupSelected={groupSelected} showExercise onAthleteChange={onAthleteChange} onExerciseChange={onExerciseChange} />

      <div className="analytics-kpi-grid four">
        <KpiCard label="Общая точность" value={percent(kpi?.accuracy ?? 0)} tone="success" />
        <KpiCard label="Назначено упражнений" value={kpi?.assignedItemsCount ?? 0} />
        <KpiCard label="Выполнено упражнений" value={kpi?.completedItemsCount ?? 0} tone="info" />
        <KpiCard label="Всего попыток" value={kpi?.totalAttempts ?? 0} tone="violet" />
      </div>

      <div className="analytics-chart-grid two">
        <ChartCard title="Точность по датам">
          <AccuracyChart rows={performance?.accuracyByDate ?? []} />
        </ChartCard>
        <ChartCard title="Объем работы по датам">
          <WorkVolumeChart rows={performance?.volumeByDate ?? []} />
        </ChartCard>
      </div>

      <div className="panel analytics-table-card">
        <h3>Результативность тренировок и упражнений</h3>
        <AnalyticsTable rows={performance?.table?.rows ?? []} columns={[["Дата", ['date', 'startsAt']], ["Спортсмен", ['athleteName', 'name']], ["Группа", ['groupName']], ["Упражнение", ['exerciseTitle', 'title']], ["Назначено", ['assignedItemsCount', 'assignedCount']], ["Выполнено", ['completedItemsCount', 'completedCount']], ["Точность", ['accuracy']]]} />
      </div>
    </section>
  );
}

export function ProgressSection({
  progress,
  athletes,
  exercises,
  athleteId,
  exerciseId,
  groupSelected,
  onAthleteChange,
  onExerciseChange,
}: {
  progress: ProgressAnalytics | null;
  athletes: FilterOption[];
  exercises: FilterOption[];
  athleteId: string;
  exerciseId: string;
  groupSelected: boolean;
  onAthleteChange: (value: string) => void;
  onExerciseChange: (value: string) => void;
}) {
  return (
    <section className="analytics-tab-content">
      <ScopedFilters athletes={athletes} exercises={exercises} athleteId={athleteId} exerciseId={exerciseId} groupSelected={groupSelected} showExercise onAthleteChange={onAthleteChange} onExerciseChange={onExerciseChange} />

      <div className="analytics-kpi-grid four">
        <KpiCard label="Пар спортсмен + упражнение" value={progress?.pairsCount ?? 0} />
        <KpiCard label="Растут" value={progress?.growthCount ?? 0} tone="success" />
        <KpiCard label="Снижаются" value={progress?.declineCount ?? 0} tone="danger" />
        <KpiCard label="Без явного изменения" value={progress?.stableCount ?? 0} />
      </div>

      <ChartCard title="Динамика точности по парам спортсмен + упражнение">
        <ProgressChart series={progress?.chartSeries ?? []} fallbackRows={progress?.rows ?? []} />
      </ChartCard>

      <div className="panel analytics-table-card">
        <h3>Прогресс спортсменов по конкретным упражнениям</h3>
        <AnalyticsTable rows={progress?.rows ?? []} columns={[["Спортсмен", ['athleteName']], ["Группа", ['groupName']], ["Упражнение", ['exerciseTitle']], ["Выполнений", ['executions']], ["Попыток", ['attempts']], ["Ср. точность", ['avgAccuracy']], ["Первые выполнения", ['firstAvg']], ["Последние выполнения", ['lastAvg']], ["Дельта", ['delta']], ["Тренд", ['trend']]]} />
      </div>
    </section>
  );
}
