// Lightweight particle effects: engine exhaust, dust, scan rings and discovery sparks. They live
// in world coordinates and are updated with the same fixed step as everything else.
import { TAU } from '../math.js';

export function createEffects() {
  return { particles: [], rings: [], flash: 0 };
}

export function emitThrust(effects, ship) {
  const noseX = ship.x - Math.cos(ship.angle) * 20;
  const noseY = ship.y - Math.sin(ship.angle) * 20;
  const spread = (Math.random() - 0.5) * 0.5;
  const speed = 80 + Math.random() * 150;
  effects.particles.push({
    x: noseX + Math.cos(ship.angle + Math.PI / 2) * (Math.random() - 0.5) * 9,
    y: noseY + Math.sin(ship.angle + Math.PI / 2) * (Math.random() - 0.5) * 9,
    vx: Math.cos(ship.angle + Math.PI + spread) * speed + ship.vx * 0.3,
    vy: Math.sin(ship.angle + Math.PI + spread) * speed + ship.vy * 0.3,
    life: 0.4 + Math.random() * 0.35,
    max: 0.75,
    size: 1.4 + Math.random() * 3.2,
    hot: Math.random() > 0.35,
  });
}

export function emitScanRing(effects, x, y, colour = '143,245,255') {
  effects.rings.push({ x, y, radius: 8, max: 90, life: 1, colour });
}

export function emitDiscovery(effects, x, y) {
  for (let i = 0; i < 30; i += 1) {
    const angle = Math.random() * TAU;
    const speed = 40 + Math.random() * 210;
    effects.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.7 + Math.random() * 0.7, max: 1.4, size: 1 + Math.random() * 2.2, hot: true,
    });
  }
  effects.flash = 0.5;
}

export function updateEffects(effects, dt) {
  effects.flash = Math.max(0, effects.flash - dt * 1.4);
  for (let i = effects.particles.length - 1; i >= 0; i -= 1) {
    const p = effects.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.92, dt * 60);
    p.vy *= Math.pow(0.92, dt * 60);
    p.life -= dt;
    if (p.life <= 0) effects.particles.splice(i, 1);
  }
  for (let i = effects.rings.length - 1; i >= 0; i -= 1) {
    const ring = effects.rings[i];
    ring.radius += dt * 120;
    ring.life -= dt;
    if (ring.life <= 0) effects.rings.splice(i, 1);
  }
}

export function drawEffects(context, effects) {
  for (const p of effects.particles) {
    const alpha = Math.max(0, p.life / p.max);
    context.globalAlpha = alpha * 0.9;
    context.fillStyle = p.hot ? '#ffe4ad' : '#7ac9d8';
    context.beginPath();
    context.arc(p.x, p.y, p.size * (0.6 + alpha * 0.6), 0, TAU);
    context.fill();
  }
  for (const ring of effects.rings) {
    context.globalAlpha = Math.max(0, ring.life) * 0.7;
    context.strokeStyle = `rgba(${ring.colour},0.8)`;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ring.x, ring.y, ring.radius, 0, TAU);
    context.stroke();
  }
  context.globalAlpha = 1;
}
