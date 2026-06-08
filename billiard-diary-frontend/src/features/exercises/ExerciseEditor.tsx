import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { createExercise, updateExercise } from '../../shared/api/exercises';
import { powerValues } from '../../shared/constants/training';
import type { Ball, Exercise, ExercisePosition, Line, LineType, Point, PowerValue, StrokeType } from '../../shared/types/domain';
import { ExerciseTable } from './ExerciseTable';
import { SpinPicker } from './SpinPicker';
import { ballRadius, buildBallType, createClientId, getDistance, isSamePoint, lineSnapDistance, playArea, tableSize, type EditorHistoryItem } from './exerciseGeometry';

interface ExerciseEditorProps {
  token: string;
  onSaved: (exercise: Exercise) => void;
  initialExercise?: Exercise;
  onCancel?: () => void;
}
export function ExerciseEditor({ token, onSaved, initialExercise, onCancel }: ExerciseEditorProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [balls, setBalls] = useState<Ball[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [ballPlacementMode, setBallPlacementMode] = useState<StrokeType | null>(null);
  const [lineMode, setLineMode] = useState<LineType | null>(null);
  const [draftLine, setDraftLine] = useState<Line | null>(null);
  const [draggedBall, setDraggedBall] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ kind: 'ball' | 'line'; id: string } | null>(null);
  const [history, setHistory] = useState<EditorHistoryItem[]>([]);
  const [addBallsWithGuides, setAddBallsWithGuides] = useState(true);
  const [spin, setSpin] = useState<Point | undefined>();
  const [power, setPower] = useState<PowerValue | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [localError, setLocalError] = useState('');
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!initialExercise) return;

    setTitle(initialExercise.title);
    setDescription(initialExercise.description ?? '');
    setBalls(
      (initialExercise.position?.balls ?? []).map((ball, index) => ({
        id: `${initialExercise.id}-ball-${index}`,
        x: ball.x * tableSize.width,
        y: ball.y * tableSize.height,
        type: ball.type,
      })),
    );
    setLines(
      (initialExercise.position?.lines ?? []).map((line, index) => ({
        id: `${initialExercise.id}-line-${index}`,
        from: { x: line.from.x * tableSize.width, y: line.from.y * tableSize.height },
        to: { x: line.to.x * tableSize.width, y: line.to.y * tableSize.height },
        type: line.type,
      })),
    );
    setSpin(initialExercise.position?.spin);
    setPower(initialExercise.position?.power);
    setHistory([]);
  }, [initialExercise]);

  // Convert screen pixels to the virtual table coordinate system used for saved exercises.
  const pointerToTable = (event: PointerEvent): Point | null => {
    if (!tableRef.current) return null;
    const rect = tableRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * tableSize.width;
    const y = ((event.clientY - rect.top) / rect.height) * tableSize.height;

    return {
      x: Math.min(Math.max(x, playArea.left + ballRadius), playArea.right - ballRadius),
      y: Math.min(Math.max(y, playArea.top + ballRadius), playArea.bottom - ballRadius),
    };
  };

  // Lines can start/end near a ball and still attach exactly to its center for stable editing.
  const snapPointToBall = (point: Point) => {
    const nearest = balls
      .map((ball) => ({ ball, distance: getDistance(point, ball) }))
      .sort((first, second) => first.distance - second.distance)[0];

    return nearest && nearest.distance <= lineSnapDistance ? { x: nearest.ball.x, y: nearest.ball.y } : point;
  };

  const addBallAt = (type: StrokeType, point: Point) => {
    const id = createClientId();

    setBalls((current) => [
      ...current,
      {
        id,
        x: point.x,
        y: point.y,
        type: buildBallType(type, addBallsWithGuides),
      },
    ]);
    setHistory((current) => [...current, { kind: 'ball', id }]);
  };

  const startLine = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const point = pointerToTable(event);
    if (!point) return;

    if (ballPlacementMode) {
      addBallAt(ballPlacementMode, point);
      return;
    }

    if (!lineMode) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const snappedPoint = snapPointToBall(point);
    setDraftLine({ id: createClientId(), from: snappedPoint, to: snappedPoint, type: lineMode });
    setSelected(null);
  };

  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    const point = pointerToTable(event);
    if (!point) return;

    if (draggedBall) {
      setBalls((current) => {
        const previousBall = current.find((ball) => ball.id === draggedBall);
        if (!previousBall) return current;

        setLines((linesList) =>
          linesList.map((line) => ({
            ...line,
            from: isSamePoint(line.from, previousBall) ? point : line.from,
            to: isSamePoint(line.to, previousBall) ? point : line.to,
          })),
        );

        setDraftLine((line) =>
          line
            ? {
                ...line,
                from: isSamePoint(line.from, previousBall) ? point : line.from,
                to: isSamePoint(line.to, previousBall) ? point : line.to,
              }
            : line,
        );

        return current.map((ball) => (ball.id === draggedBall ? { ...ball, ...point } : ball));
      });
      return;
    }

    if (draftLine) {
      setDraftLine({ ...draftLine, to: snapPointToBall(point) });
    }
  };

  const stopPointer = () => {
    if (draftLine) {
      if (getDistance(draftLine.from, draftLine.to) > 10) {
        setLines((current) => [...current, draftLine]);
        setHistory((current) => [...current, { kind: 'line', id: draftLine.id }]);
      }
      setDraftLine(null);
    }
    setDraggedBall(null);
  };

  const startBallDrag = (event: PointerEvent<HTMLButtonElement>, ballId: string) => {
    if (lineMode) {
      const ball = balls.find((item) => item.id === ballId);
      if (!ball) return;

      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      setDraftLine({ id: createClientId(), from: { x: ball.x, y: ball.y }, to: { x: ball.x, y: ball.y }, type: lineMode });
      setSelected(null);
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggedBall(ballId);
    setSelected({ kind: 'ball', id: ballId });
  };

  // History stores only placed editor elements, so undo does not affect exercise metadata.
  const undoLastPlaced = () => {
    setHistory((current) => {
      const last = current[current.length - 1];
      if (!last) return current;

      if (last.kind === 'ball') {
        setBalls((ballsList) => ballsList.filter((ball) => ball.id !== last.id));
      } else {
        setLines((linesList) => linesList.filter((line) => line.id !== last.id));
      }

      if (selected?.id === last.id) {
        setSelected(null);
      }

      return current.slice(0, -1);
    });
  };

  const deleteSelected = () => {
    if (!selected) return;

    if (selected.kind === 'ball') {
      const ball = balls.find((item) => item.id === selected.id);
      setBalls((current) => current.filter((item) => item.id !== selected.id));
      if (ball) {
        setLines((current) => current.filter((line) => !isSamePoint(line.from, ball) && !isSamePoint(line.to, ball)));
      }
    } else {
      setLines((current) => current.filter((line) => line.id !== selected.id));
    }

    setHistory((current) => current.filter((item) => item.id !== selected.id));
    setSelected(null);
  };

  const resetEditor = () => {
    setTitle('');
    setDescription('');
    setBalls([]);
    setLines([]);
    setBallPlacementMode(null);
    setLineMode(null);
    setDraftLine(null);
    setDraggedBall(null);
    setSelected(null);
    setHistory([]);
    setSpin(undefined);
    setPower(undefined);
    setLocalError('');
  };

  const save = async () => {
    setLocalError('');
    if (title.trim().length < 3) {
      setLocalError('Название должно быть не короче 3 символов.');
      return;
    }

    setIsSaving(true);

    const position: ExercisePosition = {
      balls: balls.map((ball) => ({
        x: Number((ball.x / tableSize.width).toFixed(3)),
        y: Number((ball.y / tableSize.height).toFixed(3)),
        type: ball.type,
      })),
      lines: lines.map((line) => ({
        from: {
          x: Number((line.from.x / tableSize.width).toFixed(3)),
          y: Number((line.from.y / tableSize.height).toFixed(3)),
        },
        to: {
          x: Number((line.to.x / tableSize.width).toFixed(3)),
          y: Number((line.to.y / tableSize.height).toFixed(3)),
        },
        type: line.type,
      })),
      ...(spin ? { spin } : {}),
      ...(power ? { power } : {}),
    };

    try {
      const savedExercise = initialExercise
        ? await updateExercise(token, initialExercise.id, {
            title: title.trim(),
            description: description.trim() || null,
            folderId: initialExercise.folderId,
            position,
          })
        : await createExercise(token, {
            title: title.trim(),
            description: description.trim() || null,
            folderId: null,
            position,
          });
      onSaved(savedExercise);
      if (!initialExercise) {
        resetEditor();
      }
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : 'Не удалось сохранить упражнение');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="exercise-workspace">
      <ExerciseTable
        balls={balls}
        lines={lines}
        draftLine={draftLine}
        lineMode={lineMode}
        selected={selected}
        tableRef={tableRef}
        onPointerDown={startLine}
        onPointerMove={movePointer}
        onPointerUp={stopPointer}
        onSelectLine={(lineId) => setSelected({ kind: 'line', id: lineId })}
        onBallPointerDown={startBallDrag}
      />
      <div className="panel editor-tools exercise-tools-panel">
        <div className="panel-head">
          <div>
            <h2>Параметры упражнения</h2>
            <small className="muted-text">{balls.length} шаров, {lines.length} линий</small>
          </div>
          <div className="exercise-editor-actions">
            <button className="icon-button" type="button" onClick={undoLastPlaced} disabled={history.length === 0} aria-label="Удалить последний элемент" title="Удалить последний элемент">
              ←
            </button>
            <button className="ghost-button" onClick={deleteSelected} disabled={!selected} type="button">
              Удалить выбранное
            </button>
            <button className="ghost-button" onClick={resetEditor} type="button">
              Очистить
            </button>
            {onCancel && (
              <button className="ghost-button" onClick={onCancel} type="button">
                Отменить
              </button>
            )}
            <button className="primary-button" onClick={() => void save()} disabled={isSaving} type="button">
              {isSaving ? 'Сохраняем...' : 'Сохранить'}
            </button>
          </div>
        </div>

        {localError && <div className="alert error">{localError}</div>}

        <div className="exercise-tools-grid">
          <div className="tool-section exercise-tool-section exercise-main-fields">
          <h3>Параметры</h3>
          <label>
            Название
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Длинный удар в угол" />
          </label>
          <label>
            Описание
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
          </label>
          </div>

          <div className="tool-section exercise-tool-section">
          <h3>Шары</h3>
          <div className="segmented">
            <button
              className={ballPlacementMode === 'solid' ? 'active' : ''}
              onClick={() => {
                setLineMode(null);
                setBallPlacementMode((current) => (current === 'solid' ? null : 'solid'));
              }}
              type="button"
            >
              <span className="ball-dot solid" /> Обычный
            </button>
            <button
              className={ballPlacementMode === 'dashed' ? 'active' : ''}
              onClick={() => {
                setLineMode(null);
                setBallPlacementMode((current) => (current === 'dashed' ? null : 'dashed'));
              }}
              type="button"
            >
              <span className="ball-dot dashed" /> Пунктирный
            </button>
          </div>
          <button className={`guide-toggle ${addBallsWithGuides ? 'active' : ''}`} type="button" onClick={() => setAddBallsWithGuides((value) => !value)}>
            {addBallsWithGuides ? 'Новый шар с ориентирами' : 'Новый шар без ориентиров'}
          </button>
          </div>

          <div className="tool-section exercise-tool-section lines-tool-section">
          <h3>Линии</h3>
          <div className="segmented">
            <button
              className={lineMode === 'solidLine' ? 'active' : ''}
              onClick={() => {
                setBallPlacementMode(null);
                setLineMode(lineMode === 'solidLine' ? null : 'solidLine');
              }}
              type="button"
            >
              Сплошная
            </button>
            <button
              className={lineMode === 'dashedLine' ? 'active' : ''}
              onClick={() => {
                setBallPlacementMode(null);
                setLineMode(lineMode === 'dashedLine' ? null : 'dashedLine');
              }}
              type="button"
            >
              Пунктирная
            </button>
          </div>
          </div>

          <div className="tool-section exercise-tool-section lines-tool-section">
          <h3>Стрелки</h3>
          <div className="segmented">
            <button
              className={lineMode === 'soldArrow' ? 'active' : ''}
              onClick={() => {
                setBallPlacementMode(null);
                setLineMode(lineMode === 'soldArrow' ? null : 'soldArrow');
              }}
              type="button"
            >
              Сплошная
            </button>
            <button
              className={lineMode === 'dashedArrow' ? 'active' : ''}
              onClick={() => {
                setBallPlacementMode(null);
                setLineMode(lineMode === 'dashedArrow' ? null : 'dashedArrow');
              }}
              type="button"
            >
              Пунктирная
            </button>
          </div>
          </div>

          <div className="tool-section exercise-tool-section">
          <h3>Сила удара {power ? power : ''}</h3>
          <div className="power-grid">
            {powerValues.map((value) => (
              <button key={value} className={power === value ? 'selected' : ''} onClick={() => setPower(power === value ? undefined : value)} type="button">
                {value}
              </button>
            ))}
          </div>
          </div>

          <div className="tool-section exercise-tool-section">
          <h3>Винт</h3>
          <SpinPicker spin={spin} onChange={setSpin} />
          </div>
        </div>

      </div>
    </section>
  );
}
