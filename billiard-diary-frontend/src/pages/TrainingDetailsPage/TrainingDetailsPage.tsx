import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deleteAthleteTraining, deleteGroupTraining, getAthleteTraining, getGroupTraining, updateAthleteTrainingAttendance, updateAthleteTrainingStatus, updateGroupTrainingStatus } from '../../shared/api/trainings';
import { getExercises } from '../../shared/api/exercises';
import type { AthleteTraining, AttendanceStatus, Exercise, Notice, TrainingStatus, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { PageTitle } from '../../shared/ui/PageTitle';
import { TrainingDetailsView } from './TrainingDetailsContent';
import { ConfirmAttendanceModal, ConfirmDeleteTrainingModal, ConfirmStatusModal } from './TrainingDetailsModals';
import type { TrainingDetails } from './trainingDetailsTypes';
import { finalStatuses } from './trainingDetailsUtils';

export function TrainingDetailsPage({ token, user }: { token: string; user: User }) {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState<TrainingDetails | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pendingStatus, setPendingStatus] = useState<TrainingStatus | null>(null);
  const [pendingAbsent, setPendingAbsent] = useState<AthleteTraining | null>(null);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [savingAttendanceId, setSavingAttendanceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStatusSaving, setIsStatusSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadExercises = useCallback(async () => {
    try {
      const data = await getExercises(token, 100);
      setExercises(data);
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось загрузить упражнения.' });
    }
  }, [token]);

  const loadDetails = useCallback(async () => {
    if ((type !== 'group' && type !== 'athlete') || !id) return;

    setIsLoading(true);
    setNotice(null);

    try {
      if (type === 'group') {
        const data = await getGroupTraining(token, id);
        setDetails({ type: 'group', training: data.groupTraining });
      } else {
        const data = await getAthleteTraining(token, id);
        setDetails({ type: 'athlete', training: data.athleteTraining });
      }
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось открыть тренировку.' });
    } finally {
      setIsLoading(false);
    }
  }, [token, type, id]);

  useEffect(() => {
    void loadDetails();
    void loadExercises();
  }, [loadDetails, loadExercises]);

  const saveTrainingStatus = async (status: TrainingStatus) => {
    if (!details || status === details.training.status) return;

    setIsStatusSaving(true);
    setNotice(null);

    try {
      if (details.type === 'group') {
        const data = await updateGroupTrainingStatus(token, details.training.id, status);
        setDetails({ type: 'group', training: data.groupTraining });
      } else {
        const data = await updateAthleteTrainingStatus(token, details.training.id, status);
        setDetails({ type: 'athlete', training: data.athleteTraining });
      }

      setPendingStatus(null);
      setNotice({ type: 'success', text: 'Статус тренировки обновлен.' });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось обновить статус тренировки.' });
    } finally {
      setIsStatusSaving(false);
    }
  };

  const deleteTraining = async () => {
    if (!details) return;

    setIsDeleting(true);
    setNotice(null);

    try {
      if (details.type === 'group') {
        await deleteGroupTraining(token, details.training.id);
      } else {
        await deleteAthleteTraining(token, details.training.id);
      }
      navigate('/', { replace: true });
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось удалить тренировку.' });
    } finally {
      setIsDeleting(false);
      setPendingDelete(false);
    }
  };

  const saveAttendance = async (training: AthleteTraining, attendanceStatus: AttendanceStatus) => {
    setSavingAttendanceId(training.id);
    setNotice(null);

    try {
      await updateAthleteTrainingAttendance(token, training.id, attendanceStatus);
      setPendingAbsent(null);
      setNotice({ type: 'success', text: 'Посещаемость обновлена.' });
      await loadDetails();
    } catch (caught) {
      setNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось обновить посещаемость.' });
    } finally {
      setSavingAttendanceId(null);
    }
  };

  const handleAttendanceChange = (training: AthleteTraining, attendanceStatus: AttendanceStatus) => {
    if ((training.attendanceStatus ?? 'unknown') === attendanceStatus) return;

    if (attendanceStatus === 'absent') {
      setPendingAbsent(training);
      return;
    }

    void saveAttendance(training, attendanceStatus);
  };

  const handleStatusChange = (status: TrainingStatus) => {
    if (!details || status === details.training.status) return;

    if (finalStatuses.includes(status)) {
      setPendingStatus(status);
      return;
    }

    void saveTrainingStatus(status);
  };

  return (
    <main className="page">
      <PageTitle title="Информация о тренировке" subtitle="Посещаемость, назначенные упражнения, план, факт и статусы." />
      {notice && <NoticeBanner notice={notice} onClose={() => setNotice(null)} />}

      <div className="training-details-topbar">
        <button className="ghost-button compact" type="button" onClick={() => navigate('/')}>
          Назад в календарь
        </button>
        <div className="training-details-topbar-actions">
          {isLoading && <span className="pill">Загрузка...</span>}
          {details && (
            <button className="danger-button compact-button" type="button" onClick={() => setPendingDelete(true)} disabled={isDeleting}>
              Удалить тренировку
            </button>
          )}
        </div>
      </div>

      <section className="panel training-details-panel">
        {details ? (
          <TrainingDetailsView
            details={details}
            exercises={exercises}
            token={token}
            user={user}
            isStatusSaving={isStatusSaving}
            savingAttendanceId={savingAttendanceId}
            onStatusChange={handleStatusChange}
            onAttendanceChange={handleAttendanceChange}
            onAssignmentsSaved={loadDetails}
            onNotice={setNotice}
          />
        ) : (
          <EmptyState text="Загрузка информации о тренировке..." />
        )}
      </section>

      {pendingStatus && (
        <ConfirmStatusModal
          status={pendingStatus}
          isSaving={isStatusSaving}
          onCancel={() => setPendingStatus(null)}
          onConfirm={() => void saveTrainingStatus(pendingStatus)}
        />
      )}

      {pendingAbsent && (
        <ConfirmAttendanceModal
          athleteName={pendingAbsent.athlete?.name || `Спортсмен #${pendingAbsent.athleteId}`}
          isSaving={savingAttendanceId === pendingAbsent.id}
          onCancel={() => setPendingAbsent(null)}
          onConfirm={() => void saveAttendance(pendingAbsent, 'absent')}
        />
      )}

      {pendingDelete && details && (
        <ConfirmDeleteTrainingModal
          isSaving={isDeleting}
          onCancel={() => setPendingDelete(false)}
          onConfirm={() => void deleteTraining()}
        />
      )}
    </main>
  );
}
