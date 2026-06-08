import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getUsersByRole } from '../../shared/api/users';
import { addAthleteToGroup, deleteGroup as deleteGroupRequest, getGroup, removeAthleteFromGroup, updateGroup } from '../../shared/api/groups';
import type { Group, Notice, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { ConfirmDeleteGroupModal, ConfirmRemoveAthleteModal } from './GroupDetailModals';

interface GroupEditForm {
  name: string;
  description: string;
}

export function GroupDetailPage({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [athletes, setAthletes] = useState<User[]>([]);
  const [form, setForm] = useState<GroupEditForm>({ name: '', description: '' });
  const [athleteId, setAthleteId] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pendingRemoveAthlete, setPendingRemoveAthlete] = useState<User | null>(null);
  const [isDeleteGroupModalOpen, setIsDeleteGroupModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isRemovingAthlete, setIsRemovingAthlete] = useState(false);
  const [isDeletingGroup, setIsDeletingGroup] = useState(false);

  const groupAthleteIds = useMemo(() => new Set((group?.athletes ?? []).map((athlete) => athlete.id)), [group]);
  const availableAthletes = useMemo(() => athletes.filter((athlete) => !groupAthleteIds.has(athlete.id)), [athletes, groupAthleteIds]);

  const reloadGroup = useCallback(async () => {
    if (!id) return;
    const groupData = await getGroup(token, id);
    setGroup(groupData);
  }, [id, token]);

  const load = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setNotice(null);

    try {
      const [groupData, athletesData] = await Promise.all([
        getGroup(token, id),
        getUsersByRole(token, 'athlete'),
      ]);
      setGroup(groupData);
      setForm({ name: groupData.name, description: groupData.description ?? '' });
      setAthletes(athletesData);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить группу' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setAthleteId(availableAthletes[0]?.id ?? '');
  }, [availableAthletes]);

  const saveGroup = async (event: FormEvent) => {
    event.preventDefault();
    if (!id) return;

    setNotice(null);

    if (!form.name.trim()) {
      setNotice({ type: 'error', text: 'Введите название группы.' });
      return;
    }

    setIsSaving(true);

    try {
      const data = await updateGroup(token, id, {
        name: form.name.trim(),
        description: form.description.trim() || null,
      });
      setGroup(data);
      setForm({ name: data.name, description: data.description ?? '' });
      setNotice({ type: 'success', text: 'Группа обновлена.' });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось сохранить группу' });
    } finally {
      setIsSaving(false);
    }
  };

  const addAthlete = async () => {
    if (!id || !athleteId) return;

    setIsAssigning(true);
    setNotice(null);

    try {
      await addAthleteToGroup(token, id, Number(athleteId));
      setNotice({ type: 'success', text: 'Спортсмен добавлен в группу.' });
      await reloadGroup();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось добавить спортсмена в группу' });
    } finally {
      setIsAssigning(false);
    }
  };

  const removeAthlete = async () => {
    if (!id || !pendingRemoveAthlete) return;

    setIsRemovingAthlete(true);
    setNotice(null);

    try {
      await removeAthleteFromGroup(token, id, pendingRemoveAthlete.id);
      setNotice({ type: 'success', text: `Спортсмен ${pendingRemoveAthlete.name} удален из группы.` });
      setPendingRemoveAthlete(null);
      await reloadGroup();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить спортсмена из группы' });
      setPendingRemoveAthlete(null);
    } finally {
      setIsRemovingAthlete(false);
    }
  };

  const deleteGroup = async () => {
    if (!id) return;

    setIsDeletingGroup(true);
    setNotice(null);

    try {
      await deleteGroupRequest(token, id);
      navigate('/groups', { replace: true });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить группу' });
      setIsDeleteGroupModalOpen(false);
    } finally {
      setIsDeletingGroup(false);
    }
  };

  return (
    <main className="page">
      <PageTitle title={group?.name ?? 'Группа'} subtitle="Редактирование группы и управление участниками." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <div className="panel-head">
        <button className="ghost-button compact" type="button" onClick={() => navigate('/groups')}>
          Назад к группам
        </button>
        {isLoading && <span className="pill">Загрузка...</span>}
      </div>

      <section className="content-grid group-detail-grid">
        <form className="panel training-form group-detail-card" onSubmit={saveGroup}>
          <h2>Данные группы</h2>
          <label>
            Название
            <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          </label>
          <label>
            Описание
            <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={5} />
          </label>
          <button className="primary-button" disabled={isSaving || !group}>
            {isSaving ? 'Сохраняем...' : 'Сохранить изменения'}
          </button>

          <div className="tool-section">
            <h3>Добавить спортсмена</h3>
            <label>
              Спортсмен
              <select value={athleteId} onChange={(event) => setAthleteId(event.target.value)} disabled={!availableAthletes.length}>
                {availableAthletes.map((athlete) => (
                  <option key={athlete.id} value={athlete.id}>
                    {athlete.name} - {athlete.email}
                  </option>
                ))}
                {!availableAthletes.length && <option value="">Нет доступных спортсменов</option>}
              </select>
            </label>
            <button className="primary-button" type="button" onClick={addAthlete} disabled={isAssigning || !athleteId}>
              {isAssigning ? 'Добавляем...' : 'Добавить в группу'}
            </button>
          </div>
        </form>

        <section className="panel athletes-list-panel group-detail-card group-members-panel">
          <div className="panel-head athletes-list-head">
            <div>
              <h2>Участники группы</h2>
              <small>{group?.athletes?.length ?? 0} спортсменов</small>
            </div>
          </div>

          <div className="stack-list athletes-scroll-list group-members-scroll">
            {(group?.athletes ?? []).map((athlete) => (
              <div className="list-row athlete-list-row" key={athlete.id}>
                <div>
                  <strong>{athlete.name}</strong>
                  <small>{athlete.email}</small>
                </div>
                <div className="group-actions">
                  <button className="ghost-button compact-button" type="button" onClick={() => navigate(`/athletes/${athlete.id}`)}>
                    Открыть
                  </button>
                  <button className="danger-button compact-button" type="button" onClick={() => setPendingRemoveAthlete(athlete)}>
                    Удалить из группы
                  </button>
                </div>
              </div>
            ))}
            {!group?.athletes?.length && <EmptyState text="В группе пока нет спортсменов." />}
          </div>
        </section>
      </section>

      <section className="panel danger-zone">
        <div>
          <h2>Удаление группы</h2>
          <p>Группа будет удалена из списка тренера. Участники останутся зарегистрированными спортсменами.</p>
        </div>
        <button className="danger-button" type="button" onClick={() => setIsDeleteGroupModalOpen(true)} disabled={!group}>
          Удалить группу
        </button>
      </section>

      {pendingRemoveAthlete && (
        <ConfirmRemoveAthleteModal
          athleteName={pendingRemoveAthlete.name}
          groupName={group?.name ?? 'группы'}
          isSaving={isRemovingAthlete}
          onCancel={() => setPendingRemoveAthlete(null)}
          onConfirm={() => void removeAthlete()}
        />
      )}

      {isDeleteGroupModalOpen && (
        <ConfirmDeleteGroupModal
          groupName={group?.name ?? 'группу'}
          isDeleting={isDeletingGroup}
          onCancel={() => setIsDeleteGroupModalOpen(false)}
          onConfirm={() => void deleteGroup()}
        />
      )}
    </main>
  );
}
