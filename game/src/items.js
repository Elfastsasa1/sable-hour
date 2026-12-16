'use strict';
// What the player came for and what they can throw: the ledgers, the pebbles, the service door.

function createItems(grid) {
  return {
    ledgers: grid.ledgers.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    pebbles: [],
    exit: { x: grid.exit.x, y: grid.exit.y, open: false },
  };
}

/**
 * Throw a stone from the player toward a point. It stops at the first thing in the way and at
 * the throw's reach, and it lands with a noise the wardens will walk over to investigate.
 */
function throwPebble(world, player, targetX, targetY) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const wanted = Math.hypot(dx, dy) || 1;
  const reach = Math.min(wanted, PLAYER.throwRange);
  const ux = dx / wanted;
  const uy = dy / wanted;
  const clear = Math.max(10, castRay(world.grid, player.x, player.y, ux, uy, reach) - 8);
  world.items.pebbles.push({
    fromX: player.x,
    fromY: player.y,
    toX: player.x + ux * clear,
    toY: player.y + uy * clear,
    age: 0,
    flight: 0.25 + clear / 800,
    landed: false,
  });
  world.events.push({ type: 'throw', x: player.x, y: player.y });
}

function updateItems(world, dt) {
  const items = world.items;
  const player = world.player;
  if (!player.hidden) {
    for (const ledger of items.ledgers) {
      if (ledger.taken) continue;
      if (Math.hypot(ledger.x - player.x, ledger.y - player.y) > 20) continue;
      ledger.taken = true;
      world.stats.ledgers += 1;
      world.events.push({ type: 'ledger', x: ledger.x, y: ledger.y });
      spawnPuff(world.particles, ledger.x, ledger.y, '255, 209, 102', 10);
    }
  }
  const missing = items.ledgers.some((ledger) => !ledger.taken);
  if (!missing && !items.exit.open) {
    items.exit.open = true;
    world.events.push({ type: 'exitopen' });
  }
  for (const pebble of items.pebbles) {
    pebble.age += dt;
    if (!pebble.landed && pebble.age >= pebble.flight) {
      pebble.landed = true;
      makeNoise(world.noises, pebble.toX, pebble.toY, NOISE.pebble, 'pebble');
      spawnPuff(world.particles, pebble.toX, pebble.toY, '200, 210, 225', 8);
      world.events.push({ type: 'pebble', x: pebble.toX, y: pebble.toY });
    }
  }
  items.pebbles = items.pebbles.filter((pebble) => pebble.age < pebble.flight + 0.9);
  if (items.exit.open && !player.hidden && Math.hypot(items.exit.x - player.x, items.exit.y - player.y) < 24) {
    world.events.push({ type: 'exit' });
  }
}

Sable.items = { createItems, throwPebble, updateItems };
