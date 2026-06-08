import { statusLabels } from '../../shared/constants/training';
import type { TrainingStatus } from '../../shared/types/domain';

export function ConfirmStatusModal({
  status,
  isSaving,
  onCancel,
  onConfirm,
}: {
  status: TrainingStatus;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-status-title">
        <h2 id="confirm-status-title">Подтвердите изменение статуса</h2>
        <p>
          Статус будет изменен на «{statusLabels[status]}». После этого вернуть тренировку в работу уже нельзя.
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isSaving}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isSaving}>
            {isSaving ? 'Сохраняем...' : 'Подтвердить'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmAttendanceModal({
  athleteName,
  isSaving,
  onCancel,
  onConfirm,
}: {
  athleteName: string;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-attendance-title">
        <h2 id="confirm-attendance-title">Спортсмен не пришел?</h2>
        <p>
          Для «{athleteName}» активные упражнения будут скрыты из этой тренировки и не попадут в результативность.
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isSaving}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isSaving}>
            {isSaving ? 'Сохраняем...' : 'Не пришел'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDeleteTrainingModal({
  isSaving,
  onCancel,
  onConfirm,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-training-title">
        <h2 id="confirm-delete-training-title">Удалить тренировку?</h2>
        <p>Тренировка и связанные с ней назначения будут удалены.</p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isSaving}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isSaving}>
            {isSaving ? 'Удаляем...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}
