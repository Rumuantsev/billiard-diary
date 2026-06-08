import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrainings, normalizeAthleteTrainings } from '../../shared/api/trainings';
import { statusLabels } from '../../shared/constants/training';
import type { AthleteTraining, Notice } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

function formatDateTimeRange(startsAt: string, endsAt: string) {
  const date = new Date(startsAt).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  });
  const formatter = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  return `${date}, ${formatter.format(new Date(startsAt))} - ${formatter.format(new Date(endsAt))}`;
}

export function AthleteHistoryPage({ token }: { token: string }) {
  const navigate = useNavigate();
  const [trainings, setTrainings] = useState<AthleteTraining[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadTrainings = useCallback(async () => {
    setIsLoading(true);
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const data = await getTrainings(token, { limit: 100 });
      const sortedTrainings = normalizeAthleteTrainings(data)
        .filter((training) => new Date(training.startsAt).getTime() < todayStart.getTime())
        .sort((first, second) => new Date(second.startsAt).getTime() - new Date(first.startsAt).getTime());
      setTrainings(sortedTrainings);
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить историю тренировок.' });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadTrainings();
  }, [loadTrainings]);

  return (
    <main className="page athlete-page">
      <PageTitle title="История" subtitle="Прошедшие тренировки" eyebrow="Спортсмен" />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="panel athlete-training-panel">
        <div className="panel-head">
          <div>
            <h2>Мои тренировки</h2>
            <small>{trainings.length} записей</small>
          </div>
        </div>

        {isLoading && <p className="empty-state">Загрузка истории...</p>}
        {!isLoading && trainings.length === 0 && <p className="empty-state">Прошедших тренировок пока нет.</p>}

        {!isLoading && trainings.length > 0 && (
          <div className="athlete-training-list">
            {trainings.map((training) => (
              <article className="athlete-training-card history-training-card" key={training.id}>
                <div>
                  <strong>{formatDateTimeRange(training.startsAt, training.endsAt)}</strong>
                  <small>{training.itemsCount ?? training.items?.length ?? 0} упражнений</small>
                </div>
                <span className={`pill status-${training.status}`}>{statusLabels[training.status] ?? training.status}</span>
                <button className="primary-button compact-button" type="button" onClick={() => navigate(`/trainings/${training.id}`)}>
                  Открыть
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
