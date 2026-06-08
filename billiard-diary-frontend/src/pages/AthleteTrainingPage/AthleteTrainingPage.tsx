import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExercisePreview } from '../../features/exercises/ExercisePreview';
import { SpinPicker } from '../../features/exercises/SpinPicker';
import { getAthleteTraining, readAthleteTraining, updateAthleteTrainingItemResult, updateAthleteTrainingItemStatus, updateAthleteTrainingStatus } from '../../shared/api/trainings';
import { powerValues, statusLabels } from '../../shared/constants/training';
import type { AthleteTraining, Notice, TrainingItem, TrainingItemStatus, TrainingStatus } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { TrainingComments } from '../../shared/ui/TrainingComments';

const itemStatusLabels: Record<TrainingItemStatus, string> = {
  not_started: 'Не начато',
  in_progress: 'В процессе',
  completed: 'Выполнено',
  skipped: 'Пропущено',
};

function sortItems(items: TrainingItem[]) {
  return [...items].sort((first, second) => first.orderIndex - second.orderIndex);
}

function getAttempts(item: TrainingItem) {
  return {
    attempts: item.resultAttempts ?? 0,
    successes: item.resultSuccesses ?? 0,
    target: item.targetAttempts,
  };
}

function getActiveIndex(items: TrainingItem[]) {
  const inProgressIndex = items.findIndex((item) => item.status === 'in_progress');
  if (inProgressIndex >= 0) return inProgressIndex;

  const nextIndex = items.findIndex((item) => item.status !== 'completed' && item.status !== 'skipped');
  return nextIndex >= 0 ? nextIndex : Math.max(items.length - 1, 0);
}

export function AthleteTrainingPage({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [training, setTraining] = useState<AthleteTraining | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const items = useMemo(() => sortItems(training?.items ?? []), [training?.items]);
  const activeIndex = useMemo(() => getActiveIndex(items), [items]);
  const activeItem = items[activeIndex];
  const progress = activeItem ? getAttempts(activeItem) : null;
  const isLastExercise = activeIndex >= items.length - 1;
  const allCompleted = items.length > 0 && items.every((item) => item.status === 'completed' || item.status === 'skipped');
  const canFinishTraining = allCompleted || Boolean(isLastExercise && progress && progress.attempts >= progress.target);
  const canMoveNext = Boolean(progress && progress.attempts >= progress.target);

  const loadTraining = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    try {
      const data = await getAthleteTraining(token, id);
      const nextTraining = readAthleteTraining(data);
      if (!nextTraining) {
        setNotice({ type: 'error', text: 'Тренировка не найдена.' });
        return;
      }
      setTraining(nextTraining);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить тренировку.' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void loadTraining();
  }, [loadTraining]);

  const patchTrainingStatus = async (status: TrainingStatus) => {
    if (!id) return;
    await updateAthleteTrainingStatus(token, id, status);
  };

  const patchItemStatus = async (item: TrainingItem, status: TrainingItemStatus) => {
    if (!id || !item.id) return;
    await updateAthleteTrainingItemStatus(token, id, item.id, status);
  };

  const patchItemResult = async (item: TrainingItem, resultAttempts: number, resultSuccesses: number) => {
    if (!id || !item.id) return;
    await updateAthleteTrainingItemResult(token, id, item.id, resultAttempts, resultSuccesses);
  };

  const runAction = async (action: () => Promise<void>) => {
    setIsSaving(true);
    try {
      await action();
      await loadTraining();
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось сохранить изменения.' });
    } finally {
      setIsSaving(false);
    }
  };

  const startTraining = () =>
    runAction(async () => {
      await patchTrainingStatus('in_progress');
      const firstItem = items[0];
      if (firstItem) {
        await patchItemStatus(firstItem, 'in_progress');
      }
    });

  const addAttempt = (isSuccess: boolean) => {
    if (!activeItem || !progress || progress.attempts >= progress.target) return;
    void runAction(() => patchItemResult(activeItem, progress.attempts + 1, progress.successes + (isSuccess ? 1 : 0)));
  };

  const goNextExercise = () =>
    runAction(async () => {
      if (!activeItem) return;
      await patchItemStatus(activeItem, 'completed');
      const nextItem = items[activeIndex + 1];
      if (nextItem) {
        await patchItemStatus(nextItem, 'in_progress');
      }
    });

  const finishTraining = () =>
    runAction(async () => {
      if (activeItem && activeItem.status !== 'completed') {
        await patchItemStatus(activeItem, 'completed');
      }
      await patchTrainingStatus('completed');
      navigate(`/trainings/${id}/results`);
    });

  const position = activeItem?.exercise?.position;
  const canRecord = Boolean(activeItem?.id && progress && progress.attempts < progress.target);

  return (
    <main className="page athlete-page">
      <PageTitle title="Тренировка" subtitle={training ? statusLabels[training.status] ?? training.status : 'Загрузка...'} eyebrow="Спортсмен" />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      {isLoading && <p className="empty-state">Загрузка тренировки...</p>}

      {training && training.status !== 'in_progress' && training.status !== 'completed' && (
        <section className="panel athlete-training-panel">
          <div className="panel-head">
            <div>
              <h2>Упражнения</h2>
              <small>{items.length} упражнений в тренировке</small>
            </div>
            <button className="primary-button" type="button" onClick={startTraining} disabled={isSaving || items.length === 0}>
              Начать тренировку
            </button>
          </div>
          <TrainingItemsList items={items} />
        </section>
      )}

      {training && training.status === 'completed' && (
        <section className="panel athlete-training-panel">
          <div className="panel-head">
            <div>
              <h2>Тренировка завершена</h2>
              <small>Результаты уже сохранены</small>
            </div>
            <button className="primary-button" type="button" onClick={() => navigate(`/trainings/${training.id}/results`)}>
              Посмотреть результаты
            </button>
          </div>
          <TrainingItemsList items={items} />
          <TrainingComments athleteTrainingId={training.id} token={token} mode="athlete" />
        </section>
      )}

      {training && training.status === 'in_progress' && activeItem && (
        <section className="athlete-workout-layout">
          <div className="panel exercise-detail-preview-panel">
            <div className="panel-head">
              <div>
                <h2>{activeItem.exercise?.title ?? 'Упражнение'}</h2>
                <small>
                  Упражнение {activeIndex + 1} из {items.length}
                </small>
              </div>
              <span className={`pill status-${activeItem.status ?? 'not_started'}`}>{itemStatusLabels[activeItem.status ?? 'not_started']}</span>
            </div>
            {activeItem.exercise ? <ExercisePreview exercise={activeItem.exercise} size="full" showGuides /> : <p className="empty-state">Схема упражнения недоступна.</p>}
          </div>

          <aside className="panel athlete-result-panel">
            <h2>Результат</h2>
            <div className="athlete-attempts">
              <div>
                <span>Попытки</span>
                <strong>
                  {progress?.attempts ?? 0}/{progress?.target ?? 0}
                </strong>
              </div>
              <div>
                <span>Успешно</span>
                <strong>
                  {progress?.successes ?? 0}/{progress?.target ?? 0}
                </strong>
              </div>
            </div>

            <div className="athlete-action-grid">
              <button className="primary-button" type="button" onClick={() => addAttempt(true)} disabled={isSaving || !canRecord}>
                Попал
              </button>
              <button className="ghost-button" type="button" onClick={() => addAttempt(false)} disabled={isSaving || !canRecord}>
                Промах
              </button>
            </div>

            <div className="exercise-detail-control">
              <h3>Сила удара {position?.power ?? ''}</h3>
              <div className="power-grid readonly">
                {powerValues.map((value) => (
                  <button key={value} className={position?.power === value ? 'selected' : ''} type="button" disabled>
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div className="exercise-detail-control">
              <h3>Винт</h3>
              <SpinPicker spin={position?.spin} onChange={() => undefined} readonly />
            </div>

            <div className="athlete-action-grid">
              {!isLastExercise && (
                <button className="primary-button" type="button" onClick={goNextExercise} disabled={isSaving || !canMoveNext}>
                  Следующее упражнение
                </button>
              )}
              {canFinishTraining && (
                <button className="primary-button" type="button" onClick={finishTraining} disabled={isSaving}>
                  Завершить тренировку
                </button>
              )}
            </div>
          </aside>
        </section>
      )}
    </main>
  );
}

function TrainingItemsList({ items }: { items: TrainingItem[] }) {
  if (items.length === 0) {
    return <p className="empty-state">Упражнения пока не назначены.</p>;
  }

  return (
    <div className="athlete-exercise-list">
      {items.map((item) => (
        <article className="athlete-exercise-row" key={item.id ?? `${item.exerciseId}-${item.orderIndex}`}>
          <div>
            <strong>{item.exercise?.title ?? 'Упражнение'}</strong>
            <small>{item.targetAttempts} повторений</small>
          </div>
          <span className={`pill status-${item.status ?? 'not_started'}`}>{itemStatusLabels[item.status ?? 'not_started']}</span>
        </article>
      ))}
    </div>
  );
}
