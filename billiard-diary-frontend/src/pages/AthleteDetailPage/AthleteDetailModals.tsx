export function ConfirmRemoveFromGroupModal({
  athleteName,
  groupName,
  isSaving,
  onCancel,
  onConfirm,
}: {
  athleteName: string;
  groupName: string;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-remove-group-title">
        <h2 id="confirm-remove-group-title">Удалить из группы?</h2>
        <p>
          Спортсмен «{athleteName}» будет удален из группы «{groupName}».
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isSaving}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isSaving}>
            {isSaving ? 'Удаляем...' : 'Удалить из группы'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDeleteAthleteModal({
  athleteName,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  athleteName: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-athlete-title">
        <h2 id="confirm-delete-athlete-title">Удалить спортсмена?</h2>
        <p>
          Спортсмен «{athleteName}» будет удален. Это действие нельзя отменить.
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={isDeleting}>
            Отмена
          </button>
          <button className="danger-button" type="button" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Удаляем...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}
