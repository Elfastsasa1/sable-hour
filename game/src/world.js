'use strict';
// One floor of the game as a single record: the grid, the light, the player, the wardens, the
// noise, the things to take and the time. Building it and stepping it are the only two jobs here.

function createWorld(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const grid = buildGrid(level);
  const rng = createRandom(seed);
  return {
    levelIndex,
    level,
    grid,
    light: buildLightField(grid),
    player: createPlayer(grid, level),
    guards: level.guards.map((spec, index) => createGuard(spec, index)),
    noises: createNoiseField(),
    items: createItems(grid),
    particles: createParticles(grid, rng),
    rng,
    time: 0,
    events: [],
    stats: { alarms: 0, ledgers: 0 },
  };
}

/** Two wardens who end up on the same spot shoulder each other apart, so each stays readable. */
function separateGuards(world) {
  const guards = world.guards;
  for (let first = 0; first < guards.length; first += 1) {
    for (let second = first + 1; second < guards.length; second += 1) {
      const a = guards[first];
      const b = guards[second];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const gap = Math.hypot(dx, dy);
      if (gap >= 40 || gap < 0.001) continue;
      const push = (40 - gap) / 2;
      moveBox(world.grid, a, (-dx / gap) * push, (-dy / gap) * push, GUARD.radius);
      moveBox(world.grid, b, (dx / gap) * push, (dy / gap) * push, GUARD.radius);
    }
  }
}

/**
 * Advance the floor by one fixed step. The order is the order the systems depend on: the player
 * moves and makes noise, things land and are picked up, then the wardens see and hear what that
 * produced, and only then does the noise field forget what it just handed out.
 */
function stepWorld(world, dt, input) {
  world.time += dt;
  updatePlayer(world.player, dt, input, world);
  updateItems(world, dt, world);
  for (const guard of world.guards) updateGuard(guard, dt, world);
  separateGuards(world);
  stepNoises(world.noises, dt);
  stepParticles(world.particles, dt, world.time);
}

Sable.world = { createWorld, stepWorld, separateGuards };
