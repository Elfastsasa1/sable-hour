'use strict';
// Sound made in the world. A ring is drawn where it was made and it carries as far as its
// radius, so a warden inside that radius hears it. A warden's own footfall is a ring too small
// to hear: it only shows you where the footsteps come from.

function createNoiseField() {
  return { rings: [], fresh: [] };
}

/**
 * @param kind 'step' for the player's feet, 'pebble' for a thrown stone, 'guard' for a warden's footfall
 */
function makeNoise(field, x, y, radius, kind) {
  const life = kind === 'pebble' ? 1.1 : 0.6;
  field.rings.push({ x, y, radius, kind, age: 0, life });
  if (radius > 0 && kind !== 'guard') field.fresh.push({ x, y, radius, kind });
}

/** Age the rings and forget the sounds the wardens have already had their chance to hear. */
function stepNoises(field, dt) {
  for (const ring of field.rings) ring.age += dt;
  field.rings = field.rings.filter((ring) => ring.age < ring.life);
  field.fresh = [];
}

Sable.noise = { createNoiseField, makeNoise, stepNoises };
