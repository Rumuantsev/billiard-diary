import type { PowerValue, TrainingStatus } from '../types/domain';

export const statusLabels: Record<TrainingStatus, string> = {
  scheduled: 'Запланирована',
  in_progress: 'Идет',
  completed: 'Завершена',
  cancelled: 'Отменена',
  missed: 'Пропущена',
};

export const powerValues: PowerValue[] = [1, 1.5, 2, 2.5, 3, 3.5, 4];
