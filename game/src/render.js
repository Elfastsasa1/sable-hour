'use strict';
// Drawing the level. The order matters: floor and furniture, then the darkness, then the cones
// (so a cone stays readable in a dark room), then walls on top to keep their edges crisp, then
// the wardens and the player, who must always be findable.

function renderWorld(context, world) {
  const grid = world.grid;
  context.save();
  context.translate(ORIGIN_X, ORIGIN_Y);
  drawFloor(context, grid);
  drawLampGlow(context, grid);
  drawDarkness(context, world.light, grid.width, grid.height);
  drawVisionCones(context, world);
  drawExitDoor(context, world.items.exit, world.time);
  drawLedgers(context, world.items, world.time);
  drawWalls(context, grid);
  drawCrates(context, grid);
  drawLockers(context, grid, world.player);
  drawPebbles(context, world.items);
  drawNoiseRings(context, world.noises);
  drawParticles(context, world.particles, world.time);
  drawGuards(context, world);
  drawPlayer(context, world.player, world.time);
  context.restore();
}

function drawFloor(context, grid) {
  context.fillStyle = COLORS.floor;
  context.fillRect(0, 0, grid.width, grid.height);
  context.fillStyle = COLORS.floorAlt;
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      if ((c + r) % 2 === 0) context.fillRect(c * TILE, r * TILE, TILE, TILE);
    }
  }
  context.strokeStyle = COLORS.floorLine;
  context.lineWidth = 1;
  context.beginPath();
  for (let c = 0; c <= grid.cols; c += 1) {
    context.moveTo(c * TILE + 0.5, 0);
    context.lineTo(c * TILE + 0.5, grid.height);
  }
  for (let r = 0; r <= grid.rows; r += 1) {
    context.moveTo(0, r * TILE + 0.5);
    context.lineTo(grid.width, r * TILE + 0.5);
  }
  context.stroke();
}

function drawWalls(context, grid) {
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      if (tileAt(grid, c, r) !== TILE_WALL) continue;
      const x = c * TILE;
      const y = r * TILE;
      context.fillStyle = COLORS.wall;
      context.fillRect(x, y, TILE, TILE);
      context.fillStyle = COLORS.wallTop;
      context.fillRect(x, y, TILE, 5);
      context.fillStyle = COLORS.wallEdge;
      context.fillRect(x, y + TILE - 3, TILE, 3);
    }
  }
}

/** A crate: a wooden box with a cross brace, drawn to the full tile so a cone stops exactly at its edge. */
function drawCrates(context, grid) {
  for (const crate of grid.crates) {
    const x = crate.x - TILE / 2 + 1;
    const y = crate.y - TILE / 2 + 1;
    const size = TILE - 2;
    context.fillStyle = 'rgba(0, 0, 0, 0.45)';
    context.fillRect(x + 2, y + 3, size, size);
    context.fillStyle = COLORS.crateDark;
    context.fillRect(x, y, size, size);
    context.fillStyle = COLORS.crate;
    context.fillRect(x + 2, y + 2, size - 4, size - 4);
    context.strokeStyle = COLORS.crateEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 2, y + 2, size - 4, size - 4);
    context.beginPath();
    context.moveTo(x + 3, y + 3);
    context.lineTo(x + size - 3, y + size - 3);
    context.moveTo(x + size - 3, y + 3);
    context.lineTo(x + 3, y + size - 3);
    context.stroke();
  }
}

/** A locker: a steel cabinet with a door seam, a handle and vents, drawn to the full tile. */
function drawLockers(context, grid, player) {
  for (const locker of grid.lockers) {
    const x = locker.x - TILE / 2 + 1;
    const y = locker.y - TILE / 2 + 1;
    const width = TILE - 2;
    const height = TILE - 2;
    context.fillStyle = COLORS.locker;
    context.fillRect(x, y, width, height);
    context.strokeStyle = COLORS.lockerEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    context.beginPath();
    context.moveTo(x + width / 2, y + 2);
    context.lineTo(x + width / 2, y + height - 2);
    context.stroke();
    context.fillStyle = COLORS.lockerEdge;
    for (let slot = 0; slot < 3; slot += 1) context.fillRect(x + 3, y + 5 + slot * 5, 6, 1.5);
    context.fillRect(x + width / 2 + 3, y + height / 2 - 1, 2, 6);
    const near = Math.hypot(locker.x - player.x, locker.y - player.y) < PLAYER.interactRange && !player.hidden;
    const inside = player.hidden && player.hideTile === locker;
    if (near || inside) {
      context.strokeStyle = COLORS.player;
      context.lineWidth = 2;
      context.strokeRect(x - 3, y - 3, width + 6, height + 6);
      context.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
      context.textAlign = 'center';
      context.fillStyle = COLORS.player;
      context.fillText(inside ? 'HIDDEN' : 'E HIDE', locker.x, y - 7);
    }
  }
}

/** Ceiling lamps: a pale pool of light and a small fixture you can see. */
function drawLampGlow(context, grid) {
  for (const lamp of grid.lamps) {
    const glow = context.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, LIGHT.lampRadius * 0.62);
    glow.addColorStop(0, 'rgba(255, 244, 214, 0.26)');
    glow.addColorStop(1, 'rgba(255, 244, 214, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(lamp.x, lamp.y, LIGHT.lampRadius * 0.62, 0, Math.PI * 2);
    context.fill();
  }
  for (const lamp of grid.lamps) {
    context.fillStyle = '#f4ead2';
    context.beginPath();
    context.arc(lamp.x, lamp.y, 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(120, 104, 70, 0.95)';
    context.lineWidth = 2;
    context.stroke();
    context.beginPath();
    context.moveTo(lamp.x - 9, lamp.y);
    context.lineTo(lamp.x + 9, lamp.y);
    context.moveTo(lamp.x, lamp.y - 9);
    context.lineTo(lamp.x, lamp.y + 9);
    context.stroke();
  }
}

/** The service door: a frame, a leaf, a padlock while it is shut, and a label you can read. */
function drawExitDoor(context, door, time) {
  const x = door.x - TILE / 2 + 1;
  const y = door.y - TILE / 2 + 1;
  const size = TILE - 2;
  const tone = door.open ? COLORS.exitOpen : COLORS.exitLocked;
  const pulse = door.open ? 0.35 + 0.25 * Math.sin(time * 4) : 0.22;
  const glow = context.createRadialGradient(door.x, door.y, 4, door.x, door.y, 48);
  glow.addColorStop(0, 'rgba(' + (door.open ? '61, 220, 151' : '138, 64, 64') + ',' + pulse.toFixed(3) + ')');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(door.x, door.y, 48, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#0d131c';
  context.fillRect(x, y, size, size);
  context.strokeStyle = tone;
  context.lineWidth = 3;
  context.strokeRect(x, y, size, size);
  context.strokeStyle = tone;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + 4, y + size - 4);
  context.lineTo(x + size - 4, y + size - 4);
  context.stroke();
  if (door.open) {
    context.fillStyle = tone;
    context.fillRect(door.x - 9, door.y - 3, 18, 6);
  } else {
    context.strokeStyle = tone;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(door.x, door.y - 4, 5, Math.PI, 0);
    context.stroke();
    context.fillStyle = tone;
    context.fillRect(door.x - 7, door.y - 4, 14, 11);
  }
  context.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  context.textAlign = 'center';
  const label = door.open ? 'EXIT OPEN' : 'EXIT LOCKED';
  const width = context.measureText(label).width + 12;
  context.fillStyle = 'rgba(6, 9, 15, 0.85)';
  context.fillRect(door.x - width / 2, y - 20, width, 17);
  context.fillStyle = door.open ? '#8dffc9' : '#ff8f8f';
  context.fillText(label, door.x, y - 11);
}

/** A ledger: a gold book with a pale outline, so it never blends into a lamp or a cone. */
function drawLedgers(context, items, time) {
  for (const ledger of items.ledgers) {
    if (ledger.taken) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + ledger.x);
    const glow = context.createRadialGradient(ledger.x, ledger.y, 2, ledger.x, ledger.y, 30);
    glow.addColorStop(0, 'rgba(255, 209, 102,' + (0.28 + 0.2 * pulse).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(ledger.x, ledger.y, 30, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255, 255, 255,' + (0.35 + 0.35 * pulse).toFixed(3) + ')';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ledger.x, ledger.y, 16 + 3 * pulse, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = '#6b4d10';
    context.fillRect(ledger.x - 10, ledger.y - 12, 20, 24);
    context.fillStyle = COLORS.ledger;
    context.fillRect(ledger.x - 8, ledger.y - 10, 16, 20);
    context.fillStyle = '#6b4d10';
    context.fillRect(ledger.x - 8, ledger.y - 2, 16, 2);
    context.fillRect(ledger.x - 5, ledger.y - 7, 10, 2);
  }
}

/**
 * Each warden's cone, filled from the polygon the vision code casts. What the picture shows is
 * exactly what the detection test uses, so a crate that cuts the cone also hides you.
 */
function drawVisionCones(context, world) {
  for (const guard of world.guards) {
    const points = visionPolygon(world.grid, guard.x, guard.y, guard.heading, guard.halfAngle, guard.viewDist, 96);
    const alerted = guard.state === GUARD_ALERT;
    const wary = guard.state === GUARD_SUSPICIOUS || guard.state === GUARD_SEARCH;
    const tone = alerted ? COLORS.coneAlert : wary ? COLORS.coneSuspicious : COLORS.conePatrol;
    const fill = context.createRadialGradient(guard.x, guard.y, 6, guard.x, guard.y, guard.viewDist);
    fill.addColorStop(0, 'rgba(' + tone + ',0.38)');
    fill.addColorStop(1, 'rgba(' + tone + ',0.10)');
    context.beginPath();
    context.moveTo(guard.x, guard.y);
    for (const point of points) context.lineTo(point.x, point.y);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = 'rgba(' + tone + ',0.55)';
    context.lineWidth = 1.5;
    context.stroke();
  }
}

function drawNoiseRings(context, field) {
  for (const ring of field.rings) {
    const reach = ring.radius > 0 ? ring.radius : NOISE.guardStep;
    const progress = ring.age / ring.life;
    const radius = reach * (0.2 + 0.8 * progress);
    const alpha = (1 - progress) * (ring.kind === 'guard' ? 0.4 : 0.65);
    const tone = ring.kind === 'pebble' ? '255, 222, 150' : '190, 210, 235';
    context.strokeStyle = 'rgba(' + tone + ',' + alpha.toFixed(3) + ')';
    context.lineWidth = ring.kind === 'guard' ? 1 : 2;
    context.beginPath();
    context.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
    context.stroke();
  }
}

function drawPebbles(context, items) {
  for (const pebble of items.pebbles) {
    const progress = Math.min(1, pebble.age / pebble.flight);
    const x = pebble.fromX + (pebble.toX - pebble.fromX) * progress;
    const y = pebble.fromY + (pebble.toY - pebble.fromY) * progress - Math.sin(progress * Math.PI) * 14;
    context.fillStyle = '#dfe7f2';
    context.beginPath();
    context.arc(x, y, 3, 0, Math.PI * 2);
    context.fill();
  }
}

/** A warden: shoulders across the way it faces, a head, a cap brim, and a ring that fills as it grows sure. */
function drawGuards(context, world) {
  for (const guard of world.guards) {
    const lantern = context.createRadialGradient(guard.x, guard.y, 2, guard.x, guard.y, 26);
    lantern.addColorStop(0, 'rgba(255, 236, 190, 0.5)');
    lantern.addColorStop(1, 'rgba(255, 236, 190, 0)');
    context.fillStyle = lantern;
    context.beginPath();
    context.arc(guard.x, guard.y, 26, 0, Math.PI * 2);
    context.fill();
    if (guard.awareness > 0.02) {
      context.strokeStyle = guard.state === GUARD_ALERT ? COLORS.alarm : COLORS.warn;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(guard.x, guard.y, GUARD.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * guard.awareness);
      context.stroke();
    }
    context.save();
    context.translate(guard.x, guard.y);
    context.rotate(guard.heading);
    context.fillStyle = COLORS.guardDark;
    context.beginPath();
    context.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = COLORS.guard;
    context.beginPath();
    context.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = COLORS.guardAccent;
    context.fillRect(-3, -11, 5, 22);
    context.fillStyle = COLORS.guardDark;
    context.beginPath();
    context.arc(3, 0, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(3, 0, 5.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = COLORS.guardDark;
    context.fillRect(6, -4, 6, 8);
    context.restore();
    if (guard.state === GUARD_ALERT || guard.state === GUARD_SUSPICIOUS || guard.state === GUARD_SEARCH) {
      context.font = 'bold 22px ui-monospace, Menlo, Consolas, monospace';
      context.textAlign = 'center';
      context.fillStyle = guard.state === GUARD_ALERT ? COLORS.alarm : COLORS.warn;
      context.fillText(guard.state === GUARD_ALERT ? '!' : '?', guard.x, guard.y - GUARD.radius - 12);
    }
  }
}

/** The intruder: a hooded figure with a bright ring that shows how much of them the light has. */
function drawPlayer(context, player, time) {
  if (player.hidden) return;
  const radius = player.stance === 'sneak' ? 8 : 10;
  const halo = context.createRadialGradient(player.x, player.y, 2, player.x, player.y, 32);
  halo.addColorStop(0, 'rgba(125, 249, 255, 0.35)');
  halo.addColorStop(1, 'rgba(125, 249, 255, 0)');
  context.fillStyle = halo;
  context.beginPath();
  context.arc(player.x, player.y, 32, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(125, 249, 255, ' + (0.2 + 0.7 * player.exposure).toFixed(3) + ')';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(player.x, player.y, radius + 7, 0, Math.PI * 2);
  context.stroke();
  context.save();
  context.translate(player.x, player.y);
  context.rotate(player.facing);
  context.fillStyle = COLORS.playerDark;
  context.beginPath();
  context.moveTo(radius + 5, 0);
  context.lineTo(-radius, radius + 2);
  context.lineTo(-radius + 3, 0);
  context.lineTo(-radius, -radius - 2);
  context.closePath();
  context.fill();
  context.fillStyle = COLORS.player;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = COLORS.playerDark;
  context.beginPath();
  context.moveTo(radius + 2, 0);
  context.lineTo(2, 4);
  context.lineTo(2, -4);
  context.closePath();
  context.fill();
  context.restore();
}

Sable.render = { renderWorld };
