import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExercisePreview } from '../../features/exercises/ExercisePreview';
import { SpinPicker } from '../../features/exercises/SpinPicker';
import { getAthleteTraining, readAthleteTraining } from '../../shared/api/trainings';
import { powerValues } from '../../shared/constants/training';
import type { AthleteTraining, Notice, TrainingItem } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

function sortItems(items: TrainingItem[]) {
  return [...items].sort((first, second) => first.orderIndex - second.orderIndex);
}

export function AthleteResultExercisePage({ token }: { token: string }) {
  const { id, itemId } = useParams();
  const navigate = useNavigate();
  const [training, setTraining] = useState<AthleteTraining | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const item = useMemo(() => sortItems(training?.items ?? []).find((trainingItem) => trainingItem.id === itemId), [itemId, training?.items]);
  const position = item?.exercise?.position;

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
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить упражнение.' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void loadTraining();
  }, [loadTraining]);

  return (
    <main className="page athlete-page">
      <PageTitle title={item?.exercise?.title ?? 'Упражнение'} subtitle={isLoading ? 'Загрузка...' : 'Схема и параметры'} eyebrow="Спортсмен" />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="exercise-detail-layout">
        <div className="panel exercise-detail-preview-panel">
          <div className="panel-head exercise-detail-head">
            <div>
              <h2>Схема упражнения</h2>
            </div>
            <button className="ghost-button" type="button" onClick={() => navigate(`/trainings/${id}/results`)}>
              Назад
            </button>
          </div>
          {item?.exercise ? <ExercisePreview exercise={item.exercise} size="full" showGuides /> : <p className="empty-state">Упражнение не найдено.</p>}
        </div>

        {item?.exercise && (
          <aside className="panel exercise-detail-info-panel">
            <h2>Параметры</h2>
            {item.exercise.description && <p>{item.exercise.description}</p>}
            <div className="exercise-detail-control">
              <h3>План: {item.targetAttempts}</h3>
            </div>
            <div className="exercise-detail-control">
              <h3>Успешно: {item.resultSuccesses ?? 0}</h3>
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
          </aside>
        )}
      </section>
    </main>
  );
}
