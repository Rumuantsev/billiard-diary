import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getUser, updateUser, deleteUser } from '../../shared/api/users';
import { addAthleteToGroup, getGroupsWithDetails, removeAthleteFromGroup } from '../../shared/api/groups';
import type { Group, Notice, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { ConfirmDeleteAthleteModal, ConfirmRemoveFromGroupModal } from './AthleteDetailModals';

interface AthleteEditForm {
  name: string;
  email: string;
  password: string;
}

export function AthleteDetailPage({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [athlete, setAthlete] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [form, setForm] = useState<AthleteEditForm>({ name: '', email: '', password: '' });
  const [groupId, setGroupId] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [pendingRemoveGroup, setPendingRemoveGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRemovingFromGroup, setIsRemovingFromGroup] = useState(false);

  const athleteGroups = useMemo(() => {
    if (!id) return [];
    return groups.filter((group) => group.athletes?.some((item) => item.id === id));
  }, [groups, id]);

  const availableGroups = useMemo(() => {
    const athleteGroupIds = new Set(athleteGroups.map((group) => group.id));
    return groups.filter((group) => !athleteGroupIds.has(group.id));
  }, [athleteGroups, groups]);

  const reloadGroups = useCallback(async () => {
    const groupsData = await loadGroupsWithAthletes(token);
    setGroups(groupsData);
  }, [token]);

  const load = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setNotice(null);

    try {
      const [userData, groupsData] = await Promise.all([
        getUser(token, id),
        loadGroupsWithAthletes(token),
      ]);

      setAthlete(userData);
      setForm({ name: userData.name, email: userData.email, password: '' });
      setGroups(groupsData);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить спортсмена' });
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setGroupId(availableGroups[0]?.id ?? '');
  }, [availableGroups]);

  const saveAthlete = async (event: FormEvent) => {
    event.preventDefault();
    if (!id) return;

    setNotice(null);

    if (!form.name.trim() || !form.email.trim()) {
      setNotice({ type: 'error', text: 'Заполните ФИО и почту.' });
      return;
    }

    setIsSaving(true);

    const payload: Partial<AthleteEditForm> = {
      name: form.name.trim(),
      email: form.email.trim(),
    };

    if (form.password.trim()) {
      payload.password = form.password;
    }

    try {
      const data = await updateUser(token, id, payload);
      setAthlete(data);
      setForm({ name: data.name, email: data.email, password: '' });
      setNotice({ type: 'success', text: 'Данные спортсмена обновлены.' });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось сохранить данные спортсмена' });
    } finally {
      setIsSaving(false);
    }
  };

  const assignGroup = async () => {
    if (!id || !groupId) return;

    setIsAssigning(true);
    setNotice(null);

    try {
      await addAthleteToGroup(token, groupId, Number(id));
      setNotice({ type: 'success', text: 'Спортсмен добавлен в группу.' });
      await reloadGroups();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось добавить спортсмена в группу' });
    } finally {
      setIsAssigning(false);
    }
  };

  const removeFromGroup = async () => {
    if (!id || !pendingRemoveGroup) return;

    setIsRemovingFromGroup(true);
    setNotice(null);

    try {
      await removeAthleteFromGroup(token, pendingRemoveGroup.id, id);
      setNotice({ type: 'success', text: `Спортсмен удален из группы "${pendingRemoveGroup.name}".` });
      setPendingRemoveGroup(null);
      await reloadGroups();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить спортсмена из группы' });
      setPendingRemoveGroup(null);
    } finally {
      setIsRemovingFromGroup(false);
    }
  };

  const deleteAthlete = async () => {
    if (!id) return;

    setIsDeleting(true);
    setNotice(null);

    try {
      await deleteUser(token, id);
      navigate('/athletes', { replace: true });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить спортсмена' });
      setIsDeleteModalOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="page">
      <PageTitle title={athlete?.name ?? 'Спортсмен'} subtitle="Редактирование данных и групп спортсмена." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <div className="panel-head">
        <button className="ghost-button compact" type="button" onClick={() => navigate('/athletes')}>
          Назад к спортсменам
        </button>
        {isLoading && <span className="pill">Загрузка...</span>}
      </div>

      <section className="content-grid">
        <form className="panel training-form" onSubmit={saveAthlete}>
          <h2>Данные спортсмена</h2>
          <label>
            ФИО
            <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          </label>
          <label>
            Почта
            <input value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} type="email" />
          </label>
          <label>
            Новый пароль
            <input
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              type="password"
              placeholder="Оставьте пустым, если пароль менять не нужно"
            />
          </label>
          <button className="primary-button" disabled={isSaving || !athlete}>
            {isSaving ? 'Сохраняем...' : 'Сохранить изменения'}
          </button>
        </form>

        <section className="panel training-form">
          <h2>Группы</h2>

          <div className="stack-list">
            {athleteGroups.map((group) => (
              <div className="list-row group-row" key={group.id}>
                <div>
                  <strong>{group.name}</strong>
                  {group.description && <small>{group.description}</small>}
                </div>
                <button className="danger-button compact-button" type="button" onClick={() => setPendingRemoveGroup(group)}>
                  Удалить из группы
                </button>
              </div>
            ))}
            {!athleteGroups.length && <EmptyState text="Спортсмен пока не состоит в группах." />}
          </div>

          <label>
            Добавить в группу
            <select value={groupId} onChange={(event) => setGroupId(event.target.value)} disabled={!availableGroups.length}>
              {availableGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
              {!availableGroups.length && <option value="">Нет доступных групп</option>}
            </select>
          </label>
          <button className="primary-button" type="button" onClick={assignGroup} disabled={isAssigning || !groupId}>
            {isAssigning ? 'Добавляем...' : 'Добавить в группу'}
          </button>
        </section>
      </section>

      <section className="panel danger-zone">
        <div>
          <h2>Удаление спортсмена</h2>
          <p>После удаления спортсмен не сможет войти в аккаунт, а его связь с группами будет удалена.</p>
        </div>
        <button className="danger-button" type="button" onClick={() => setIsDeleteModalOpen(true)} disabled={!athlete}>
          Удалить спортсмена
        </button>
      </section>

      {pendingRemoveGroup && (
        <ConfirmRemoveFromGroupModal
          athleteName={athlete?.name ?? 'спортсмен'}
          groupName={pendingRemoveGroup.name}
          isSaving={isRemovingFromGroup}
          onCancel={() => setPendingRemoveGroup(null)}
          onConfirm={() => void removeFromGroup()}
        />
      )}

      {isDeleteModalOpen && (
        <ConfirmDeleteAthleteModal
          athleteName={athlete?.name ?? 'спортсмена'}
          isDeleting={isDeleting}
          onCancel={() => setIsDeleteModalOpen(false)}
          onConfirm={() => void deleteAthlete()}
        />
      )}
    </main>
  );
}

async function loadGroupsWithAthletes(token: string) {
  return getGroupsWithDetails(token);
}
