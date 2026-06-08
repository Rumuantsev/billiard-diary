import type { PointerEvent, RefObject } from 'react';
import type { Ball, Line, LineType } from '../../shared/types/domain';
import { ballHasGuides, buildGuideBalls, getBallBaseType, getDrawableLine, getLineBaseType, isArrowType, tableSize } from './exerciseGeometry';

interface ExerciseTableProps {
  balls: Ball[];
  lines: Line[];
  draftLine: Line | null;
  lineMode: LineType | null;
  selected: { kind: 'ball' | 'line'; id: string } | null;
  tableRef: RefObject<HTMLDivElement | null>;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onSelectLine: (id: string) => void;
  onBallPointerDown: (event: PointerEvent<HTMLButtonElement>, ballId: string) => void;
}

export function ExerciseTable({
  balls,
  lines,
  draftLine,
  lineMode,
  selected,
  tableRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onSelectLine,
  onBallPointerDown,
}: ExerciseTableProps) {
  return (
          <div className="panel table-panel exercise-table-panel">
            <div className="panel-head exercise-table-head">
              <div>
                <h2>Схема упражнения</h2>
                <small className="muted-text">{lineMode ? 'Режим рисования линии включен' : 'Редактор стола'}</small>
              </div>
              <div className="inline-pill-list">
                <span className="pill">{balls.length} шар.</span>
                <span className="pill">{lines.length} лин.</span>
              </div>
            </div>
    
            <div className="table-stage">
              <div
                ref={tableRef}
                className={`billiard-table ${lineMode ? 'drawing' : ''}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerLeave={onPointerUp}
              >
                <svg viewBox={`0 0 ${tableSize.width} ${tableSize.height}`} className="table-lines">
                  <defs>
                    <marker id="arrow-solid" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
                      <path d="M 1.2 1.1 L 7 4 L 1.2 6.9 z" className="arrow-head solid" />
                    </marker>
                    <marker id="arrow-dashed" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
                      <path d="M 1.2 1.1 L 7 4 L 1.2 6.9 z" className="arrow-head dashed" />
                    </marker>
                  </defs>
                  {[...lines, ...(draftLine ? [draftLine] : [])].map((line) => {
                    const drawableLine = getDrawableLine(line);
    
                    return (
                    <line
                      key={line.id}
                      x1={drawableLine.from.x}
                      y1={drawableLine.from.y}
                      x2={drawableLine.to.x}
                      y2={drawableLine.to.y}
                      className={`${getLineBaseType(line.type)} ${selected?.kind === 'line' && selected.id === line.id ? 'selected' : ''}`}
                      markerEnd={isArrowType(line.type) ? `url(#arrow-${getLineBaseType(line.type)})` : undefined}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        onSelectLine(line.id);
                      }}
                    />
                    );
                  })}
                </svg>
    
                {balls
                  .filter((ball) => ballHasGuides(ball.type))
                  .flatMap(buildGuideBalls)
                  .map((guide) => (
                    <span
                      key={guide.id}
                      className={`ghost-ball ${guide.type}`}
                      style={{
                        left: `${(guide.x / tableSize.width) * 100}%`,
                        top: `${(guide.y / tableSize.height) * 100}%`,
                      }}
                      aria-hidden="true"
                    />
                  ))}
    
                {balls.map((ball) => (
                  <button
                    key={ball.id}
                    className={`ball ${getBallBaseType(ball.type)} ${selected?.kind === 'ball' && selected.id === ball.id ? 'selected' : ''}`}
                    style={{
                      left: `${(ball.x / tableSize.width) * 100}%`,
                      top: `${(ball.y / tableSize.height) * 100}%`,
                    }}
                    type="button"
                    aria-label="Шар"
                    onPointerDown={(event) => onBallPointerDown(event, ball.id)}
                  />
                ))}
              </div>
            </div>
          </div>
  );
}
