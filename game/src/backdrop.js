// The layered backdrop: distant nebulae, three depths of stars and a faint dust lane. All of it
// is generated once from a fixed seed, so the same sector always looks the same.
import { SECTOR, PALETTE } from './config.js';
import { mulberry32 } from './math.js';

export function createBackdrop() {
  const random = mulberry32(7741);
  const layers = [];
  const specs = [
    { count: 420, size: [0.5, 1.1], alpha: [0.16, 0.42], parallax: 0.18 },
    { count: 220, size: [0.8, 1.8], alpha: [0.25, 0.65], parallax: 0.36 },
    { count: 70, size: [1.2, 2.6], alpha: [0.5, 0.95], parallax: 0.62 },
  ];
  for (const spec of specs) {
    const stars = [];
    for (let i = 0; i < spec.count; i += 1) {
      stars.push({
        x: random() * SECTOR.width,
        y: random() * SECTOR.height,
        r: spec.size[0] + random() * (spec.size[1] - spec.size[0]),
        a: spec.alpha[0] + random() * (spec.alpha[1] - spec.alpha[0]),
        tint: random() < 0.16 ? PALETTE.amber : random() < 0.22 ? PALETTE.violet : '#dcefff',
        twinkle: random() * Math.PI * 2,
      });
    }
    layers.push({ ...spec, stars });
  }
  const nebulae = [
    { x: 0.18, y: 0.24, r: 0.52, colour: 'rgba(55,120,210,0.18)' },
    { x: 0.82, y: 0.18, r: 0.44, colour: 'rgba(150,70,190,0.16)' },
    { x: 0.68, y: 0.82, r: 0.58, colour: 'rgba(30,150,170,0.14)' },
    { x: 0.35, y: 0.74, r: 0.38, colour: 'rgba(220,80,120,0.10)' },
  ];
  return { layers, nebulae };
}

export function drawBackdrop(context, backdrop, camera, time, options = {}) {
  const width = options.width ?? 1280;
  const height = options.height ?? 720;
  const zoom = options.zoom ?? camera.zoom ?? 1;
  const parallax = options.parallax ?? 1;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#02050c');
  sky.addColorStop(0.54, '#071120');
  sky.addColorStop(1, '#0b1826');
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  for (const cloud of backdrop.nebulae) {
    const cx = width * cloud.x - camera.x * 0.04 * parallax;
    const cy = height * cloud.y - camera.y * 0.04 * parallax;
    const radius = Math.max(width, height) * cloud.r;
    const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, cloud.colour);
    gradient.addColorStop(0.55, cloud.colour.replace(/[\d.]+\)$/, '0.05)'));
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  for (const layer of backdrop.layers) {
    const factor = layer.parallax * parallax;
    const offsetX = camera.x * factor * zoom;
    const offsetY = camera.y * factor * zoom;
    for (const star of layer.stars) {
      let x = (star.x - offsetX) % SECTOR.width;
      let y = (star.y - offsetY) % SECTOR.height;
      if (x < 0) x += SECTOR.width;
      if (y < 0) y += SECTOR.height;
      const sx = (x / SECTOR.width) * width;
      const sy = (y / SECTOR.height) * height;
      const shimmer = 0.72 + 0.28 * Math.sin(time * 0.7 + star.twinkle);
      context.globalAlpha = star.a * shimmer;
      context.fillStyle = star.tint;
      context.beginPath();
      context.arc(sx, sy, star.r, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.globalAlpha = 1;
}
