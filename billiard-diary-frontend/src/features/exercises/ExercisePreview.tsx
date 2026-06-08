import type { BallType, Exercise, Line, LineType, Point, StrokeType } from '../../shared/types/domain';

const tableSize = { width: 3550, height: 1775 };
const ballRadius = 34;
const ballDiameter = ballRadius * 2;
const playArea = {
  left: 0,
  right: tableSize.width,
  top: 0,
  bottom: tableSize.height,
};

function getDistance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function getBallBaseType(type: BallType): StrokeType {
  return type.startsWith('dashed') ? 'dashed' : 'solid';
}

function getLineBaseType(type: LineType): StrokeType {
  return type.startsWith('dashed') ? 'dashed' : 'solid';
}

function isArrowType(type: LineType): boolean {
  return type.endsWith('Arrow');
}

function ballHasGuides(type: BallType): boolean {
  return type.endsWith('hasGuides');
}

function getDrawableLine(line: Line) {
  if (!isArrowType(line.type)) {
    return line;
  }

  const distance = getDistance(line.from, line.to);
  if (distance <= ballRadius) return line;

  return {
    ...line,
    to: {
      x: line.to.x - ((line.to.x - line.from.x) / distance) * ballRadius,
      y: line.to.y - ((line.to.y - line.from.y) / distance) * ballRadius,
    },
  };
}

function buildGuideBalls(ball: { id: string; x: number; y: number; type: BallType }) {
  const horizontalDirection = ball.x - playArea.left <= playArea.right - ball.x ? -1 : 1;
  const verticalDirection = ball.y - playArea.top <= playArea.bottom - ball.y ? -1 : 1;
  const guides: Array<{ id: string; x: number; y: number; type: StrokeType }> = [];
  const type = getBallBaseType(ball.type);

  const horizontalLimit = horizontalDirection < 0 ? playArea.left + ballRadius : playArea.right - ballRadius;
  for (let x = ball.x + horizontalDirection * ballDiameter, index = 1; horizontalDirection < 0 ? x >= horizontalLimit : x <= horizontalLimit; x += horizontalDirection * ballDiameter, index += 1) {
    guides.push({ id: `${ball.id}-x-${index}`, x, y: ball.y, type });
  }

  const verticalLimit = verticalDirection < 0 ? playArea.top + ballRadius : playArea.bottom - ballRadius;
  for (let y = ball.y + verticalDirection * ballDiameter, index = 1; verticalDirection < 0 ? y >= verticalLimit : y <= verticalLimit; y += verticalDirection * ballDiameter, index += 1) {
    guides.push({ id: `${ball.id}-y-${index}`, x: ball.x, y, type });
  }

  return guides;
}

interface ExercisePreviewProps {
  exercise: Exercise;
  showGuides?: boolean;
  size?: 'card' | 'full';
}

export function ExercisePreview({ exercise, showGuides = false, size = 'card' }: ExercisePreviewProps) {
  const balls = exercise.position?.balls ?? [];
  const lines = exercise.position?.lines ?? [];
  const markerSuffix = String(exercise.id).replace(/\W/g, '');
  const tableBalls = balls.map((ball, index) => ({
    id: `${exercise.id}-ball-${index}`,
    x: ball.x * tableSize.width,
    y: ball.y * tableSize.height,
    type: ball.type,
  }));
  const guideBalls = showGuides ? tableBalls.filter((ball) => ballHasGuides(ball.type)).flatMap(buildGuideBalls) : [];

  return (
    <div className={`exercise-preview ${size === 'full' ? 'full' : ''}`}>
      <div className="billiard-table readonly exercise-preview-table">
        <svg viewBox={`0 0 ${tableSize.width} ${tableSize.height}`} className="table-lines">
          <defs>
            <marker id={`preview-arrow-solid-${markerSuffix}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
              <path d="M 1.2 1.1 L 7 4 L 1.2 6.9 z" className="arrow-head solid" />
            </marker>
            <marker id={`preview-arrow-dashed-${markerSuffix}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
              <path d="M 1.2 1.1 L 7 4 L 1.2 6.9 z" className="arrow-head dashed" />
            </marker>
          </defs>
          {lines.map((line, index) => {
            const sourceLine: Line = {
              ...line,
              id: `${exercise.id}-${index}`,
              from: { x: line.from.x * tableSize.width, y: line.from.y * tableSize.height },
              to: { x: line.to.x * tableSize.width, y: line.to.y * tableSize.height },
            };
            const drawableLine = getDrawableLine(sourceLine);

            return (
              <line
                key={`${line.from.x}-${index}`}
                x1={drawableLine.from.x}
                y1={drawableLine.from.y}
                x2={drawableLine.to.x}
                y2={drawableLine.to.y}
                className={getLineBaseType(line.type)}
                markerEnd={isArrowType(line.type) ? `url(#preview-arrow-${getLineBaseType(line.type)}-${markerSuffix})` : undefined}
              />
            );
          })}
        </svg>
        {guideBalls.map((guide) => (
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
        {tableBalls.map((ball) => (
          <span
            key={ball.id}
            className={`ball ${getBallBaseType(ball.type)}`}
            style={{
              left: `${(ball.x / tableSize.width) * 100}%`,
              top: `${(ball.y / tableSize.height) * 100}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
