'use strict';
// The scenes behind ?shot=<name>. Each one plays the real rules forward from a fresh floor,
// steered through the game's own input record by a small director, so the frame is a moment of
// play and the same name always gives the same frame.

const SHOT_SCENES = {
  cover: {
    level: 0,
    duration: 3.2,
    steps: [{ sneak: true, goto: [5, 16] }, { until: 3.2 }],
  },
  suspicious: {
    level: 0,
    duration: 4.6,
    steps: [{ sneak: true, goto: [4, 14] }, { wait: 1.4, throwAt: [14, 11], until: 4.6 }],
  },
  alert: {
    level: 0,
    duration: 18.4,
    steps: [
      { sneak: true, goto: [4, 14] },
      { until: (world) => world.guards[0].x > 560 },
      { run: true, toward: (world) => world.guards[0], until: (world) => world.stats.alarms > 0 },
      { run: true, goto: [4, 15] },
      { until: 18.4 },
    ],
  },
  title: {
    level: 0,
    duration: 0.4,
    steps: [{ until: 0.4 }],
    screen: 'title',
  },
};

/** `?shot=2-suspicious` and `?shot=suspicious` name the same scene. */
function sceneNamed(name) {
  const key = String(name || '').replace(/^[0-9]+-/, '');
  return SHOT_SCENES[key] || SHOT_SCENES.cover;
}

/**
 * A director walks the player along the tiles a step names (or toward something that moves),
 * waits, throws a pebble or climbs into a locker, and returns the same record the keyboard
 * fills in. A step ends when its goal is reached, when the clock passes `until`, or when a test
 * of the world says so.
 */
function createDirector(world, scene) {
  const steps = scene.steps.map((step) => ({
    ...step, path: null, index: 0, repath: 0, waited: 0, thrown: false, hidden: false, done: false,
  }));
  const finished = (step, time) => (typeof step.until === 'function' ? step.until(world) : time >= step.until);
  let current = 0;
  return (time, dt) => {
    const command = { axisX: 0, axisY: 0, run: false, sneak: false, interact: false, throwTarget: null };
    if (current >= steps.length) return command;
    const step = steps[current];
    if (step.until !== undefined && finished(step, time)) {
      step.done = true;
      current += 1;
      return command;
    }
    command.sneak = step.sneak === true;
    command.run = step.run === true;
    if (step.wait && step.waited < step.wait) {
      step.waited += dt;
      return command;
    }
    if (step.throwAt && !step.thrown) {
      step.thrown = true;
      command.throwTarget = tileCentre(step.throwAt[0], step.throwAt[1]);
    }
    if (step.hide && !step.hidden) {
      step.hidden = true;
      command.interact = true;
    }
    let goal = null;
    if (step.goto) {
      goal = tileCentre(step.goto[0], step.goto[1]);
      if (step.path === null) step.path = findPath(world.grid, world.player.x, world.player.y, goal.x, goal.y);
    } else if (step.toward) {
      goal = step.toward(world);
      step.repath -= dt;
      if (step.path === null || step.repath <= 0) {
        step.path = findPath(world.grid, world.player.x, world.player.y, goal.x, goal.y);
        step.index = 0;
        step.repath = 0.4;
      }
    }
    if (goal === null) return command;
    const point = step.path[step.index];
    if (point === undefined) {
      if (step.goto) {
        step.done = true;
        current += 1;
      }
      return command;
    }
    const dx = point.x - world.player.x;
    const dy = point.y - world.player.y;
    const gap = Math.hypot(dx, dy);
    if (gap < 4) {
      step.index += 1;
      if (step.goto && step.index >= step.path.length) {
        step.done = true;
        current += 1;
      }
      return command;
    }
    command.axisX = dx / gap;
    command.axisY = dy / gap;
    return command;
  };
}

Sable.shots = { SHOT_SCENES, sceneNamed, createDirector };
