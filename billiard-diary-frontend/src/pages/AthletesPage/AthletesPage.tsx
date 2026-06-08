import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerUser } from '../../shared/api/auth';
import { getUsersByRole } from '../../shared/api/users';
import { addAthleteToGroup, getGroupsWithDetails } from '../../shared/api/groups';
import type { Group, Notice, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

interface AthleteForm {
  name: string;
  email: string;
  password: string;
  groupId: string;
}

const emptyForm: AthleteForm = {
  name: '',
  email: '',
  password: '',
  groupId: '',
};

export function AthletesPage({ token }: { token: string }) {
  const navigate = useNavigate();
  const [athletes, setAthletes] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [form, setForm] = useState<AthleteForm>(emptyForm);
  const [search, setSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const athleteGroups = useMemo(() => buildAthleteGroupsMap(groups), [groups]);
  const filteredAthletes = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return athletes;
    return athletes.filter((athlete) => athlete.name.toLowerCase().includes(query));
  }, [athletes, search]);

  const load = useCallback(async () => {
    const [athletesResult, groupsResult] = await Promise.allSettled([
      getUsersByRole(token, 'athlete'),
      loadGroupsWithAthletes(token),
    ]);

    if (athletesResult.status === 'fulfilled') setAthletes(athletesResult.value);
    if (groupsResult.status === 'fulfilled') setGroups(groupsResult.value);

    const failures = [athletesResult, groupsResult]
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => (result.reason instanceof Error ? result.reason.message : 'Не удалось загрузить данные'));

    if (failures.length) {
      setNotice({ type: 'error', text: `Не удалось загрузить часть данных: ${failures.join('; ')}` });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);

    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      setNotice({ type: 'error', text: 'Заполните ФИО, почту и пароль.' });
      return;
    }

    setIsSaving(true);

    try {
      const created = await registerUser(token, {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: 'athlete',
      });

      if (form.groupId) {
        await addAthleteToGroup(token, form.groupId, Number(created.user.id));
      }

      setForm(emptyForm);
      setNotice({ type: 'success', text: `Спортсмен ${created.user.name} зарегистрирован.` });
      await load();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось добавить спортсмена' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="page">
      <PageTitle title="Спортсмены" subtitle="Регистрация спортсменов и управление их учетными записями." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="content-grid athletes-page-grid">
        <form className="panel training-form" onSubmit={submit}>
          <h2>Добавить спортсмена</h2>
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
              placeholder="athlete@example.com"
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
          <label>
            Добавить в группу
            <select value={form.groupId} onChange={(event) => setForm((current) => ({ ...current, groupId: event.target.value }))}>
              <option value="">Без группы</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
          <button className="primary-button" disabled={isSaving}>
            {isSaving ? 'Добавляем...' : 'Добавить спортсмена'}
          </button>
        </form>

        <section className="panel athletes-list-panel">
          <div className="panel-head athletes-list-head">
            <div>
              <h2>Зарегистрированные спортсмены</h2>
              <small>{filteredAthletes.length} из {athletes.length}</small>
            </div>
          </div>

          <label className="search-field">
            Поиск по имени
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Введите ФИО" />
          </label>

          <div className="stack-list athletes-scroll-list">
            {filteredAthletes.map((athlete) => {
              const groupsForAthlete = athleteGroups.get(athlete.id) ?? [];

              return (
                <div className="list-row athlete-list-row" key={athlete.id}>
                  <div>
                    <strong>{athlete.name}</strong>
                    <small>{athlete.email}</small>
                    <div className="inline-pill-list">
                      {groupsForAthlete.length ? (
                        groupsForAthlete.map((group) => (
                          <span className="pill" key={group.id}>
                            {group.name}
                          </span>
                        ))
                      ) : (
                        <span className="muted-text">Без группы</span>
                      )}
                    </div>
                  </div>
                  <button className="primary-button compact-button" type="button" onClick={() => navigate(`/athletes/${athlete.id}`)}>
                    Открыть
                  </button>
                </div>
              );
            })}
            {!filteredAthletes.length && <EmptyState text={athletes.length ? 'Спортсмены по этому имени не найдены.' : 'Спортсмены не найдены.'} />}
          </div>
        </section>
      </section>
    </main>
  );
}

async function loadGroupsWithAthletes(token: string) {
  return getGroupsWithDetails(token);
}

function buildAthleteGroupsMap(groups: Group[]) {
  const map = new Map<string, Group[]>();

  groups.forEach((group) => {
    (group.athletes ?? []).forEach((athlete) => {
      const current = map.get(athlete.id) ?? [];
      current.push(group);
      map.set(athlete.id, current);
    });
  });

  return map;
}
