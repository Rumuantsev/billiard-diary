export interface DraftTrainingItem {
  exerciseId: string;
  targetAttempts: string;
}

export type AthleteItems = Record<string, DraftTrainingItem[]>;
