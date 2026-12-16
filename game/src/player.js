'use strict';
// The intruder: how they move, how exposed they are, hiding in a locker and the noise each step makes.

function createPlayer(grid, level) {
  return {
    x: grid.start.x,
    y: grid.start.y,
    half: PLAYER.half,
    facing: 0,
    stance: 'walk',
    hidden: false,
    hideTile: null,
    returnPoint: null,
    exposure: 0.2,
    moving: false,
    stepPhase: 0,
    pebbles: level.pebbles,
  };
}

function stanceSpeed(stance) {
  if (stance === 'sneak') return PLAYER.sneakSpeed;
  if (stance === 'run') return PLAYER.runSpeed;
  return PLAYER.walkSpeed;
}

/** The locker within reach of the player, or null. */
function nearestLocker(grid, player) {
  let best = null;
  let bestGap = PLAYER.interactRange;
  for (const locker of grid.lockers) {
    const gap = Math.hypot(locker.x - player.x, locker.y - player.y);
    if (gap < bestGap) {
      best = locker;
      bestGap = gap;
    }
  }
  return best;
}

function enterLocker(player, locker) {
  player.returnPoint = { x: player.x, y: player.y };
  player.hideTile = locker;
  player.hidden = true;
  player.moving = false;
  player.x = locker.x;
  player.y = locker.y;
}

function leaveLocker(player) {
  player.hidden = false;
  player.x = player.returnPoint.x;
  player.y = player.returnPoint.y;
  player.hideTile = null;
}

/**
 * One tick of the player. `input` carries the axis, the stance keys, the interact edge and the
 * point a pebble was aimed at; the world is read for the light field and written for noise.
 */
function updatePlayer(player, dt, input, world) {
  if (player.hidden) {
    player.exposure = 0;
    if (input.interact) leaveLocker(player);
    return;
  }
  const stance = input.sneak ? 'sneak' : input.run ? 'run' : 'walk';
  player.stance = stance;
  let axisX = input.axisX;
  let axisY = input.axisY;
  const length = Math.hypot(axisX, axisY);
  if (length > 1) {
    axisX /= length;
    axisY /= length;
  }
  const speed = stanceSpeed(stance);
  const fromX = player.x;
  const fromY = player.y;
  if (length > 0.05) moveBox(world.grid, player, axisX * speed * dt, axisY * speed * dt, player.half);
  const moved = Math.hypot(player.x - fromX, player.y - fromY);
  player.moving = moved > 0.01;
  if (player.moving) player.facing = Math.atan2(axisY, axisX);
  player.stepPhase += moved;
  if (player.stepPhase >= PLAYER.stepLength) {
    player.stepPhase = 0;
    const radius = stance === 'run' ? NOISE.run : stance === 'walk' ? NOISE.walk : NOISE.sneak;
    if (radius > 0) makeNoise(world.noises, player.x, player.y, radius, 'step');
    world.events.push({ type: 'footstep', x: player.x, y: player.y, stance });
    spawnStepDust(world.particles, player.x, player.y, stance);
  }
  // Exposure is what a warden's eyes get: light at the spot, more of it when upright and moving.
  const light = lightAt(world.light, player.x, player.y);
  const stanceFactor = stance === 'sneak' ? 0.5 : stance === 'run' ? 1.3 : 1;
  const motionFactor = player.moving ? 1 : 0.75;
  player.exposure = Math.max(0.03, Math.min(1, light * stanceFactor * motionFactor));
  if (input.interact) {
    const locker = nearestLocker(world.grid, player);
    if (locker !== null) {
      enterLocker(player, locker);
      world.events.push({ type: 'hide' });
    }
  }
  if (input.throwTarget !== null && player.pebbles > 0) {
    player.pebbles -= 1;
    throwPebble(world, player, input.throwTarget.x, input.throwTarget.y);
  }
}

Sable.player = { createPlayer, updatePlayer, nearestLocker, enterLocker, leaveLocker };
