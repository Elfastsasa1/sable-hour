'use strict';
// Lamps and shadow. Each level gets one light field, sampled once when the level loads: it tells
// the player how exposed they are and it is drawn as the darkness over the floor.

/**
 * Light at every cell of a coarse lattice, from the lamps that can see that cell. A crate or a
 * wall between a lamp and a cell leaves the cell dark, which is what makes cover read as cover.
 */
function buildLightField(grid) {
  const cell = LIGHT.cell;
  const cols = Math.ceil(grid.width / cell);
  const rows = Math.ceil(grid.height / cell);
  const values = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * cell + cell / 2;
      const y = r * cell + cell / 2;
      let light = LIGHT.ambient;
      for (const lamp of grid.lamps) {
        const gap = Math.hypot(lamp.x - x, lamp.y - y);
        if (gap > LIGHT.lampRadius) continue;
        if (!lineOfSight(grid, lamp.x, lamp.y, x, y)) continue;
        const strength = Math.min(1, 1.18 - gap / LIGHT.lampRadius);
        if (strength > light) light = strength;
      }
      values[r * cols + c] = light;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const context = canvas.getContext('2d');
  const image = context.createImageData(cols, rows);
  for (let index = 0; index < values.length; index += 1) {
    const shade = (1 - values[index]) * LIGHT.darkness;
    image.data[index * 4] = 4;
    image.data[index * 4 + 1] = 7;
    image.data[index * 4 + 2] = 13;
    image.data[index * 4 + 3] = Math.round(shade * 255);
  }
  context.putImageData(image, 0, 0);
  return { cell, cols, rows, values, canvas };
}

/** The light at a point, blended from the four cells around it so shadow edges stay soft. */
function lightAt(field, x, y) {
  const fx = Math.min(field.cols - 1, Math.max(0, x / field.cell - 0.5));
  const fy = Math.min(field.rows - 1, Math.max(0, y / field.cell - 0.5));
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fy);
  const c1 = Math.min(field.cols - 1, c0 + 1);
  const r1 = Math.min(field.rows - 1, r0 + 1);
  const tx = fx - c0;
  const ty = fy - r0;
  const top = field.values[r0 * field.cols + c0] * (1 - tx) + field.values[r0 * field.cols + c1] * tx;
  const bottom = field.values[r1 * field.cols + c0] * (1 - tx) + field.values[r1 * field.cols + c1] * tx;
  return top * (1 - ty) + bottom * ty;
}

/** Lay the darkness over the level, stretched from the lattice so the shadow edges are smooth. */
function drawDarkness(context, field, width, height) {
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(field.canvas, 0, 0, width, height);
  context.restore();
}

Sable.lighting = { buildLightField, lightAt, drawDarkness };
