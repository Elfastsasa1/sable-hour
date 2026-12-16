'use strict';
// Small moving things: dust that hangs in the lamp light, a puff under a footstep, a scatter of
// gold when a ledger is taken, a splash of grit where a pebble lands.

function createParticles(grid, random) {
  const motes = [];
  for (const lamp of grid.lamps) {
    for (let index = 0; index < 9; index += 1) {
      const angle = random.range(0, Math.PI * 2);
      const reach = random.range(8, LIGHT.lampRadius * 0.55);
      motes.push({
        x: lamp.x + Math.cos(angle) * reach,
        y: lamp.y + Math.sin(angle) * reach,
        vx: random.range(-5, 5),
        vy: random.range(-4, 4),
        size: random.range(0.8, 1.8),
        phase: random.range(0, Math.PI * 2),
      });
    }
  }
  return { motes, sparks: [] };
}

function spawnStepDust(particles, x, y, stance) {
  const count = stance === 'run' ? 3 : 1;
  for (let index = 0; index < count; index += 1) {
    // The angle walks on a golden step from the number of sparks already flying, so the puffs
    // scatter differently every time without ever asking the browser for a random number.
    const angle = (particles.sparks.length + index) * 2.399;
    particles.sparks.push({
      x, y,
      vx: Math.cos(angle) * 16,
      vy: Math.sin(angle) * 16,
      life: 0.35, age: 0, size: 1.6, color: '180, 196, 220',
    });
  }
}

function spawnPuff(particles, x, y, color, count) {
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count;
    particles.sparks.push({
      x, y,
      vx: Math.cos(angle) * 46,
      vy: Math.sin(angle) * 46,
      life: 0.5, age: 0, size: 2, color,
    });
  }
}

function stepParticles(particles, dt, time) {
  for (const mote of particles.motes) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.phase += dt * 1.4;
  }
  for (const spark of particles.sparks) {
    spark.age += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.9;
    spark.vy *= 0.9;
  }
  particles.sparks = particles.sparks.filter((spark) => spark.age < spark.life);
}

function drawParticles(context, particles, time) {
  context.save();
  for (const mote of particles.motes) {
    const twinkle = 0.25 + 0.2 * Math.sin(mote.phase);
    context.fillStyle = 'rgba(255, 226, 170,' + twinkle.toFixed(3) + ')';
    context.fillRect(mote.x - mote.size / 2, mote.y - mote.size / 2, mote.size, mote.size);
  }
  for (const spark of particles.sparks) {
    const fade = 1 - spark.age / spark.life;
    context.fillStyle = 'rgba(' + spark.color + ',' + (fade * 0.7).toFixed(3) + ')';
    context.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  context.restore();
}

Sable.particles = { createParticles, spawnStepDust, spawnPuff, stepParticles, drawParticles };
