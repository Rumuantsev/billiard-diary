import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrainings } from '../../shared/api/trainings';
import { getGroups } from '../../shared/api/groups';
import { statusLabels } from '../../shared/constants/training';
import type { Group, GroupTraining, Notice, TrainingEnvelope } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

type CalendarTraining = {
  type: 'group' | 'athlete';
  id: string;
  startsAt: string;
  endsAt: string;
  status: GroupTraining['status'];
  targetTitle: string;
  athletesCount: number;
};

const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function CalendarPage({ token }: { token: string }) {
  const navigate = useNavigate();
  const calendarPanelRef = useRef<HTMLDivElement | null>(null);
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [trainings, setTrainings] = useState<TrainingEnvelope[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [calendarHeight, setCalendarHeight] = useState<number | null>(null);

  const groupNames = useMemo(() => new Map(groups.map((group) => [group.id, group.name])), [groups]);

  const loadMonth = useCallback(async () => {
    setIsLoading(true);
    setNotice(null);

    const first = toDateKey(startOfMonth(visibleMonth));
    const last = toDateKey(endOfMonth(visibleMonth));

    try {
      const [trainingsData, groupsData] = await Promise.all([
        getTrainings(token, { dateFrom: first, dateTo: last, limit: 100 }),
        getGroups(token),
      ]);
      setTrainings(trainingsData.trainings ?? []);
      setGroups(groupsData);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить календарь' });
    } finally {
      setIsLoading(false);
    }
  }, [token, visibleMonth]);

  useEffect(() => {
    void loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    const panel = calendarPanelRef.current;
    if (!panel) return;

    const updateHeight = () => setCalendarHeight(panel.getBoundingClientRect().height);
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(panel);

    return () => observer.disconnect();
  }, []);

  const calendarDays = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);
  const normalizedTrainings = useMemo(
    () => trainings.map((training) => normalizeTraining(training, groupNames)).filter(Boolean) as CalendarTraining[],
    [trainings, groupNames],
  );
  const dayTrainings = normalizedTrainings.filter((training) => toDateKey(new Date(training.startsAt)) === selectedDate);
  const trainingDates = new Set(normalizedTrainings.map((training) => toDateKey(new Date(training.startsAt))));
  const isSelectedDatePast = selectedDate < toDateKey(new Date());

  return (
    <main className="page">
      <PageTitle title="Календарь" subtitle="Выберите день, чтобы увидеть тренировки или создать новую тренировку на выбранную дату." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="calendar-layout">
        <div className="panel calendar-panel" ref={calendarPanelRef}>
          <div className="calendar-head">
            <button className="ghost-button compact" type="button" onClick={() => setVisibleMonth(addMonths(visibleMonth, -1))}>
              Назад
            </button>
            <div>
              <h2>{formatMonth(visibleMonth)}</h2>
              {isLoading && <small>Загрузка...</small>}
            </div>
            <button className="ghost-button compact" type="button" onClick={() => setVisibleMonth(addMonths(visibleMonth, 1))}>
              Вперед
            </button>
          </div>

          <div className="calendar-grid">
            {weekDays.map((day) => (
              <div className="calendar-weekday" key={day}>
                {day}
              </div>
            ))}
            {calendarDays.map((date) => {
              const key = toDateKey(date);
              const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
              const isSelected = key === selectedDate;
              const hasTraining = trainingDates.has(key);
              const isPast = key < toDateKey(new Date());

              return (
                <button
                  className={`calendar-day ${isCurrentMonth ? '' : 'muted'} ${isSelected ? 'selected' : ''} ${isPast ? 'past' : ''}`}
                  key={key}
                  onClick={() => setSelectedDate(key)}
                  type="button"
                >
                  <span>{date.getDate()}</span>
                  {hasTraining && <i />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="panel day-panel" style={calendarHeight ? { maxHeight: `${calendarHeight}px` } : undefined}>
          <div className="panel-head">
            <div>
              <h2>{formatFullDate(selectedDate)}</h2>
              {isSelectedDatePast && <small className="muted-text">На прошедший день нельзя создать тренировку.</small>}
            </div>
            <button
              className="primary-button compact-button create-training-calendar-button"
              disabled={isSelectedDatePast}
              onClick={() => navigate(`/calendar/new/${selectedDate}`)}
              type="button"
            >
              Создать тренировку
            </button>
          </div>

          <div className="stack-list day-training-list">
            {dayTrainings.map((training) => (
              <div className="calendar-training-row" key={`${training.type}-${training.id}`}>
                <div>
                  <strong>{formatTimeRange(training.startsAt, training.endsAt)}</strong>
                  <small>Тип: {training.type === 'group' ? 'Групповая' : 'Индивидуальная'}</small>
                  <small>Кому: {training.targetTitle}</small>
                  <small>Спортсменов: {training.athletesCount}</small>
                </div>
                <div className="calendar-row-actions">
                  <span className={`pill calendar-action-size status-${training.status}`}>{statusLabels[training.status] ?? training.status}</span>
                  <button
                    className="primary-button compact-button calendar-action-size"
                    type="button"
                    onClick={() => navigate(`/calendar/${training.type}/${training.id}`)}
                  >
                    Открыть
                  </button>
                </div>
              </div>
            ))}
            {!dayTrainings.length && <EmptyState text="На выбранный день тренировок нет." />}
          </div>
        </div>
      </section>
    </main>
  );
}

function normalizeTraining(training: TrainingEnvelope, groupNames: Map<string, string>): CalendarTraining | null {
  if (training.type === 'group' && training.groupTraining) {
    const value = training.groupTraining;
    return {
      type: 'group',
      id: value.id,
      startsAt: value.startsAt,
      endsAt: value.endsAt,
      status: value.status,
      targetTitle: groupNames.get(value.groupId) || `Группа #${value.groupId}`,
      athletesCount: value.athleteTrainingsCount ?? value.athleteTrainings?.length ?? 0,
    };
  }

  if (training.type === 'athlete' && training.athleteTraining) {
    const value = training.athleteTraining;
    return {
      type: 'athlete',
      id: value.id,
      startsAt: value.startsAt,
      endsAt: value.endsAt,
      status: value.status,
      targetTitle: value.athlete?.name || `Спортсмен #${value.athleteId}`,
      athletesCount: 1,
    };
  }

  return null;
}

function buildCalendarDays(month: Date) {
  const first = startOfMonth(month);
  const startOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(date);
}

function formatFullDate(dateKey: string) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${dateKey}T00:00:00`));
}

function formatTimeRange(startsAt: string, endsAt: string) {
  const formatter = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return `${formatter.format(new Date(startsAt))} - ${formatter.format(new Date(endsAt))}`;
}
