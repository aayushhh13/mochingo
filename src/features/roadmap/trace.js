/* Checks a traced character against the shape it was traced over. */

const STEP = 7; // look at every 7th pixel, which is plenty and fast
const COVERED = 0.62; // share of the shape that has ink on it
const OUTSIDE = 0.3; // share of the ink that may miss the shape

/** cells: { shape, near, ink } booleans, where `near` is the shape with a margin. */
export function judge(cells) {
  let shape = 0;
  let covered = 0;
  let ink = 0;
  let outside = 0;
  for (const c of cells) {
    if (c.shape) shape++;
    if (c.shape && c.ink) covered++;
    if (c.ink) ink++;
    if (c.ink && !c.near) outside++;
  }
  if (ink && outside / ink > OUTSIDE) return 'messy';
  return shape && covered / shape >= COVERED ? 'good' : 'more';
}

/** `drawShape` paints the character on a 2D context. */
export function traceResult(inkCanvas, drawShape, size) {
  const alpha = (paint) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true });
    paint(g);
    return g.getImageData(0, 0, size, size).data;
  };
  const shape = alpha(drawShape);
  const near = alpha((g) => {
    // The same shape drawn a few times with small shifts makes a margin around it
    for (let a = 0; a < 8; a++) {
      g.save();
      g.translate(Math.cos((a * Math.PI) / 4) * 26, Math.sin((a * Math.PI) / 4) * 26);
      drawShape(g);
      g.restore();
    }
    drawShape(g);
  });
  const ink = inkCanvas.getContext('2d').getImageData(0, 0, size, size).data;
  const cells = [];
  for (let y = 0; y < size; y += STEP) {
    for (let x = 0; x < size; x += STEP) {
      const p = (y * size + x) * 4 + 3;
      cells.push({ shape: shape[p] > 100, near: near[p] > 100, ink: ink[p] > 100 });
    }
  }
  return judge(cells);
}
