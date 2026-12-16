'use strict';
// A warden's eyes: the cone it sees through, cut short by whatever blocks its line of sight.

/**
 * The outline of what a warden can see: one ray per step across the cone, each stopped by the
 * first tile that blocks sight. The renderer fills this shape, so the cone drawn on the floor is
 * the very cone the detection code tests against.
 */
function visionPolygon(grid, x, y, heading, halfAngle, distance, steps) {
  const points = [];
  for (let step = 0; step <= steps; step += 1) {
    const angle = heading - halfAngle + (2 * halfAngle * step) / steps;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const reach = castRay(grid, x, y, dx, dy, distance);
    points.push({ x: x + dx * reach, y: y + dy * reach });
  }
  return points;
}

/**
 * How well a point sits inside a cone: 0 when the warden cannot see it at all, rising to 1 at
 * the warden's own feet. Distance, angle and line of sight all have to agree.
 */
function coneCloseness(grid, x, y, heading, halfAngle, distance, pointX, pointY) {
  const dx = pointX - x;
  const dy = pointY - y;
  const gap = Math.hypot(dx, dy);
  if (gap > distance) return 0;
  if (gap < 1) return 1;
  let turn = Math.atan2(dy, dx) - heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  if (Math.abs(turn) > halfAngle) return 0;
  if (!lineOfSight(grid, x, y, pointX, pointY)) return 0;
  return 1 - gap / distance;
}

Sable.vision = { visionPolygon, coneCloseness };
