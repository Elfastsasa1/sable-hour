'use strict';
// The heads-up display: which floor this is, how close the wardens are to knowing, and how much
// of you the light is showing.

function alarmLevel(world) {
  let level = 'calm';
  for (const guard of world.guards) {
    if (guard.state === GUARD_ALERT) return 'alarm';
    if (guard.state === GUARD_SUSPICIOUS || guard.state === GUARD_SEARCH) level = 'wary';
  }
  return level;
}

/** The two thumb buttons a touch screen gets, in view coordinates. */
function touchButtons() {
  return [
    { id: 'sneak', label: 'SNEAK', x: VIEW_WIDTH - 132, y: VIEW_HEIGHT - 96, w: 108, h: 46 },
    { id: 'hide', label: 'HIDE', x: VIEW_WIDTH - 252, y: VIEW_HEIGHT - 96, w: 108, h: 46 },
  ];
}

function formatClock(seconds) {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return minutes + ':' + (rest < 10 ? '0' : '') + rest;
}

function drawHud(context, world, game) {
  const player = world.player;
  context.save();
  context.textBaseline = 'middle';
  context.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';

  context.fillStyle = 'rgba(6, 9, 15, 0.94)';
  context.fillRect(0, 0, VIEW_WIDTH, ORIGIN_Y - 4);
  context.textAlign = 'left';
  context.fillStyle = COLORS.text;
  context.fillText((game.levelIndex + 1) + '/' + LEVELS.length + '  ' + world.level.name.toUpperCase(), ORIGIN_X, 22);

  const alarm = alarmLevel(world);
  const tone = alarm === 'alarm' ? COLORS.alarm : alarm === 'wary' ? COLORS.warn : COLORS.calm;
  const label = alarm === 'alarm' ? 'ALARM' : alarm === 'wary' ? 'SUSPICIOUS' : 'CALM';
  context.strokeStyle = tone;
  context.lineWidth = 2;
  context.strokeRect(VIEW_WIDTH / 2 - 78, 8, 156, 28);
  context.textAlign = 'center';
  context.fillStyle = tone;
  context.fillText(label, VIEW_WIDTH / 2, 22);

  const taken = world.items.ledgers.filter((ledger) => ledger.taken).length;
  context.textAlign = 'right';
  context.fillStyle = COLORS.text;
  context.fillText('LEDGERS ' + taken + '/' + world.items.ledgers.length
    + '   PEBBLES ' + player.pebbles + '   ' + formatClock(world.time), VIEW_WIDTH - ORIGIN_X, 22);

  const floor = ORIGIN_Y + world.grid.height + 4;
  context.fillStyle = 'rgba(6, 9, 15, 0.94)';
  context.fillRect(0, floor, VIEW_WIDTH, VIEW_HEIGHT - floor);
  context.textAlign = 'left';
  context.fillStyle = COLORS.textDim;
  context.fillText('VISIBLE', ORIGIN_X, floor + 14);
  context.strokeStyle = COLORS.textDim;
  context.lineWidth = 1;
  context.strokeRect(ORIGIN_X + 84, floor + 7, 122, 14);
  context.fillStyle = player.exposure > 0.6 ? COLORS.warn : COLORS.calm;
  context.fillRect(ORIGIN_X + 86, floor + 9, Math.round(118 * player.exposure), 10);
  context.fillStyle = COLORS.text;
  const stance = player.hidden ? 'HIDDEN' : player.stance === 'sneak' ? 'SNEAKING' : player.stance === 'run' ? 'RUNNING' : 'WALKING';
  context.fillText(stance, ORIGIN_X + 226, floor + 14);

  context.textAlign = 'right';
  context.fillStyle = COLORS.textDim;
  if (game.message !== '' && game.messageAge < 3.5) {
    context.fillStyle = COLORS.text;
    context.fillText(game.message, VIEW_WIDTH - ORIGIN_X, floor + 14);
  } else {
    context.fillText('WASD move   C sneak   SHIFT run   E hide   CLICK throw a pebble', VIEW_WIDTH - ORIGIN_X, floor + 14);
  }

  if (game.input.aim !== null && player.pebbles > 0 && !player.hidden && game.state === SCREEN.PLAY) {
    const aimX = game.input.aim.x - ORIGIN_X;
    const aimY = game.input.aim.y - ORIGIN_Y;
    const dx = aimX - player.x;
    const dy = aimY - player.y;
    const wanted = Math.hypot(dx, dy) || 1;
    const reach = Math.min(wanted, PLAYER.throwRange);
    const clear = castRay(world.grid, player.x, player.y, dx / wanted, dy / wanted, reach);
    context.setLineDash([4, 6]);
    context.strokeStyle = 'rgba(223, 231, 242, 0.45)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(player.x + ORIGIN_X, player.y + ORIGIN_Y);
    context.lineTo(player.x + ORIGIN_X + (dx / wanted) * clear, player.y + ORIGIN_Y + (dy / wanted) * clear);
    context.stroke();
    context.setLineDash([]);
  }

  if (game.input.touchSeen) {
    for (const button of touchButtons()) {
      context.strokeStyle = COLORS.textDim;
      context.lineWidth = 2;
      context.strokeRect(button.x, button.y, button.w, button.h);
      context.textAlign = 'center';
      context.fillStyle = button.id === 'sneak' && game.input.touchSneak ? COLORS.player : COLORS.text;
      context.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2);
    }
  }
  context.restore();
}

Sable.hud = { alarmLevel, touchButtons, formatClock, drawHud };
