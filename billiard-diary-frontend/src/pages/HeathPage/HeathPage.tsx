import { useEffect, useState } from 'react';
import { getHeath } from '../../shared/api/health';
import type { HeathItem } from '../../shared/api/health';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import type { Notice } from '../../shared/types/domain';


export function HeathPage() {
  const [items, setItems] = useState<HeathItem[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getHeath()
      .then((data) => {
        setItems(data.items);
      })
      .catch((error) => {
        setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Не удалось загрузить данные.' });
      })
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <main className="page public-page heath-page">
      <PageTitle title="Heath" subtitle="Публичный список сущностей из базы данных." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Группы</h2>
            <small>Данные загружаются без авторизации</small>
          </div>
        </div>

        {isLoading && <EmptyState text="Загрузка..." />}
        {!isLoading && !items.length && <EmptyState text="Записей пока нет." />}
        {!isLoading && items.length > 0 && (
          <div className="stack-list">
            {items.map((item) => (
              <article className="list-row" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.description || 'Без описания'}</small>
                </div>
                <span className="pill">#{item.id}</span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
