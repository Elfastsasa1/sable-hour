'use strict';
// Keyboard, mouse and touch folded into one small record the game reads every step.
// Held keys and the touch stick give the axis; the rest are edges, taken once when read.

function createInput(canvas) {
  const input = {
    keys: new Set(),
    axisX: 0,
    axisY: 0,
    run: false,
    sneak: false,
    interact: false,
    confirm: false,
    restart: false,
    mute: false,
    throwTarget: null,
    aim: null,
    stick: null,
    touchSeen: false,
    touchSneak: false,
    view: { scale: 1, offsetX: 0, offsetY: 0 },
    pending: { interact: false, confirm: false, restart: false, mute: false, pause: false, throw: null, throwAhead: false },
  };

  const toView = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left - input.view.offsetX) / input.view.scale,
      y: (event.clientY - box.top - input.view.offsetY) / input.view.scale,
    };
  };

  const HELD = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyC', 'ControlLeft']);

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.altKey) return;
    if (HELD.has(event.code) || event.code === 'Space') event.preventDefault();
    input.keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'KeyE') input.pending.interact = true;
    else if (event.code === 'Space') input.pending.interact = true;
    else if (event.code === 'Enter') input.pending.confirm = true;
    else if (event.code === 'KeyR') input.pending.restart = true;
    else if (event.code === 'KeyM') input.pending.mute = true;
    else if (event.code === 'KeyQ') input.pending.throwAhead = true;
    else if (event.code === 'KeyP' || event.code === 'Escape') input.pending.pause = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (input.stick !== null && event.pointerId === input.stick.id) {
      const point = toView(event);
      const dx = point.x - input.stick.x;
      const dy = point.y - input.stick.y;
      const length = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, length / 46);
      input.stick.dx = (dx / length) * reach;
      input.stick.dy = (dy / length) * reach;
      return;
    }
    if (event.pointerType === 'mouse') input.aim = toView(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toView(event);
    if (event.pointerType === 'touch') {
      input.touchSeen = true;
      for (const button of Sable.hud.touchButtons()) {
        if (point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h) {
          if (button.id === 'sneak') input.touchSneak = !input.touchSneak;
          else if (button.id === 'hide') input.pending.interact = true;
          return;
        }
      }
      if (point.x < VIEW_WIDTH * 0.4 && input.stick === null) {
        input.stick = { id: event.pointerId, x: point.x, y: point.y, dx: 0, dy: 0 };
        return;
      }
    }
    input.pending.throw = point;
  });
  const release = (event) => {
    if (input.stick !== null && event.pointerId === input.stick.id) input.stick = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

/** Fold the held keys and the stick into the axis, and hand over the edges once. */
function readInput(input) {
  const keys = input.keys;
  let x = 0;
  let y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  if (input.stick !== null) {
    x += input.stick.dx;
    y += input.stick.dy;
  }
  input.axisX = Math.max(-1, Math.min(1, x));
  input.axisY = Math.max(-1, Math.min(1, y));
  input.run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  input.sneak = keys.has('KeyC') || keys.has('ControlLeft') || input.touchSneak;
  input.interact = input.pending.interact;
  input.confirm = input.pending.confirm;
  input.restart = input.pending.restart;
  input.mute = input.pending.mute;
  input.pause = input.pending.pause === true;
  input.throwTarget = input.pending.throw;
  input.throwAhead = input.pending.throwAhead;
  input.pending.interact = false;
  input.pending.confirm = false;
  input.pending.restart = false;
  input.pending.mute = false;
  input.pending.pause = false;
  input.pending.throw = null;
  input.pending.throwAhead = false;
}

Sable.input = { createInput, readInput };
