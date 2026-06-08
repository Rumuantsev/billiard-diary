import { describe, expect, it } from 'vitest';
import { ballDiameter, ballRadius, buildGuideBalls, getDrawableLine, tableSize } from './exerciseGeometry';
import type { Ball, Line } from '../../shared/types/domain';

describe('exercise geometry', () => {
  it('keeps guide balls spaced by one ball diameter toward nearest cushions', () => {
    const ball: Ball = {
      id: 'ball-1',
      x: ballRadius + ballDiameter * 2,
      y: ballRadius + ballDiameter,
      type: 'solidhasGuides',
      hasGuides: true,
    };

    const guides = buildGuideBalls(ball);

    expect(guides.filter((guide) => guide.y === ball.y)).toHaveLength(2);
    expect(guides.filter((guide) => guide.x === ball.x)).toHaveLength(1);
    expect(guides[0]).toMatchObject({ x: ball.x - ballDiameter, y: ball.y, type: 'solid' });
  });

  it('shortens arrows so the tip touches the ball edge instead of the center', () => {
    const line: Line = {
      id: 'line-1',
      from: { x: 0, y: 0 },
      to: { x: 100, y: 0 },
      type: 'dashedArrow',
    };

    expect(getDrawableLine(line).to).toEqual({ x: 100 - ballRadius, y: 0 });
  });

  it('uses real table proportions for the virtual coordinate system', () => {
    expect(tableSize.width / tableSize.height).toBe(2);
  });
});
