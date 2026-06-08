import type { Exercise, User } from '../../shared/types/domain';
import { EmptyState } from '../../shared/ui/EmptyState';
import type { AthleteItems, DraftTrainingItem } from './createTrainingTypes';

export function GroupAssignments({
  athletes,
  exercises,
  athleteItems,
  isLoading,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: {
  athletes: User[];
  exercises: Exercise[];
  athleteItems: AthleteItems;
  isLoading: boolean;
  onAddItem: (athleteId: string) => void;
  onUpdateItem: (athleteId: string, index: number, patch: Partial<DraftTrainingItem>) => void;
  onRemoveItem: (athleteId: string, index: number) => void;
}) {
  return (
    <div className="group-assignments">
      <div className="panel-head">
        <h3>Назначения по спортсменам</h3>
        {isLoading && <span className="pill">Загрузка состава...</span>}
      </div>

      {!athletes.length && !isLoading && <EmptyState text="В выбранной группе пока нет спортсменов." />}

      {athletes.map((athlete) => (
        <article className="athlete-assignment-card" key={athlete.id}>
          <div className="panel-head">
            <div>
              <h3>{athlete.name}</h3>
              <small>{athlete.email}</small>
            </div>
            <button className="ghost-button compact" type="button" onClick={() => onAddItem(athlete.id)} disabled={!exercises.length}>
              Добавить
            </button>
          </div>

          <TrainingItemsEditor
            exercises={exercises}
            items={athleteItems[athlete.id] ?? []}
            onUpdate={(index, patch) => onUpdateItem(athlete.id, index, patch)}
            onRemove={(index) => onRemoveItem(athlete.id, index)}
            emptyText="Упражнения этому спортсмену не назначены."
          />
        </article>
      ))}
    </div>
  );
}

function TrainingItemsEditor({
  exercises,
  items,
  onUpdate,
  onRemove,
  emptyText,
}: {
  exercises: Exercise[];
  items: DraftTrainingItem[];
  onUpdate: (index: number, patch: Partial<DraftTrainingItem>) => void;
  onRemove: (index: number) => void;
  emptyText: string;
}) {
  return (
    <div className="item-list">
      {items.length > 0 && (
        <div className="training-item-editor training-item-editor-head" aria-hidden="true">
          <span>№</span>
          <strong>Упражнение</strong>
          <strong>Повторения</strong>
          <strong />
        </div>
      )}
      {items.map((item, index) => (
        <div className="training-item-editor" key={`${item.exerciseId}-${index}`}>
          <span>{index + 1}</span>
          <select value={item.exerciseId} onChange={(event) => onUpdate(index, { exerciseId: event.target.value })}>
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
          />
          <button className="icon-button danger" type="button" onClick={() => onRemove(index)} aria-label="Удалить упражнение">
            ×
          </button>
        </div>
      ))}
      {!items.length && <EmptyState text={emptyText} />}
    </div>
  );
}
