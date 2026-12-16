'use strict';
// The screens that sit over the level: the title, a floor cleared, a capture, the way out.

function veil(context, strength) {
  context.fillStyle = 'rgba(4, 7, 12, ' + strength + ')';
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function panel(context, x, y, width, height) {
  context.fillStyle = 'rgba(10, 15, 24, 0.92)';
  context.fillRect(x, y, width, height);
  context.strokeStyle = 'rgba(125, 249, 255, 0.35)';
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
}

function centered(context, text, y, size, color) {
  context.font = 'bold ' + size + 'px ui-monospace, Menlo, Consolas, monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(text, VIEW_WIDTH / 2, y);
}

/** A floor's verdict: never seen, seen once, or heard all the way down the hall. */
function rateFloor(world) {
  if (world.stats.alarms === 0) return 'GHOST';
  if (world.stats.alarms <= 2) return 'SHADOW';
  return 'LOUD';
}

function drawTitleScreen(context, game) {
  veil(context, 0.72);
  panel(context, 190, 96, 900, 528);
  centered(context, 'SABLE HOUR', 168, 62, COLORS.player);
  centered(context, 'a stealth game of shadows and patrols', 214, 18, COLORS.textDim);
  context.font = '16px ui-monospace, Menlo, Consolas, monospace';
  context.textAlign = 'left';
  context.fillStyle = COLORS.text;
  const lines = [
    'Three floors of the Sable Archive. Take every ledger, reach the service door unseen.',
    '',
    'WASD or arrows   move            C or CTRL   sneak (quiet, harder to see)',
    'SHIFT            run (loud)      E or SPACE  climb into a locker / climb out',
    'CLICK or Q       throw a pebble  R           start the floor again',
    'M                mute            ENTER       begin / continue',
    '',
    'Light shows you. Shadow hides you. A cone that touches you fills the ring over the',
    'warden\'s head; break its line of sight before the ring closes and it will only come',
    'to look. A pebble thrown past a warden pulls it away from its route.',
  ];
  let y = 268;
  for (const line of lines) {
    context.fillStyle = line.startsWith('WASD') || line.startsWith('SHIFT') || line.startsWith('CLICK') || line.startsWith('M ') ? COLORS.text : COLORS.textDim;
    context.fillText(line, 244, y);
    y += 26;
  }
  centered(context, 'PRESS ENTER OR CLICK TO BEGIN', 566, 20, COLORS.ledger);
  context.font = '13px ui-monospace, Menlo, Consolas, monospace';
  context.fillStyle = COLORS.textDim;
  const names = LEVELS.map((level, index) => (index + 1) + ' ' + level.name).join('    ');
  centered(context, names, 598, 13, COLORS.textDim);
}

function drawCompleteScreen(context, world, game) {
  veil(context, 0.7);
  panel(context, 340, 190, 600, 340);
  centered(context, 'FLOOR CLEARED', 250, 40, COLORS.calm);
  centered(context, world.level.name.toUpperCase(), 292, 16, COLORS.textDim);
  centered(context, 'time ' + formatClock(world.time) + '   alarms ' + world.stats.alarms + '   rating ' + rateFloor(world), 348, 20, COLORS.text);
  centered(context, 'ENTER  next floor', 420, 18, COLORS.ledger);
  centered(context, 'R  play this floor again', 456, 15, COLORS.textDim);
}

function drawCaughtScreen(context, world, game) {
  veil(context, 0.74);
  panel(context, 340, 210, 600, 300);
  centered(context, 'CAUGHT', 280, 46, COLORS.alarm);
  centered(context, 'A warden has you by the collar.', 330, 17, COLORS.text);
  centered(context, 'ENTER or R  try this floor again', 400, 18, COLORS.ledger);
}

function drawVictoryScreen(context, game) {
  veil(context, 0.76);
  panel(context, 300, 170, 680, 380);
  centered(context, 'OUT UNSEEN', 240, 46, COLORS.player);
  centered(context, 'Every ledger is out of the Sable Archive.', 288, 17, COLORS.text);
  centered(context, 'time ' + formatClock(game.totals.time) + '   alarms ' + game.totals.alarms, 344, 20, COLORS.text);
  centered(context, 'rating ' + (game.totals.alarms === 0 ? 'GHOST' : game.totals.alarms <= 4 ? 'SHADOW' : 'LOUD'), 384, 20, COLORS.ledger);
  centered(context, 'ENTER  play again', 460, 18, COLORS.textDim);
}

Sable.screens = { drawTitleScreen, drawCompleteScreen, drawCaughtScreen, drawVictoryScreen, rateFloor };
