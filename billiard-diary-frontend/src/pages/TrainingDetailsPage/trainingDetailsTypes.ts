import type { AthleteTraining, GroupTraining, TrainingItem } from '../../shared/types/domain';

export type TrainingDetails =
  | { type: 'group'; training: GroupTraining }
  | { type: 'athlete'; training: AthleteTraining };

export interface DraftTrainingItem {
  id?: string;
  originalStatus?: TrainingItem['status'];
  originalExerciseId?: string;
  originalTargetAttempts?: number;
  originalOrderIndex?: number;
  exerciseId: string;
  targetAttempts: string;
}
