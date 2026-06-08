import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { registerUser } from '../../shared/api/auth';
import { deleteUser, getUsersByRole } from '../../shared/api/users';
import type { Notice, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

interface CoachForm {
  name: string;
  email: string;
  password: string;
}

const emptyForm: CoachForm = {
  name: '',
  email: '',
  password: '',
};

export function AdminCoachesPage({ token }: { token: string }) {
  const [coaches, setCoaches] = useState<User[]>([]);
  const [form, setForm] = useState<CoachForm>(emptyForm);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [coachToDelete, setCoachToDelete] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredCoaches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return coaches;
    return coaches.filter((coach) => `${coach.name} ${coach.email}`.toLowerCase().includes(query));
  }, [coaches, search]);

  const loadCoaches = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getUsersByRole(token, 'coach');
      setCoaches(data);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить тренеров.' });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCoaches();
  }, [loadCoaches]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);

    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      setNotice({ type: 'error', text: 'Заполните ФИО, почту и пароль тренера.' });
      return;
    }

    setIsSaving(true);
    try {
      const created = await registerUser(token, {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: 'coach',
      });

      setForm(emptyForm);
      setNotice({ type: 'success', text: `Тренер ${created.user.name} зарегистрирован.` });
      await loadCoaches();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось зарегистрировать тренера.' });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteCoach = async () => {
    if (!coachToDelete) return;

    setIsDeleting(true);
    setNotice(null);

    try {
      await deleteUser(token, coachToDelete.id);
      setNotice({ type: 'success', text: `Тренер ${coachToDelete.name} удален.` });
      setCoachToDelete(null);
      await loadCoaches();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить тренера.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="page">
      <PageTitle eyebrow="Администратор" title="Тренеры" subtitle="Регистрация тренеров и управление их учетными записями." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="content-grid admin-page-grid">
        <form className="panel training-form admin-create-form" onSubmit={submit}>
          <h2>Новый тренер</h2>
          <label>
            ФИО
            <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Иванов Иван" />
          </label>
          <label>
            Почта
            <input
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              type="email"
              placeholder="coach@example.com"
            />
          </label>
          <label>
            Пароль
            <input
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              type="password"
              placeholder="Минимум 3 символа"
            />
          </label>
          <button className="primary-button" disabled={isSaving}>
            {isSaving ? 'Регистрируем...' : 'Зарегистрировать тренера'}
          </button>
        </form>

        <section className="panel athletes-list-panel admin-coaches-panel">
          <div className="panel-head athletes-list-head">
            <div>
              <h2>Зарегистрированные тренеры</h2>
              <small>{filteredCoaches.length} из {coaches.length}</small>
            </div>
            {isLoading && <span className="pill">Загрузка...</span>}
          </div>

          <label className="search-field">
            Поиск
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ФИО или почта" />
          </label>

          <div className="stack-list athletes-scroll-list">
            {filteredCoaches.map((coach) => (
              <div className="list-row athlete-list-row admin-coach-row" key={coach.id}>
                <div>
                  <strong>{coach.name}</strong>
                  <small>{coach.email}</small>
                </div>
                <button className="danger-button compact-button" type="button" onClick={() => setCoachToDelete(coach)}>
                  Удалить
                </button>
              </div>
            ))}
            {!filteredCoaches.length && <EmptyState text={coaches.length ? 'Тренеры по этому запросу не найдены.' : 'Тренеры пока не зарегистрированы.'} />}
          </div>
        </section>
      </section>

      {coachToDelete && (
        <ConfirmDeleteCoachModal
          coachName={coachToDelete.name}
          isDeleting={isDeleting}
          onCancel={() => setCoachToDelete(null)}
          onConfirm={() => void deleteCoach()}
        />
      )}
    </main>
  );
}

function ConfirmDeleteCoachModal({
  coachName,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  coachName: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-coach-title">
        <h2 id="confirm-delete-coach-title">Удалить тренера?</h2>
        <p>
          Тренер «{coachName}» будет удален. Его учетная запись больше не сможет использоваться для входа.
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isDeleting}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Удаляем...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}