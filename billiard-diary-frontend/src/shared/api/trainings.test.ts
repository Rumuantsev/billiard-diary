import { describe, expect, it } from 'vitest';
import { normalizeAthleteTrainings, readAthleteTraining } from './trainings';
import type { AthleteTraining, TrainingEnvelope } from '../types/domain';

const athleteTraining: AthleteTraining = {
  id: '10',
  athleteId: '5',
  startsAt: '2026-06-08T10:00:00.000Z',
  endsAt: '2026-06-08T11:00:00.000Z',
  status: 'scheduled',
  items: [],
};

describe('trainings api helpers', () => {
  it('reads athlete training from supported response wrappers', () => {
    expect(readAthleteTraining({ athleteTraining })).toEqual(athleteTraining);
    expect(readAthleteTraining({ training: athleteTraining })).toEqual(athleteTraining);
    expect(readAthleteTraining({ data: athleteTraining })).toEqual(athleteTraining);
  });

  it('normalizes mixed training envelopes to a flat athlete list', () => {
    const envelope: TrainingEnvelope = { type: 'athlete', athleteTraining };

    expect(normalizeAthleteTrainings({ trainings: [envelope] })).toEqual([athleteTraining]);
    expect(normalizeAthleteTrainings({ athleteTrainings: [athleteTraining] })).toEqual([athleteTraining]);
  });
});
