'use strict';
// Boot, the fixed-step loop, the screens, and the staged frame behind ?shot=<name>.

function createGame(canvas) {
  return {
    canvas,
    context: canvas.getContext('2d'),
    input: createInput(canvas),
    audio: createAudio(),
    state: SCREEN.TITLE,
    levelIndex: 0,
    world: null,
    seed: 1,
    message: '',
    messageAge: 0,
    totals: { time: 0, alarms: 0 },
    shot: null,
    ready: false,
  };
}

function say(game, text) {
  game.message = text;
  game.messageAge = 0;
}

function loadFloor(game, index) {
  game.levelIndex = index;
  game.world = createWorld(index, 9173 + index * 131 + game.seed);
  game.message = '';
  game.messageAge = 0;
}

function beginFloor(game, index) {
  loadFloor(game, index);
  game.state = SCREEN.PLAY;
}

/** Turn what happened in the world this step into sound, a line of text and the next screen. */
function handleEvents(game) {
  const world = game.world;
  const staged = game.shot !== null;
  for (const event of world.events) {
    if (event.type === 'footstep') {
      playFootfall(game.audio, event.x, event.y, world.player.x, world.player.y, event.stance === 'run');
    } else if (event.type === 'guardstep') {
      playFootfall(game.audio, event.x, event.y, world.player.x, world.player.y, true);
    } else if (event.type === 'suspicious') {
      playSuspiciousTone(game.audio);
    } else if (event.type === 'alarm') {
      playAlarmTone(game.audio);
      say(game, 'ALARM: break their line of sight');
    } else if (event.type === 'ledger') {
      playLedgerChime(game.audio);
      say(game, 'Ledger taken');
    } else if (event.type === 'exitopen') {
      playDoorTone(game.audio);
      say(game, 'The service door is open');
    } else if (event.type === 'pebble') {
      playBurst(game.audio, 0.12, 0.26, 0, 2600);
    } else if (event.type === 'throw') {
      playBurst(game.audio, 0.05, 0.12, 0, 1800);
    } else if (event.type === 'hide') {
      say(game, 'Hidden in a locker: E to climb out');
    } else if (event.type === 'caught' && !staged) {
      playCaughtTone(game.audio);
      game.state = SCREEN.CAUGHT;
    } else if (event.type === 'exit' && !staged) {
      game.totals.time += world.time;
      game.totals.alarms += world.stats.alarms;
      game.state = game.levelIndex + 1 < LEVELS.length ? SCREEN.COMPLETE : SCREEN.VICTORY;
    }
  }
  world.events = [];
}

function stepGame(game, dt) {
  const input = game.input;
  readInput(input);
  if (input.mute) game.audio.muted = !game.audio.muted;
  if (input.confirm || input.throwTarget !== null) startAudio(game.audio);
  if (game.state === SCREEN.TITLE) {
    if (input.confirm || input.throwTarget !== null) beginFloor(game, game.levelIndex);
    return;
  }
  if (game.state === SCREEN.CAUGHT) {
    if (input.confirm || input.restart) beginFloor(game, game.levelIndex);
    return;
  }
  if (game.state === SCREEN.COMPLETE) {
    if (input.restart) beginFloor(game, game.levelIndex);
    else if (input.confirm) beginFloor(game, game.levelIndex + 1);
    return;
  }
  if (game.state === SCREEN.VICTORY) {
    if (input.confirm || input.restart) {
      game.totals = { time: 0, alarms: 0 };
      beginFloor(game, 0);
    }
    return;
  }
  if (input.restart) {
    beginFloor(game, game.levelIndex);
    return;
  }
  if (input.throwAhead) {
    const player = game.world.player;
    input.throwTarget = { x: player.x + Math.cos(player.facing) * 220, y: player.y + Math.sin(player.facing) * 220 };
  } else if (input.throwTarget !== null) {
    input.throwTarget = { x: input.throwTarget.x - ORIGIN_X, y: input.throwTarget.y - ORIGIN_Y };
  }
  stepWorld(game.world, dt, input);
  handleEvents(game);
  game.messageAge += dt;
}

function fitCanvas(game) {
  const ratio = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  game.canvas.width = Math.round(width * ratio);
  game.canvas.height = Math.round(height * ratio);
  const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
  game.input.view = {
    scale,
    offsetX: (width - VIEW_WIDTH * scale) / 2,
    offsetY: (height - VIEW_HEIGHT * scale) / 2,
  };
}

function drawGame(game) {
  const context = game.context;
  const ratio = window.devicePixelRatio || 1;
  const view = game.input.view;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = COLORS.backdrop;
  context.fillRect(0, 0, game.canvas.width, game.canvas.height);
  context.setTransform(ratio * view.scale, 0, 0, ratio * view.scale, ratio * view.offsetX, ratio * view.offsetY);
  if (game.world !== null) {
    renderWorld(context, game.world);
    drawHud(context, game.world, game);
  }
  if (game.state === SCREEN.TITLE) drawTitleScreen(context, game);
  else if (game.state === SCREEN.CAUGHT) drawCaughtScreen(context, game);
  else if (game.state === SCREEN.COMPLETE) drawCompleteScreen(context, game);
  else if (game.state === SCREEN.VICTORY) drawVictoryScreen(context, game);
}

/** Run one staged scene to its end and leave the game holding that frame. */
function stageShot(game, name) {
  const scene = sceneNamed(name);
  game.shot = scene;
  loadFloor(game, scene.level);
  game.state = SCREEN.PLAY;
  const direct = createDirector(game.world, scene);
  for (let time = 0; time < scene.duration; time += STEP) {
    stepWorld(game.world, STEP, direct(time, STEP));
    handleEvents(game);
    game.messageAge += STEP;
  }
  if (scene.screen === SCREEN.TITLE) game.state = SCREEN.TITLE;
}

function bootSableHour() {
  const canvas = document.getElementById('game');
  const game = createGame(canvas);
  const params = new URLSearchParams(window.location.search);
  const wanted = Number(params.get('level'));
  if (Number.isInteger(wanted) && wanted >= 1 && wanted <= LEVELS.length) game.levelIndex = wanted - 1;
  const shot = params.get('shot');
  if (shot !== null) stageShot(game, shot);
  else loadFloor(game, game.levelIndex);
  window.addEventListener('resize', () => fitCanvas(game));
  fitCanvas(game);
  window.__sable = game;
  let last = performance.now();
  let carry = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (game.shot === null) {
      carry += elapsed;
      while (carry >= STEP) {
        stepGame(game, STEP);
        carry -= STEP;
      }
    }
    drawGame(game);
    game.ready = true;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

bootSableHour();
