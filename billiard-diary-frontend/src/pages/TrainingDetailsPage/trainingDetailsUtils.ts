import type { AttendanceStatus, Exercise, TrainingItem, TrainingStatus } from '../../shared/types/domain';
import type { DraftTrainingItem } from './trainingDetailsTypes';

export const trainingStatusTransitions: Record<TrainingStatus, TrainingStatus[]> = {
  scheduled: ['in_progress', 'cancelled', 'missed'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
  missed: [],
};

export const finalStatuses: TrainingStatus[] = ['completed', 'cancelled', 'missed'];
export const editableAssignmentStatuses: TrainingStatus[] = ['scheduled', 'in_progress'];

export const attendanceLabels: Record<AttendanceStatus, string> = {
  unknown: 'Не отмечено',
  present: 'Был',
  absent: 'Не пришел',
};

export function toDraftItems(items: TrainingItem[]): DraftTrainingItem[] {
  return items.map((item) => ({
    id: item.id,
    originalStatus: item.status,
    originalExerciseId: item.exerciseId,
    originalTargetAttempts: item.targetAttempts,
    originalOrderIndex: item.orderIndex,
    exerciseId: item.exerciseId,
    targetAttempts: String(item.targetAttempts),
  }));
}

export function isDraftItemChanged(item: DraftTrainingItem, index: number) {
  return item.exerciseId !== item.originalExerciseId || Number(item.targetAttempts) !== item.originalTargetAttempts || index !== item.originalOrderIndex;
}

export function mergeExercises(exercises: Exercise[], items: TrainingItem[]) {
  const map = new Map<string, Exercise>();
  exercises.forEach((exercise) => map.set(exercise.id, exercise));
  items.forEach((item) => {
    if (item.exercise) map.set(item.exercise.id, item.exercise);
  });
  return Array.from(map.values());
}

export function formatTimeRange(startsAt: string, endsAt: string) {
  const start = startsAt?.slice(11, 16) || '--:--';
  const end = endsAt?.slice(11, 16) || '--:--';
  return `${start} - ${end}`;
}

export function itemStatusLabel(status?: TrainingItem['status']) {
  if (status === 'completed') return 'Выполнено';
  if (status === 'in_progress') return 'В процессе';
  return 'Не начато';
}
