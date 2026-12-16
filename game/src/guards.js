'use strict';
// The wardens. Each one walks a route, watches through a cone, listens for noise, and moves
// through the same loop every time: patrol, suspicious, alert, search, home. The loop is what a
// player learns, so it is written as one state machine with one clear job per state.

const GUARD_PATROL = 'patrol';
const GUARD_SUSPICIOUS = 'suspicious';
const GUARD_ALERT = 'alert';
const GUARD_SEARCH = 'search';
const GUARD_HOME = 'home';

function createGuard(spec, index) {
  const first = spec.route[0];
  const start = tileCentre(first[0], first[1]);
  return {
    id: index,
    x: start.x,
    y: start.y,
    heading: 0,
    state: GUARD_PATROL,
    awareness: 0,
    route: spec.route.map(([c, r, wait]) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, wait: wait || 0.6 })),
    routeIndex: 0,
    path: [],
    pathIndex: 0,
    waitTimer: 0,
    lookTimer: 0,
    searchTimer: 0,
    repathTimer: 0,
    lastSeen: null,
    seesPlayer: false,
    sawHide: false,
    viewDist: spec.viewDist || GUARD.viewDist,
    halfAngle: (spec.fov || GUARD.fov) / 2,
    stepPhase: 0,
  };
}

function setGuardPath(guard, grid, x, y) {
  guard.path = findPath(grid, guard.x, guard.y, x, y);
  guard.pathIndex = 0;
}

/** Turn toward an angle, never faster than a warden's neck allows. */
function turnToward(guard, angle, dt) {
  let turn = angle - guard.heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  const most = GUARD.turnRate * dt;
  guard.heading += Math.max(-most, Math.min(most, turn));
}

/** Walk along the current path. True when the end of it has been reached. */
function followPath(guard, speed, dt) {
  if (guard.pathIndex >= guard.path.length) return true;
  const point = guard.path[guard.pathIndex];
  const dx = point.x - guard.x;
  const dy = point.y - guard.y;
  const gap = Math.hypot(dx, dy);
  if (gap < 1.5) {
    guard.pathIndex += 1;
    return guard.pathIndex >= guard.path.length;
  }
  const step = Math.min(gap, speed * dt);
  guard.x += (dx / gap) * step;
  guard.y += (dy / gap) * step;
  turnToward(guard, Math.atan2(dy, dx), dt);
  return false;
}

function nearestRoutePoint(guard) {
  let best = 0;
  let bestGap = Infinity;
  for (let index = 0; index < guard.route.length; index += 1) {
    const gap = Math.hypot(guard.route[index].x - guard.x, guard.route[index].y - guard.y);
    if (gap < bestGap) {
      best = index;
      bestGap = gap;
    }
  }
  return best;
}

function guardBecomesSuspicious(guard, x, y, world) {
  guard.state = GUARD_SUSPICIOUS;
  guard.lookTimer = GUARD.lookTime;
  guard.waitTimer = 0;
  setGuardPath(guard, world.grid, x, y);
  world.events.push({ type: 'suspicious', guard: guard.id, x: guard.x, y: guard.y });
}

function guardBecomesAlert(guard, world) {
  const already = guard.state === GUARD_ALERT;
  guard.state = GUARD_ALERT;
  guard.awareness = 1;
  guard.repathTimer = 0;
  guard.path = [];
  if (!already) {
    world.stats.alarms += 1;
    world.events.push({ type: 'alarm', guard: guard.id, x: guard.x, y: guard.y });
    // A shout carries: wardens nearby come to look, but they still have to see you themselves.
    const player = world.player;
    for (const other of world.guards) {
      if (other === guard || other.state === GUARD_ALERT) continue;
      if (Math.hypot(other.x - guard.x, other.y - guard.y) > GUARD.alertRadius) continue;
      guardBecomesSuspicious(other, player.x, player.y, world);
    }
  }
}

function guardGoesHome(guard, world) {
  guard.state = GUARD_HOME;
  guard.routeIndex = nearestRoutePoint(guard);
  setGuardPath(guard, world.grid, guard.route[guard.routeIndex].x, guard.route[guard.routeIndex].y);
}

/**
 * Eyes and ears. Awareness climbs while the player is inside the cone and in the light, and
 * drains when they are not; the state changes that follow are the whole detection system.
 */
function guardSenses(guard, dt, world) {
  const player = world.player;
  const grid = world.grid;
  let closeness = 0;
  if (player.hidden) {
    if (guard.seesPlayer) guard.sawHide = true;
    closeness = guard.sawHide ? 0.5 : 0;
  } else {
    guard.sawHide = false;
    closeness = coneCloseness(grid, guard.x, guard.y, guard.heading, guard.halfAngle, guard.viewDist, player.x, player.y);
    if (Math.hypot(player.x - guard.x, player.y - guard.y) < GUARD.proximity) closeness = Math.max(closeness, 0.55);
  }
  guard.seesPlayer = closeness > 0;
  if (guard.seesPlayer) {
    const exposure = player.hidden ? 0.6 : player.exposure;
    const gain = DETECTION.gain * (0.3 + 0.7 * closeness) * (0.2 + 0.8 * exposure);
    guard.awareness = Math.min(1, guard.awareness + gain * dt);
    guard.lastSeen = { x: player.x, y: player.y };
  } else {
    guard.awareness = Math.max(0, guard.awareness - DETECTION.decay * dt);
  }
  for (const sound of world.noises.fresh) {
    if (Math.hypot(sound.x - guard.x, sound.y - guard.y) > sound.radius) continue;
    if (guard.state === GUARD_ALERT) guard.lastSeen = { x: sound.x, y: sound.y };
    else guardBecomesSuspicious(guard, sound.x, sound.y, world);
  }
  if (guard.state !== GUARD_ALERT && guard.awareness >= DETECTION.alert) {
    guardBecomesAlert(guard, world);
  } else if ((guard.state === GUARD_PATROL || guard.state === GUARD_HOME || guard.state === GUARD_SEARCH)
    && guard.awareness >= DETECTION.suspicious && guard.lastSeen !== null) {
    guardBecomesSuspicious(guard, guard.lastSeen.x, guard.lastSeen.y, world);
  }
}

function guardWalksRoute(guard, dt, world) {
  if (guard.waitTimer > 0) {
    guard.waitTimer -= dt;
    guard.heading += Math.sin(world.time * 1.7 + guard.id) * 1.1 * dt;
    if (guard.waitTimer <= 0) {
      guard.routeIndex = (guard.routeIndex + 1) % guard.route.length;
      const next = guard.route[guard.routeIndex];
      setGuardPath(guard, world.grid, next.x, next.y);
    }
    return;
  }
  if (guard.path.length === 0) {
    const stop = guard.route[guard.routeIndex];
    setGuardPath(guard, world.grid, stop.x, stop.y);
  }
  if (followPath(guard, GUARD.patrolSpeed, dt)) guard.waitTimer = guard.route[guard.routeIndex].wait;
}

function guardInvestigates(guard, dt, world) {
  if (followPath(guard, GUARD.suspiciousSpeed, dt)) {
    guard.lookTimer -= dt;
    guard.heading += 1.5 * dt;
    if (guard.lookTimer <= 0) guardGoesHome(guard, world);
  }
}

function guardChases(guard, dt, world) {
  const player = world.player;
  const goal = player.hidden
    ? (guard.sawHide ? player.hideTile : guard.lastSeen)
    : (guard.seesPlayer ? player : guard.lastSeen);
  guard.repathTimer -= dt;
  if (guard.repathTimer <= 0 && goal) {
    setGuardPath(guard, world.grid, goal.x, goal.y);
    guard.repathTimer = 0.3;
  }
  const arrived = followPath(guard, GUARD.alertSpeed, dt);
  const reach = player.hidden ? Math.hypot(player.hideTile.x - guard.x, player.hideTile.y - guard.y) - 12 : Math.hypot(player.x - guard.x, player.y - guard.y);
  if (reach < GUARD.catchRadius) {
    world.events.push({ type: 'caught', guard: guard.id });
    return;
  }
  if (arrived && !guard.seesPlayer) {
    guard.state = GUARD_SEARCH;
    guard.searchTimer = GUARD.searchTime;
    guard.path = [];
    guard.lookTimer = 0.8;
  }
}

function guardSearches(guard, dt, world) {
  guard.searchTimer -= dt;
  if (guard.searchTimer <= 0) {
    guardGoesHome(guard, world);
    return;
  }
  if (guard.lookTimer > 0) {
    guard.lookTimer -= dt;
    guard.heading += 2.2 * dt;
  }
  if (guard.path.length === 0 || followPath(guard, GUARD.suspiciousSpeed, dt)) {
    const centre = guard.lastSeen || { x: guard.x, y: guard.y };
    const angle = world.rng.range(0, Math.PI * 2);
    const reach = world.rng.range(50, 150);
    setGuardPath(guard, world.grid, centre.x + Math.cos(angle) * reach, centre.y + Math.sin(angle) * reach);
    guard.lookTimer = 0.7;
  }
}

function guardWalksHome(guard, dt, world) {
  if (followPath(guard, GUARD.patrolSpeed, dt)) {
    guard.state = GUARD_PATROL;
    guard.awareness = Math.min(guard.awareness, 0.2);
    guard.waitTimer = guard.route[guard.routeIndex].wait;
  }
}

function updateGuard(guard, dt, world) {
  const fromX = guard.x;
  const fromY = guard.y;
  guardSenses(guard, dt, world);
  if (guard.state === GUARD_PATROL) guardWalksRoute(guard, dt, world);
  else if (guard.state === GUARD_SUSPICIOUS) guardInvestigates(guard, dt, world);
  else if (guard.state === GUARD_ALERT) guardChases(guard, dt, world);
  else if (guard.state === GUARD_SEARCH) guardSearches(guard, dt, world);
  else guardWalksHome(guard, dt, world);
  // A footfall for every stride, so the player can hear a warden before the lantern shows.
  guard.stepPhase += Math.hypot(guard.x - fromX, guard.y - fromY);
  if (guard.stepPhase >= GUARD.stepLength) {
    guard.stepPhase = 0;
    makeNoise(world.noises, guard.x, guard.y, 0, 'guard');
    world.events.push({ type: 'guardstep', x: guard.x, y: guard.y });
  }
}

Sable.guards = {
  GUARD_PATROL, GUARD_SUSPICIOUS, GUARD_ALERT, GUARD_SEARCH, GUARD_HOME,
  createGuard, updateGuard, guardBecomesSuspicious, guardBecomesAlert,
};
