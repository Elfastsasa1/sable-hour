'use strict';
// The level's tile grid: what stops a body, what stops an eye, ray casting and route finding.

const TILE_FLOOR = 0;
const TILE_WALL = 1;
const TILE_CRATE = 2;
const TILE_LOCKER = 3;
const TILE_LAMP = 4;

/**
 * Read a level's map into a grid. `#` wall, `C` crate, `L` locker, `l` ceiling lamp, `P` start,
 * `X` exit, `O` ledger, `.` floor. Walls, crates and lockers stop movement and sight; a lamp is
 * a light on the ceiling, so it stops neither.
 */
function buildGrid(level) {
  const rows = level.map.length;
  const cols = level.map[0].length;
  const tiles = new Uint8Array(cols * rows);
  const solid = new Uint8Array(cols * rows);
  const opaque = new Uint8Array(cols * rows);
  const grid = {
    cols, rows, tiles, solid, opaque,
    width: cols * TILE,
    height: rows * TILE,
    start: null, exit: null,
    ledgers: [], lockers: [], lamps: [], crates: [],
  };
  for (let r = 0; r < rows; r += 1) {
    const line = level.map[r];
    for (let c = 0; c < cols; c += 1) {
      const mark = line[c];
      const index = r * cols + c;
      const centre = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, c, r };
      if (mark === '#') {
        tiles[index] = TILE_WALL; solid[index] = 1; opaque[index] = 1;
      } else if (mark === 'C') {
        tiles[index] = TILE_CRATE; solid[index] = 1; opaque[index] = 1;
        grid.crates.push(centre);
      } else if (mark === 'L') {
        tiles[index] = TILE_LOCKER; solid[index] = 1; opaque[index] = 1;
        grid.lockers.push(centre);
      } else if (mark === 'l') {
        tiles[index] = TILE_LAMP;
        grid.lamps.push(centre);
      } else if (mark === 'P') {
        grid.start = centre;
      } else if (mark === 'X') {
        grid.exit = centre;
      } else if (mark === 'O') {
        grid.ledgers.push(centre);
      }
    }
  }
  return grid;
}

function tileCentre(c, r) {
  return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
}

function tileAt(grid, c, r) {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return TILE_WALL;
  return grid.tiles[r * grid.cols + c];
}

function isSolidTile(grid, c, r) {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return true;
  return grid.solid[r * grid.cols + c] === 1;
}

/** Whether a square body of half-size `half` centred on (x, y) overlaps anything solid. */
function boxHitsSolid(grid, x, y, half) {
  const c0 = Math.floor((x - half) / TILE);
  const c1 = Math.floor((x + half) / TILE);
  const r0 = Math.floor((y - half) / TILE);
  const r1 = Math.floor((y + half) / TILE);
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) {
      if (isSolidTile(grid, c, r)) return true;
    }
  }
  return false;
}

/** Move a body one axis at a time, so it slides along a wall instead of sticking to it. */
function moveBox(grid, body, dx, dy, half) {
  if (dx !== 0) {
    const nx = body.x + dx;
    if (!boxHitsSolid(grid, nx, body.y, half)) body.x = nx;
  }
  if (dy !== 0) {
    const ny = body.y + dy;
    if (!boxHitsSolid(grid, body.x, ny, half)) body.y = ny;
  }
}

/**
 * Walk a ray from (x, y) along the unit direction (dx, dy) and return how far it travels before
 * it meets a tile that blocks sight, or `maxDist` when nothing does. A grid walk (DDA): each
 * step crosses exactly one tile edge, so no tile is skipped however thin the ray is.
 */
function castRay(grid, x, y, dx, dy, maxDist) {
  let c = Math.floor(x / TILE);
  let r = Math.floor(y / TILE);
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const deltaX = dx === 0 ? Infinity : Math.abs(TILE / dx);
  const deltaY = dy === 0 ? Infinity : Math.abs(TILE / dy);
  let sideX = dx === 0 ? Infinity : (dx > 0 ? (c + 1) * TILE - x : x - c * TILE) / Math.abs(dx);
  let sideY = dy === 0 ? Infinity : (dy > 0 ? (r + 1) * TILE - y : y - r * TILE) / Math.abs(dy);
  let travelled = 0;
  while (travelled < maxDist) {
    if (sideX < sideY) {
      travelled = sideX;
      sideX += deltaX;
      c += stepX;
    } else {
      travelled = sideY;
      sideY += deltaY;
      r += stepY;
    }
    if (travelled >= maxDist) return maxDist;
    if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return travelled;
    if (grid.opaque[r * grid.cols + c] === 1) return travelled;
  }
  return maxDist;
}

/** Whether nothing that blocks sight lies between the two points. */
function lineOfSight(grid, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const gap = Math.hypot(dx, dy);
  if (gap < 0.001) return true;
  return castRay(grid, x0, y0, dx / gap, dy / gap, gap) >= gap - 0.5;
}

/** The open tile nearest to (c, r), searching outward in rings. */
function nearestOpenTile(grid, c, r) {
  if (!isSolidTile(grid, c, r)) return { c, r };
  for (let ring = 1; ring <= 6; ring += 1) {
    for (let dr = -ring; dr <= ring; dr += 1) {
      for (let dc = -ring; dc <= ring; dc += 1) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
        if (!isSolidTile(grid, c + dc, r + dr)) return { c: c + dc, r: r + dr };
      }
    }
  }
  return null;
}

/**
 * The shortest walk between two points, as a list of tile centres (the start excluded). A breadth
 * first search over the open tiles, so a warden reaches any spot it wants to look at without
 * walking through furniture. An empty list means there is no way there.
 */
function findPath(grid, fromX, fromY, toX, toY) {
  const startC = Math.floor(fromX / TILE);
  const startR = Math.floor(fromY / TILE);
  const goal = nearestOpenTile(grid, Math.floor(toX / TILE), Math.floor(toY / TILE));
  if (goal === null) return [];
  const total = grid.cols * grid.rows;
  const previous = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const startIndex = startR * grid.cols + startC;
  const goalIndex = goal.r * grid.cols + goal.c;
  previous[startIndex] = startIndex;
  queue[tail] = startIndex;
  tail += 1;
  while (head < tail && previous[goalIndex] === -1) {
    const index = queue[head];
    head += 1;
    const c = index % grid.cols;
    const r = (index - c) / grid.cols;
    for (let side = 0; side < 4; side += 1) {
      const nc = c + (side === 0 ? 1 : side === 1 ? -1 : 0);
      const nr = r + (side === 2 ? 1 : side === 3 ? -1 : 0);
      if (isSolidTile(grid, nc, nr)) continue;
      const next = nr * grid.cols + nc;
      if (previous[next] !== -1) continue;
      previous[next] = index;
      queue[tail] = next;
      tail += 1;
    }
  }
  if (previous[goalIndex] === -1) return [];
  const points = [];
  let index = goalIndex;
  while (index !== startIndex) {
    const c = index % grid.cols;
    points.push(tileCentre(c, (index - c) / grid.cols));
    index = previous[index];
  }
  points.reverse();
  return points;
}

Sable.grid = { TILE_FLOOR, TILE_WALL, TILE_CRATE, TILE_LOCKER, TILE_LAMP, buildGrid, tileCentre, tileAt, isSolidTile, boxHitsSolid, moveBox, castRay, lineOfSight, nearestOpenTile, findPath };
