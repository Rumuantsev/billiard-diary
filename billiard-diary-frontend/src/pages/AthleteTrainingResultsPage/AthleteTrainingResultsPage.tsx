import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAthleteTraining, readAthleteTraining } from '../../shared/api/trainings';
import type { AthleteTraining, Notice, TrainingItem, TrainingItemStatus } from '../../shared/types/domain';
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

function getResultTone(item: TrainingItem) {
  const attempts = item.resultAttempts ?? 0;
  const successes = item.resultSuccesses ?? 0;
  const ratio = attempts > 0 ? successes / attempts : 0;

  if (ratio >= 0.7) return 'good';
  if (ratio >= 0.4) return 'middle';
  return 'low';
}

export function AthleteTrainingResultsPage({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [training, setTraining] = useState<AthleteTraining | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const items = useMemo(() => sortItems(training?.items ?? []), [training?.items]);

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
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить результаты.' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void loadTraining();
  }, [loadTraining]);

  return (
    <main className="page athlete-page">
      <PageTitle title="Результаты тренировки" subtitle={isLoading ? 'Загрузка...' : 'Итоги по упражнениям'} eyebrow="Спортсмен" />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="panel athlete-training-panel">
        <div className="panel-head">
          <div>
            <h2>Итоги</h2>
            <small>{items.length} упражнений</small>
          </div>
          <button className="ghost-button" type="button" onClick={() => navigate('/')}>
            К сегодняшним тренировкам
          </button>
        </div>

        {items.length === 0 && <p className="empty-state">Результаты пока недоступны.</p>}

        {items.length > 0 && (
          <div className="athlete-results-list">
            {items.map((item) => (
              <button
                className={`athlete-result-row result-tone-${getResultTone(item)}`}
                key={item.id ?? `${item.exerciseId}-${item.orderIndex}`}
                type="button"
                onClick={() => item.id && navigate(`/trainings/${id}/results/${item.id}`)}
                disabled={!item.id}
              >
                <div>
                  <strong>{item.exercise?.title ?? 'Упражнение'}</strong>
                  <small>{itemStatusLabels[item.status ?? 'not_started']}</small>
                </div>
                <div>
                  <span>План</span>
                  <strong>{item.targetAttempts}</strong>
                </div>
                <div>
                  <span>Успешно</span>
                  <strong>{item.resultSuccesses ?? 0}</strong>
                </div>
              </button>
            ))}
          </div>
        )}

        {training && <TrainingComments athleteTrainingId={training.id} token={token} mode="athlete" />}
      </section>
    </main>
  );
}
