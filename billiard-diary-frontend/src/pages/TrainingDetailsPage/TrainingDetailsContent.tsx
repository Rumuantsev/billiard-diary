import { useEffect, useMemo, useState } from 'react';
import { createAthleteTrainingItem, deleteAthleteTrainingItem, updateAthleteTrainingItem } from '../../shared/api/trainings';
import { statusLabels } from '../../shared/constants/training';
import type { AthleteTraining, AttendanceStatus, Exercise, Notice, TrainingItem, TrainingStatus, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import { TrainingComments } from '../../shared/ui/TrainingComments';
import type { DraftTrainingItem, TrainingDetails } from './trainingDetailsTypes';
import { attendanceLabels, editableAssignmentStatuses, finalStatuses, formatTimeRange, isDraftItemChanged, itemStatusLabel, mergeExercises, toDraftItems, trainingStatusTransitions } from './trainingDetailsUtils';

export function TrainingDetailsView({
  details,
  exercises,
  token,
  user,
  isStatusSaving,
  savingAttendanceId,
  onStatusChange,
  onAttendanceChange,
  onAssignmentsSaved,
  onNotice,
}: {
  details: TrainingDetails;
  exercises: Exercise[];
  token: string;
  user: User;
  isStatusSaving: boolean;
  savingAttendanceId: string | null;
  onStatusChange: (status: TrainingStatus) => void;
  onAttendanceChange: (training: AthleteTraining, status: AttendanceStatus) => void;
  onAssignmentsSaved: () => Promise<void>;
  onNotice: (notice: Notice | null) => void;
}) {
  if (details.type === 'athlete') {
    const training = details.training;
    return (
      <div className="details-stack">
        <TrainingDetailsHeader
          title={training.athlete?.name || `Спортсмен #${training.athleteId}`}
          type="Индивидуальная"
          startsAt={training.startsAt}
          endsAt={training.endsAt}
          status={training.status}
          isStatusSaving={isStatusSaving}
          onStatusChange={onStatusChange}
        />
        <AthleteItemsBlock
          training={training}
          effectiveStatus={training.status}
          exercises={exercises}
          savingAttendanceId={savingAttendanceId}
          token={token}
          user={user}
          onAttendanceChange={onAttendanceChange}
          onAssignmentsSaved={onAssignmentsSaved}
          onNotice={onNotice}
        />
      </div>
    );
  }

  const training = details.training;

  return (
    <div className="details-stack">
      <TrainingDetailsHeader
        title={`Группа #${training.groupId}`}
        type="Групповая"
        startsAt={training.startsAt}
        endsAt={training.endsAt}
        status={training.status}
        isStatusSaving={isStatusSaving}
        onStatusChange={onStatusChange}
      />

      {(training.athleteTrainings ?? []).map((athleteTraining) => (
        <AthleteItemsBlock
          key={athleteTraining.id}
          training={athleteTraining}
          effectiveStatus={training.status}
          exercises={exercises}
          savingAttendanceId={savingAttendanceId}
          token={token}
          user={user}
          onAttendanceChange={onAttendanceChange}
          onAssignmentsSaved={onAssignmentsSaved}
          onNotice={onNotice}
        />
      ))}

      {!training.athleteTrainings?.length && <EmptyState text="В тренировке пока нет назначений спортсменам." />}
    </div>
  );
}

function TrainingDetailsHeader({
  title,
  type,
  startsAt,
  endsAt,
  status,
  isStatusSaving,
  onStatusChange,
}: {
  title: string;
  type: string;
  startsAt: string;
  endsAt: string;
  status: TrainingStatus;
  isStatusSaving: boolean;
  onStatusChange: (status: TrainingStatus) => void;
}) {
  const availableStatuses = [status, ...trainingStatusTransitions[status]];

  return (
    <div className="training-details-header">
      <div>
        <strong>{title}</strong>
        <small>{type} тренировка</small>
        <small>{formatTimeRange(startsAt, endsAt)}</small>
      </div>
      <label className="status-control">
        <span>Статус</span>
        <div className="status-select-wrap">
          <select value={status} disabled={isStatusSaving || availableStatuses.length < 2} onChange={(event) => onStatusChange(event.target.value as TrainingStatus)}>
            {availableStatuses.map((option) => (
              <option key={option} value={option}>
                {statusLabels[option] ?? option}
              </option>
            ))}
          </select>
        </div>
      </label>
    </div>
  );
}

function AthleteItemsBlock({
  training,
  effectiveStatus,
  exercises,
  savingAttendanceId,
  token,
  user,
  onAttendanceChange,
  onAssignmentsSaved,
  onNotice,
}: {
  training: AthleteTraining;
  effectiveStatus: TrainingStatus;
  exercises: Exercise[];
  savingAttendanceId: string | null;
  token: string;
  user: User;
  onAttendanceChange: (training: AthleteTraining, status: AttendanceStatus) => void;
  onAssignmentsSaved: () => Promise<void>;
  onNotice: (notice: Notice | null) => void;
}) {
  const attendanceStatus = training.attendanceStatus ?? 'unknown';
  const items = useMemo(() => (attendanceStatus === 'absent' ? [] : [...(training.items ?? [])].sort((first, second) => first.orderIndex - second.orderIndex)), [attendanceStatus, training.items]);
  const athleteName = training.athlete?.name || `Спортсмен #${training.athleteId}`;
  const isSavingAttendance = savingAttendanceId === training.id;
  const isFinalTraining = finalStatuses.includes(effectiveStatus);
  const canEditAssignments = editableAssignmentStatuses.includes(effectiveStatus) && attendanceStatus !== 'absent';
  const canComment = effectiveStatus === 'completed';
  const [isEditing, setIsEditing] = useState(false);
  const [draftItems, setDraftItems] = useState<DraftTrainingItem[]>(() => toDraftItems(items));
  const [removedItems, setRemovedItems] = useState<TrainingItem[]>([]);
  const [isSavingAssignments, setIsSavingAssignments] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setDraftItems(toDraftItems(items));
      setRemovedItems([]);
    }
  }, [isEditing, items]);

  const availableExercises = useMemo(() => mergeExercises(exercises, items), [exercises, items]);

  const addItem = () => {
    const firstExercise = availableExercises[0];
    if (!firstExercise) return;
    setDraftItems((current) => [...current, { exerciseId: firstExercise.id, targetAttempts: '10' }]);
  };

  const updateItem = (index: number, patch: Partial<DraftTrainingItem>) => {
    setDraftItems((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };

  const removeItem = (index: number) => {
    const item = draftItems[index];
    if (!item) return;

    if (item.id && item.originalStatus !== 'not_started') return;

    const original = items.find((trainingItem) => trainingItem.id && String(trainingItem.id) === String(item.id));
    if (original) {
      setRemovedItems((current) => [...current, original]);
    }
    setDraftItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const saveAssignments = async () => {
    const invalidItem = draftItems.find((item) => {
      const attempts = Number(item.targetAttempts);
      return !Number.isInteger(attempts) || attempts < 1;
    });

    if (invalidItem) {
      onNotice({ type: 'error', text: `Проверьте количество повторений у спортсмена ${athleteName}: должно быть не меньше 1.` });
      return;
    }

    setIsSavingAssignments(true);
    onNotice(null);

    try {
      await Promise.all(
        removedItems.map((item) => deleteAthleteTrainingItem(token, training.id, item.id ?? '')),
      );

      const changedExistingItems = draftItems.filter((item, index) => item.id && isDraftItemChanged(item, index));
      const newItems = draftItems.filter((item) => !item.id);

      await Promise.all(
        changedExistingItems.map((item) =>
          updateAthleteTrainingItem(token, training.id, item.id ?? '', {
            exerciseId: Number(item.exerciseId),
            orderIndex: draftItems.findIndex((draftItem) => draftItem === item),
            targetAttempts: Number(item.targetAttempts),
          }),
        ),
      );

      await Promise.all(
        newItems.map((item) =>
          createAthleteTrainingItem(token, training.id, {
            exerciseId: Number(item.exerciseId),
            orderIndex: draftItems.findIndex((draftItem) => draftItem === item),
            targetAttempts: Number(item.targetAttempts),
          }),
        ),
      );

      setIsEditing(false);
      setRemovedItems([]);
      onNotice({ type: 'success', text: 'Назначения обновлены.' });
      await onAssignmentsSaved();
    } catch (caught) {
      onNotice({ type: 'error', text: caught instanceof Error ? caught.message : 'Не удалось сохранить назначения.' });
    } finally {
      setIsSavingAssignments(false);
    }
  };

  const cancelEditing = () => {
    setDraftItems(toDraftItems(items));
    setRemovedItems([]);
    setIsEditing(false);
  };

  return (
    <article className={`athlete-details-card attendance-card attendance-${attendanceStatus}`}>
      <div className="athlete-details-head">
        <div>
          <h3>{athleteName}</h3>
          <span className={`attendance-pill attendance-${attendanceStatus}`}>{attendanceLabels[attendanceStatus]}</span>
        </div>
        <div className="attendance-actions">
          {canEditAssignments && !isEditing && (
            <button className="assignment-edit-button compact-button" type="button" onClick={() => setIsEditing(true)} disabled={!availableExercises.length}>
              Редактировать назначения
            </button>
          )}
          <button className={`attendance-action-button present ${attendanceStatus === 'present' ? 'active' : ''}`} type="button" onClick={() => onAttendanceChange(training, 'present')} disabled={isSavingAttendance || isFinalTraining}>
            Был
          </button>
          <button className={`attendance-action-button absent ${attendanceStatus === 'absent' ? 'active' : ''}`} type="button" onClick={() => onAttendanceChange(training, 'absent')} disabled={isSavingAttendance || isFinalTraining}>
            Не пришел
          </button>
        </div>
      </div>

      {attendanceStatus === 'absent' && <EmptyState text="Спортсмен отмечен отсутствующим. Упражнения скрыты и не участвуют в результативности." />}

      {attendanceStatus !== 'absent' && !isEditing && (
        <AssignmentsTable items={items} />
      )}

      {attendanceStatus !== 'absent' && isEditing && (
        <div className="details-assignment-editor">
          <div className="panel-head">
            <h3>Назначения</h3>
            <button className="ghost-button compact-button" type="button" onClick={addItem} disabled={!availableExercises.length || isSavingAssignments}>
              Добавить упражнение
            </button>
          </div>
          <TrainingItemsEditor
            exercises={availableExercises}
            items={draftItems}
            onUpdate={updateItem}
            onRemove={removeItem}
            isSaving={isSavingAssignments}
          />
          <div className="form-actions assignment-edit-actions">
            <button className="ghost-button" type="button" onClick={cancelEditing} disabled={isSavingAssignments}>
              Отмена
            </button>
            <button className="primary-button" type="button" onClick={() => void saveAssignments()} disabled={isSavingAssignments}>
              {isSavingAssignments ? 'Сохраняем...' : 'Сохранить назначения'}
            </button>
          </div>
        </div>
      )}

      {attendanceStatus !== 'absent' && !isEditing && !items.length && <EmptyState text="Упражнения этому спортсмену не назначены." />}
      {canComment && <TrainingComments athleteTrainingId={training.id} token={token} mode="coach" currentUserId={user.id} canCreate />}
    </article>
  );
}

function AssignmentsTable({ items }: { items: TrainingItem[] }) {
  if (!items.length) return null;

  return (
    <div className="details-table">
      <div className="details-table-head">
        <span>Упражнение</span>
        <span>План</span>
        <span>Факт</span>
        <span>Статус</span>
      </div>

      {items.map((item) => (
        <div className="details-table-row" key={item.id ?? `${item.exerciseId}-${item.orderIndex}`}>
          <span>{item.exercise?.title || `Упражнение #${item.exerciseId}`}</span>
          <span>{item.targetAttempts ?? 0} попыток</span>
          <span>{item.status === 'completed' ? `${item.resultSuccesses ?? 0} / ${item.resultAttempts ?? item.targetAttempts ?? 0}` : '-'}</span>
          <span className={`item-status-pill item-status-${item.status ?? 'not_started'}`}>{itemStatusLabel(item.status)}</span>
        </div>
      ))}
    </div>
  );
}

function TrainingItemsEditor({
  exercises,
  items,
  isSaving,
  onUpdate,
  onRemove,
}: {
  exercises: Exercise[];
  items: DraftTrainingItem[];
  isSaving: boolean;
  onUpdate: (index: number, patch: Partial<DraftTrainingItem>) => void;
  onRemove: (index: number) => void;
}) {
  if (!items.length) {
    return <EmptyState text="Упражнения этому спортсмену не назначены." />;
  }

  return (
    <div className="item-list details-assignment-list">
      <div className="training-item-editor training-item-editor-head" aria-hidden="true">
        <span>№</span>
        <strong>Упражнение</strong>
        <strong>Повторения</strong>
        <strong />
      </div>
      {items.map((item, index) => {
        const canRemove = !item.id || item.originalStatus === 'not_started';
        return (
          <div className="training-item-editor" key={`${item.id ?? 'new'}-${index}`}>
            <span>{index + 1}</span>
            <select value={item.exerciseId} onChange={(event) => onUpdate(index, { exerciseId: event.target.value })} disabled={isSaving}>
              {exercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.title}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={item.targetAttempts}
              onChange={(event) => onUpdate(index, { targetAttempts: event.target.value })}
              disabled={isSaving}
            />
            <button className="icon-button danger" type="button" onClick={() => onRemove(index)} aria-label="Удалить упражнение" disabled={!canRemove || isSaving}>
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
