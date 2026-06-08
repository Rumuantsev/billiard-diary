import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createGroup, getGroups } from '../../shared/api/groups';
import { getUsersByRole } from '../../shared/api/users';
import type { Group, Notice, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';

interface GroupForm {
  name: string;
  description: string;
  athleteIds: string[];
}

const emptyForm: GroupForm = {
  name: '',
  description: '',
  athleteIds: [],
};

export function GroupsPage({ token }: { token: string }) {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [athletes, setAthletes] = useState<User[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [form, setForm] = useState<GroupForm>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [isLoadingAthletes, setIsLoadingAthletes] = useState(false);

  const loadGroups = useCallback(async () => {
    setIsLoadingGroups(true);

    try {
      const data = await getGroups(token);
      setGroups(data);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить группы' });
    } finally {
      setIsLoadingGroups(false);
    }
  }, [token]);

  const loadAthletes = useCallback(async () => {
    setIsLoadingAthletes(true);

    try {
      const data = await getUsersByRole(token, 'athlete');
      setAthletes(data);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить спортсменов' });
    } finally {
      setIsLoadingAthletes(false);
    }
  }, [token]);

  useEffect(() => {
    void loadGroups();
    void loadAthletes();
  }, [loadGroups, loadAthletes]);

  const toggleAthlete = (athleteId: string) => {
    setForm((current) => ({
      ...current,
      athleteIds: current.athleteIds.includes(athleteId)
        ? current.athleteIds.filter((id) => id !== athleteId)
        : [...current.athleteIds, athleteId],
    }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);

    if (!form.name.trim()) {
      setNotice({ type: 'error', text: 'Введите название группы.' });
      return;
    }

    setIsSaving(true);

    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      ...(form.athleteIds.length ? { athleteIds: form.athleteIds.map(Number) } : {}),
    };

    try {
      const createdGroup = await createGroup(token, body);

      setForm(emptyForm);
      setNotice({ type: 'success', text: `Группа "${createdGroup.name}" создана.` });
      await loadGroups();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось создать группу' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="page">
      <PageTitle title="Группы" subtitle="Создавайте тренировочные группы и управляйте их составом." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <section className="content-grid groups-page-grid">
        <form className="panel training-form" onSubmit={submit}>
          <h2>Новая группа</h2>
          <label>
            Название
            <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Junior A" />
          </label>
          <label>
            Описание
            <textarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              rows={3}
              placeholder="Например: утренняя группа начинающих"
            />
          </label>

          <div className="tool-section">
            <div className="panel-head">
              <div>
                <h3>Спортсмены в группе</h3>
                <small className="muted-text">Выбрано: {form.athleteIds.length}</small>
              </div>
              {isLoadingAthletes && <span className="pill">Загрузка...</span>}
            </div>

            <div className="checkbox-list group-athletes-scroll">
              {athletes.map((athlete) => (
                <label className="checkbox-row" key={athlete.id}>
                  <input type="checkbox" checked={form.athleteIds.includes(athlete.id)} onChange={() => toggleAthlete(athlete.id)} />
                  <span>
                    <strong>{athlete.name}</strong>
                    <small>{athlete.email}</small>
                  </span>
                </label>
              ))}
              {!athletes.length && !isLoadingAthletes && <EmptyState text="Можно создать группу без спортсменов." />}
            </div>
          </div>

          <button className="primary-button" disabled={isSaving}>
            {isSaving ? 'Создаем...' : 'Создать группу'}
          </button>
        </form>

        <section className="panel athletes-list-panel">
          <div className="panel-head athletes-list-head">
            <div>
              <h2>Мои группы</h2>
              <small>{groups.length} групп</small>
            </div>
            {isLoadingGroups && <span className="pill">Загрузка...</span>}
          </div>

          <div className="stack-list athletes-scroll-list">
            {groups.map((group) => (
              <article className="list-row group-row" key={group.id}>
                <div>
                  <strong>{group.name}</strong>
                  <small>{group.description || 'Без описания'}</small>
                </div>
                <div className="group-actions">
                  <span className="pill">{group.athletesCount ?? group.athletes?.length ?? 0} чел.</span>
                  <button className="primary-button compact-button" type="button" onClick={() => navigate(`/groups/${group.id}`)}>
                    Открыть
                  </button>
                </div>
              </article>
            ))}
            {!groups.length && !isLoadingGroups && <EmptyState text="Группы не найдены." />}
          </div>
        </section>
      </section>
    </main>
  );
}
