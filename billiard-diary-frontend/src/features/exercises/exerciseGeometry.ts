import type { Ball, BallType, Line, LineType, Point, StrokeType } from '../../shared/types/domain';

// Real table proportions are kept in virtual units; CSS only scales the rendered view.
export const tableSize = { width: 3550, height: 1775 };
export const ballRadius = 34;
export const playArea = {
  left: 0,
  right: tableSize.width,
  top: 0,
  bottom: tableSize.height,
};
export const ballDiameter = ballRadius * 2;
export const lineSnapDistance = 95;
export type EditorHistoryItem = { kind: 'ball' | 'line'; id: string };

export function createClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getDistance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function getBallBaseType(type: BallType): StrokeType {
  return type.startsWith('dashed') ? 'dashed' : 'solid';
}

export function getLineBaseType(type: LineType): StrokeType {
  return type.startsWith('dashed') ? 'dashed' : 'solid';
}

export function isArrowType(type: LineType): boolean {
  return type.endsWith('Arrow');
}

export function ballHasGuides(type: BallType): boolean {
  return type.endsWith('hasGuides');
}

export function buildBallType(type: StrokeType, hasGuides: boolean): BallType {
  return hasGuides ? `${type}hasGuides` : type;
}

export function isSamePoint(first: Point, second: Point) {
  return getDistance(first, second) < 1;
}

// Arrow endpoints are shortened by one ball radius so the arrow touches the ball edge, not its center.
export function getDrawableLine(line: Line) {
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

// Guide balls show how many ball diameters remain to the nearest horizontal and vertical cushions.
export function buildGuideBalls(ball: Ball) {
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
