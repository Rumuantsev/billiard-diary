import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrainings, normalizeAthleteTrainings } from '../../shared/api/trainings';
import { statusLabels } from '../../shared/constants/training';
import type { AthleteTraining, Notice, User } from '../../shared/types/domain';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatTimeRange(startsAt: string, endsAt: string) {
  const formatter = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return `${formatter.format(new Date(startsAt))} - ${formatter.format(new Date(endsAt))}`;
}

export function AthleteTodayPage({ token, user }: { token: string; user: User }) {
  const navigate = useNavigate();
  const today = useMemo(() => toDateKey(new Date()), []);
  const [trainings, setTrainings] = useState<AthleteTraining[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadTrainings = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getTrainings(token, { date: today, limit: 100 });
      setTrainings(normalizeAthleteTrainings(data));
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить тренировки.' });
    } finally {
      setIsLoading(false);
    }
  }, [today, token]);

  useEffect(() => {
    void loadTrainings();
  }, [loadTrainings]);

  return (
    <main className="page athlete-page">
      <PageTitle title="Сегодняшние тренировки" subtitle={user.name} eyebrow="Спортсмен" />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="panel athlete-training-panel">
        <div className="panel-head">
          <div>
            <h2>Тренировки на сегодня</h2>
            <small>{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
          </div>
        </div>

        {isLoading && <p className="empty-state">Загрузка тренировок...</p>}
        {!isLoading && trainings.length === 0 && <p className="empty-state">На сегодня тренировок нет.</p>}

        {!isLoading && trainings.length > 0 && (
          <div className="athlete-training-list">
            {trainings.map((training) => (
              <article className="athlete-training-card" key={training.id}>
                <div>
                  <strong>{formatTimeRange(training.startsAt, training.endsAt)}</strong>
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
