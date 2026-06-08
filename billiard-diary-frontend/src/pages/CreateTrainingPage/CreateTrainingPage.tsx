import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { createTraining as createTrainingRequest } from '../../shared/api/trainings';
import { getExercises } from '../../shared/api/exercises';
import { getGroup, getGroups } from '../../shared/api/groups';
import type { Exercise, Group, Notice, User } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { GroupAssignments } from './GroupAssignments';
import type { AthleteItems, DraftTrainingItem } from './createTrainingTypes';
import { formatFullDate, todayKey } from './createTrainingUtils';
export function CreateTrainingPage({ token }: { token: string }) {
  const { date } = useParams();
  const navigate = useNavigate();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupAthletes, setGroupAthletes] = useState<User[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [groupId, setGroupId] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:30');
  const [athleteItems, setAthleteItems] = useState<AthleteItems>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isGroupLoading, setIsGroupLoading] = useState(false);

  const selectedDate = date ?? '';
  const isInvalidDate = !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate);
  const isPastDate = selectedDate < todayKey();

  const assignedCount = useMemo(
    () => Object.values(athleteItems).reduce((total, items) => total + items.length, 0),
    [athleteItems],
  );

  const load = useCallback(async () => {
    const [exercisesResult, groupsResult] = await Promise.allSettled([
      getExercises(token, 100),
      getGroups(token),
    ]);

    if (exercisesResult.status === 'fulfilled') setExercises(exercisesResult.value);
    if (groupsResult.status === 'fulfilled') setGroups(groupsResult.value);

    const failures = [exercisesResult, groupsResult]
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => (result.reason instanceof Error ? result.reason.message : 'Не удалось загрузить данные'));

    if (failures.length) {
      setNotice({ type: 'error', text: `Не удалось загрузить часть данных: ${failures.join('; ')}` });
    }
  }, [token]);

  const loadGroupAthletes = useCallback(
    async (nextGroupId: string) => {
      if (!nextGroupId) {
        setGroupAthletes([]);
        setAthleteItems({});
        return;
      }

      setIsGroupLoading(true);

      try {
        const data = await getGroup(token, nextGroupId);
        const members = data.athletes ?? [];
        setGroupAthletes(members);
        setAthleteItems((current) =>
          members.reduce<AthleteItems>((acc, athlete) => {
            acc[athlete.id] = current[athlete.id] ?? [];
            return acc;
          }, {}),
        );
      } catch (caught) {
        setGroupAthletes([]);
        setAthleteItems({});
        setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить состав группы' });
      } finally {
        setIsGroupLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!groupId && groups.length) {
      setGroupId(groups[0].id);
    }
  }, [groupId, groups]);

  useEffect(() => {
    void loadGroupAthletes(groupId);
  }, [groupId, loadGroupAthletes]);

  if (isInvalidDate || isPastDate) {
    return <Navigate to="/" replace />;
  }

  const makeDefaultItem = (): DraftTrainingItem | null => {
    const firstExercise = exercises[0];
    if (!firstExercise) return null;
    return { exerciseId: firstExercise.id, targetAttempts: '10' };
  };

  const addAthleteItem = (athleteId: string) => {
    const item = makeDefaultItem();
    if (!item) return;
    setAthleteItems((current) => ({
      ...current,
      [athleteId]: [...(current[athleteId] ?? []), item],
    }));
  };

  const updateAthleteItem = (athleteId: string, index: number, patch: Partial<DraftTrainingItem>) => {
    setAthleteItems((current) => ({
      ...current,
      [athleteId]: (current[athleteId] ?? []).map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  };

  const removeAthleteItem = (athleteId: string, index: number) => {
    setAthleteItems((current) => ({
      ...current,
      [athleteId]: (current[athleteId] ?? []).filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const toApiItems = (draftItems: DraftTrainingItem[]) =>
    draftItems.map((item, index) => ({
      exerciseId: Number(item.exerciseId),
      orderIndex: index,
      targetAttempts: Number(item.targetAttempts),
    }));

  const createTraining = async (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);

    if (!groupId) {
      setNotice({ type: 'error', text: 'Выберите группу.' });
      return;
    }

    if (endTime <= startTime) {
      setNotice({ type: 'error', text: 'Время окончания должно быть позже времени начала.' });
      return;
    }

    const invalidAssignment = groupAthletes
      .flatMap((athlete) =>
        (athleteItems[athlete.id] ?? []).map((item) => ({
          athleteName: athlete.name,
          attempts: Number(item.targetAttempts),
        })),
      )
      .find((item) => !Number.isInteger(item.attempts) || item.attempts < 1);

    if (invalidAssignment) {
      setNotice({
        type: 'error',
        text: `Проверьте количество повторений у спортсмена ${invalidAssignment.athleteName}: должно быть не меньше 1.`,
      });
      return;
    }

    setIsSaving(true);

    const startsAt = new Date(`${selectedDate}T${startTime}:00`).toISOString();
    const endsAt = new Date(`${selectedDate}T${endTime}:00`).toISOString();
    const payload = {
      groupId: Number(groupId),
      startsAt,
      endsAt,
      athleteTrainings: groupAthletes.map((athlete) => ({
        athleteId: Number(athlete.id),
        items: toApiItems(athleteItems[athlete.id] ?? []),
      })),
    };

    try {
      await createTrainingRequest(token, payload);
      navigate('/', { replace: true });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось создать тренировку' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="page">
      <PageTitle title="Создать тренировку" subtitle={`${formatFullDate(selectedDate)}. Укажите время и назначения.`} />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="training-create-layout">
        <form className="panel training-form" onSubmit={createTraining}>
          <div className="training-form-head">
            <div>
              <h2>Групповая тренировка</h2>
              <small>
                {formatFullDate(selectedDate)}, {startTime} - {endTime}
              </small>
            </div>
            <span className="pill">{assignedCount} назначений</span>
          </div>

          <div className="form-row">
            <label>
              Группа
              <select value={groupId} onChange={(event) => setGroupId(event.target.value)}>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Дата
              <input value={formatFullDate(selectedDate)} readOnly />
            </label>
          </div>

          <div className="form-row">
            <label>
              Начало
              <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
            </label>
            <label>
              Окончание
              <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
            </label>
          </div>

          <GroupAssignments
            athletes={groupAthletes}
            exercises={exercises}
            athleteItems={athleteItems}
            isLoading={isGroupLoading}
            onAddItem={addAthleteItem}
            onUpdateItem={updateAthleteItem}
            onRemoveItem={removeAthleteItem}
          />

          <div className="form-actions">
            <button className="ghost-button" type="button" onClick={() => navigate('/')}>
              Отмена
            </button>
            <button className="primary-button" disabled={isSaving || !groups.length}>
              {isSaving ? 'Создаем...' : 'Создать тренировку'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
