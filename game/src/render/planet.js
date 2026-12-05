// Drawing a world: a lit sphere, its cloud bands or craters, an atmospheric rim and optional
// rings. The same routine paints the tiny map dots and the giant cover planet, so every world
// reads as one place wherever it appears.
import { PALETTE } from '../config.js';
import { mulberry32, TAU } from '../math.js';

const LIGHT = { x: -0.42, y: -0.55 };

function featuresFor(body) {
  if (body._features) return body._features;
  const random = mulberry32(body.seed * 131 + 7);
  const features = { craters: [], bands: [], spots: [], cracks: [] };
  if (body.kind === 'rock' || body.kind === 'volcanic') {
    for (let i = 0; i < 22; i += 1) {
      features.craters.push({ x: (random() * 2 - 1) * 0.78, y: (random() * 2 - 1) * 0.78, r: 0.035 + random() * 0.12, a: 0.08 + random() * 0.18 });
    }
    for (let i = 0; i < 14; i += 1) {
      features.cracks.push({ x: (random() * 2 - 1) * 0.8, y: (random() * 2 - 1) * 0.8, len: 0.15 + random() * 0.4, turn: random() * TAU });
    }
  } else {
    for (let i = 0; i < 9; i += 1) {
      features.bands.push({ y: -0.82 + i * 0.2, h: 0.05 + random() * 0.11, a: 0.07 + random() * 0.10, drift: random() * 2 });
    }
    for (let i = 0; i < 8; i += 1) {
      features.spots.push({ x: (random() * 2 - 1) * 0.7, y: (random() * 2 - 1) * 0.7, rx: 0.08 + random() * 0.2, ry: 0.03 + random() * 0.08, a: 0.05 + random() * 0.08 });
    }
  }
  body._features = features;
  return features;
}

function ellipse(context, x, y, rx, ry) {
  context.beginPath();
  context.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
}

/** Paint a body at (0,0) in the current transform; `radius` is in the same units. */
export function drawPlanet(context, body, time, options = {}) {
  const radius = options.radius ?? body.radius;
  const detailed = options.detailed !== false;
  const light = options.light ?? LIGHT;
  const features = featuresFor(body);
  const tint = body.tint ?? '#a9b8c5';

  context.save();
  if (body.ring) drawRing(context, body, radius, false);
  // Atmospheric halo.
  if (body.atmosphere) {
    const halo = context.createRadialGradient(0, 0, radius * 0.82, 0, 0, radius * 1.24);
    halo.addColorStop(0, body.atmosphere + '00');
    halo.addColorStop(0.7, body.atmosphere + '18');
    halo.addColorStop(1, body.atmosphere + '00');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(0, 0, radius * 1.24, 0, TAU);
    context.fill();
  }

  // The sphere, lit from the upper-left.
  const base = context.createRadialGradient(-radius * 0.38, -radius * 0.42, radius * 0.05, 0, 0, radius);
  base.addColorStop(0, lighten(tint, 36));
  base.addColorStop(0.42, tint);
  base.addColorStop(0.82, darken(tint, 38));
  base.addColorStop(1, darken(tint, 68));
  context.fillStyle = base;
  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.fill();

  context.save();
  context.beginPath();
  context.arc(0, 0, radius - 0.5, 0, TAU);
  context.clip();

  if (body.kind === 'gas' || body.kind === 'ice' || body.kind === 'ocean') {
    for (const band of features.bands) {
      const y = band.y * radius;
      context.globalAlpha = band.a;
      context.fillStyle = band.drift > 1 ? lighten(tint, 22) : darken(tint, 30);
      ellipse(context, 0, y, radius * 1.1, radius * band.h);
      context.fill();
    }
    for (const spot of features.spots) {
      context.globalAlpha = spot.a;
      context.fillStyle = darken(tint, 22);
      ellipse(context, spot.x * radius, spot.y * radius, spot.rx * radius, spot.ry * radius);
      context.fill();
    }
    if (body.kind === 'ocean') {
      context.globalAlpha = 0.18;
      context.fillStyle = '#b9f4d5';
      for (let i = 0; i < 7; i += 1) {
        const a = i * 1.9;
        ellipse(context, Math.cos(a) * radius * 0.45, Math.sin(a * 0.7) * radius * 0.55, radius * 0.16, radius * 0.05);
        context.fill();
      }
    }
    if (body.kind === 'ice') {
      context.globalAlpha = 0.22;
      context.strokeStyle = '#f0ffff';
      context.lineWidth = 0.8;
      for (let i = 0; i < 8; i += 1) {
        const a = i * 0.9;
        context.beginPath();
        context.moveTo(Math.cos(a) * radius * 0.2, Math.sin(a) * radius * 0.2);
        context.quadraticCurveTo(Math.cos(a + 0.7) * radius * 0.7, Math.sin(a + 0.7) * radius * 0.7, Math.cos(a + 0.2) * radius, Math.sin(a + 0.2) * radius);
        context.stroke();
      }
    }
  } else if (body.kind === 'rock' || body.kind === 'volcanic') {
    for (const crater of features.craters) {
      context.globalAlpha = crater.a;
      context.fillStyle = darken(tint, 36);
      ellipse(context, crater.x * radius, crater.y * radius, crater.r * radius, crater.r * radius * 0.72);
      context.fill();
      context.globalAlpha = crater.a * 0.8;
      context.fillStyle = lighten(tint, 18);
      ellipse(context, crater.x * radius - crater.r * radius * 0.18, crater.y * radius - crater.r * radius * 0.18, crater.r * radius * 0.6, crater.r * radius * 0.4);
      context.fill();
    }
    if (body.kind === 'volcanic') {
      for (const crack of features.cracks) {
        context.globalAlpha = 0.35;
        context.strokeStyle = '#ff8d4e';
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(crack.x * radius, crack.y * radius);
        context.lineTo(crack.x * radius + Math.cos(crack.turn) * crack.len * radius, crack.y * radius + Math.sin(crack.turn) * crack.len * radius);
        context.stroke();
      }
    }
  } else if (body.kind === 'relic' || body.kind === 'gate') {
    context.globalAlpha = 0.5;
    context.strokeStyle = body.kind === 'gate' ? PALETTE.teal : PALETTE.violet;
    context.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.arc(0, 0, radius * (0.35 + i * 0.16), i * 0.5, i * 0.5 + 2.4);
      context.stroke();
    }
  }

  // Terminator: the side away from the light sinks into shadow.
  const shade = context.createRadialGradient(light.x * radius, light.y * radius, radius * 0.35, 0, 0, radius * 1.12);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.62, 'rgba(0,0,0,0.10)');
  shade.addColorStop(1, 'rgba(0,2,8,0.72)');
  context.globalAlpha = 1;
  context.fillStyle = shade;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();

  if (body.ring) drawRing(context, body, radius, true);

  // The survey grid: latitude/longitude arcs and a sweep line, only when asked.
  if (detailed && options.scan !== undefined && options.scan > 0) {
    context.save();
    context.beginPath();
    context.arc(0, 0, radius * 1.01, 0, TAU);
    context.clip();
    context.strokeStyle = `rgba(143,245,255,${0.10 + options.scan * 0.16})`;
    context.lineWidth = 0.8;
    for (let i = 1; i < 5; i += 1) {
      ellipse(context, 0, 0, radius * (i / 5), radius);
      context.stroke();
      ellipse(context, 0, 0, radius, radius * (i / 5));
      context.stroke();
    }
    const sweep = (time * 0.45) % 1;
    context.strokeStyle = `rgba(143,245,255,${0.35 * options.scan})`;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-radius + sweep * radius * 2, -radius);
    context.lineTo(-radius + sweep * radius * 2, radius);
    context.stroke();
    context.restore();
  }

  // A tiny specular glint.
  context.globalAlpha = 0.5;
  context.fillStyle = 'rgba(255,255,255,0.45)';
  ellipse(context, light.x * radius * 0.62, light.y * radius * 0.62, radius * 0.055, radius * 0.03);
  context.fill();
  context.globalAlpha = 1;
  context.restore();
}

function drawRing(context, body, radius, front) {
  context.save();
  context.rotate(body.kind === 'gas' ? -0.20 : 0.38);
  context.scale(1, 0.30);
  const inner = radius * 1.28;
  const outer = radius * 1.92;
  const gradient = context.createRadialGradient(0, 0, inner, 0, 0, outer);
  gradient.addColorStop(0, 'rgba(255,235,204,0)');
  gradient.addColorStop(0.16, 'rgba(255,235,204,0.34)');
  gradient.addColorStop(0.40, 'rgba(205,222,230,0.13)');
  gradient.addColorStop(0.58, 'rgba(255,238,210,0.30)');
  gradient.addColorStop(0.80, 'rgba(160,190,208,0.07)');
  gradient.addColorStop(1, 'rgba(255,235,204,0)');
  context.strokeStyle = gradient;
  context.lineWidth = outer - inner;
  context.beginPath();
  // The top half of the ellipse passes behind the sphere, the bottom half in front.
  context.arc(0, 0, (inner + outer) / 2, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  context.stroke();
  context.restore();
}

function parseColour(hex) {
  const value = hex.replace('#', '');
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

export function lighten(hex, amount) {
  const { r, g, b } = parseColour(hex);
  return `rgb(${Math.min(255, r + amount)},${Math.min(255, g + amount)},${Math.min(255, b + amount)})`;
}

export function darken(hex, amount) {
  const { r, g, b } = parseColour(hex);
  return `rgb(${Math.max(0, r - amount)},${Math.max(0, g - amount)},${Math.max(0, b - amount)})`;
}

export { ellipse };
