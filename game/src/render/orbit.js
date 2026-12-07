// The orbit view: the star, the station, every world, the Kestrel and its scan beam. World
// coordinates go through one camera transform; labels and the scan reticle are drawn on top.
import { PALETTE, SCAN } from '../config.js';
import { TAU } from '../math.js';
import { drawPlanet, ellipse } from './planet.js';
import { drawEffects } from './effects.js';
import { drawAnalysis } from './analysis.js';

export function drawOrbit(context, world, camera, time, options = {}) {
  const { system, ship, effects } = world;
  const width = options.width ?? 1280;
  const height = options.height ?? 720;
  const zoom = camera.zoom;
  const shakeX = (Math.random() - 0.5) * (camera.shake ?? 0);
  const shakeY = (Math.random() - 0.5) * (camera.shake ?? 0);

  context.save();
  context.translate(width / 2 - camera.x * zoom + shakeX, height / 2 - camera.y * zoom + shakeY);
  context.scale(zoom, zoom);

  drawStar(context, system.star, time);
  drawAsteroids(context, system.asteroids, time);
  drawStation(context, system.station, time);

  context.save();
  context.strokeStyle = 'rgba(111,231,216,0.10)';
  context.lineWidth = 1;
  context.setLineDash([2, 9]);
  for (const body of system.bodies) {
    if (body.minor || !body.ring) continue;
    context.beginPath();
    context.ellipse(body.x, body.y, body.radius * 1.8, body.radius * 0.78, -0.18, 0, TAU);
    context.stroke();
  }
  context.setLineDash([]);
  context.restore();

  for (const body of system.bodies) {
    context.save();
    context.translate(body.x, body.y);
    drawPlanet(context, body, time, {
      radius: body.radius,
      scan: ship.scanning === body ? ship.scanProgress : 0,
      ringBehind: false,
    });
    context.restore();
  }

  drawEffects(context, effects);
  if (ship.scanning) drawScanBeam(context, ship, ship.scanning, time);
  drawShip(context, ship, time);
  context.restore();

  // World labels in screen space so they stay readable at any zoom.
  for (const body of system.bodies) {
    if (body.minor) continue;
    const x = width / 2 + (body.x - camera.x) * zoom;
    const y = height / 2 + (body.y - camera.y) * zoom;
    if (x < -160 || x > width + 160 || y < -80 || y > height + 80) continue;
    drawBodyLabel(context, body, x, y - body.radius * zoom - 18, ship.scanning === body);
  }
  const stationX = width / 2 + (system.station.x - camera.x) * zoom;
  const stationY = height / 2 + (system.station.y - camera.y) * zoom;
  if (stationX > -200 && stationX < width + 200) {
    context.save();
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillStyle = 'rgba(159,225,208,0.7)';
    context.textAlign = 'center';
    context.letterSpacing = '3px';
    context.fillText('WAYFARER STATION', stationX, stationY - 92 * zoom);
    context.restore();
  }

  drawRadar(context, system, ship, width, height);
  if (world.orbitFind) drawOrbitFind(context, world.orbitFind);
  if (ship.scanning && ship.scanProgress > 0 && !world.orbitFind) drawAnalysis(context, ship.scanning, ship.scanProgress, width, height);
  if (options.title !== false) drawTitle(context, height);
}

function drawOrbitFind(context, entry) {
  const x = 340;
  const y = 124;
  const w = 420;
  const h = 112;
  context.save();
  context.fillStyle = 'rgba(7,15,25,0.93)';
  context.fillRect(x, y, w, h);
  context.strokeStyle = 'rgba(111,231,216,0.34)';
  context.strokeRect(x, y, w, h);
  context.fillStyle = PALETTE.teal;
  context.fillRect(x, y, 4, h);
  context.textAlign = 'left';
  context.fillStyle = PALETTE.teal;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(entry.kicker, x + 18, y + 24);
  context.fillStyle = PALETTE.ink;
  context.font = '600 32px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText(entry.name, x + 18, y + 54);
  context.fillStyle = 'rgba(217,237,246,0.72)';
  context.font = '12px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(entry.detail, x + 18, y + 80);
  context.fillStyle = PALETTE.amber;
  context.font = '11px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(entry.route, x + 18, y + 104);
  context.restore();
}

function drawRadar(context, system, ship, width, height) {
  const cx = 98;
  const cy = 392;
  const radius = 92;
  context.save();
  context.fillStyle = 'rgba(7,15,25,0.62)';
  context.beginPath();
  context.arc(cx, cy, radius + 12, 0, TAU);
  context.fill();
  context.strokeStyle = 'rgba(111,231,216,0.22)';
  context.lineWidth = 1;
  context.beginPath();
  context.arc(cx, cy, radius + 12, 0, TAU);
  context.stroke();
  for (const factor of [0.38, 0.68, 0.98]) {
    context.strokeStyle = 'rgba(111,231,216,0.10)';
    context.beginPath();
    context.arc(cx, cy, radius * factor, 0, TAU);
    context.stroke();
  }
  context.strokeStyle = 'rgba(111,231,216,0.10)';
  context.beginPath();
  context.moveTo(cx - radius, cy); context.lineTo(cx + radius, cy);
  context.moveTo(cx, cy - radius); context.lineTo(cx, cy + radius);
  context.stroke();
  for (const body of system.bodies) {
    const dx = (body.x - ship.x) * 0.032;
    const dy = (body.y - ship.y) * 0.032;
    if (Math.hypot(dx, dy) > radius - 4) continue;
    context.fillStyle = body.minor ? 'rgba(127,159,177,0.45)' : body.tint;
    context.globalAlpha = body.scanned ? 1 : 0.55;
    context.beginPath();
    context.arc(cx + dx, cy + dy, body.minor ? 1.2 : 2.8, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;
  context.fillStyle = PALETTE.amber;
  context.beginPath();
  context.moveTo(cx, cy - 4); context.lineTo(cx + 3.5, cy + 4); context.lineTo(cx - 3.5, cy + 4); context.closePath();
  context.fill();
  context.fillStyle = 'rgba(127,159,177,0.7)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.textAlign = 'center';
  context.fillText('LOCAL SCAN', cx, cy - radius - 20);
  context.restore();
}

function drawStar(context, star, time) {
  const radius = star.radius;
  const glow = context.createRadialGradient(star.x, star.y, radius * 0.15, star.x, star.y, radius * 5.5);
  glow.addColorStop(0, 'rgba(255,248,224,0.98)');
  glow.addColorStop(0.09, 'rgba(255,226,170,0.9)');
  glow.addColorStop(0.28, 'rgba(255,175,106,0.32)');
  glow.addColorStop(0.62, 'rgba(255,126,90,0.10)');
  glow.addColorStop(1, 'rgba(255,100,80,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(star.x, star.y, radius * 5.5, 0, TAU);
  context.fill();

  const core = context.createRadialGradient(star.x - radius * 0.1, star.y - radius * 0.1, 0, star.x, star.y, radius);
  core.addColorStop(0, '#fffdf4');
  core.addColorStop(0.55, '#ffe9b5');
  core.addColorStop(1, '#ffc06f');
  context.fillStyle = core;
  context.beginPath();
  context.arc(star.x, star.y, radius, 0, TAU);
  context.fill();

  context.globalAlpha = 0.25;
  context.strokeStyle = '#fff2c8';
  context.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    context.beginPath();
    context.arc(star.x, star.y, radius * (1.08 + i * 0.09) + Math.sin(time * 0.5 + i) * 3, 0, TAU);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function drawAsteroids(context, asteroids, time) {
  context.fillStyle = 'rgba(167,184,194,0.5)';
  for (const rock of asteroids) {
    const wobble = Math.sin(time * 0.2 + rock.drift) * 2;
    context.beginPath();
    context.arc(rock.x + wobble, rock.y, rock.size, 0, TAU);
    context.fill();
  }
}

function drawStation(context, station, time) {
  context.save();
  context.translate(station.x, station.y);
  context.rotate(time * 0.02);
  const glow = context.createRadialGradient(0, 0, 20, 0, 0, 190);
  glow.addColorStop(0, 'rgba(132,224,207,0.20)');
  glow.addColorStop(1, 'rgba(132,224,207,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, 190, 0, TAU);
  context.fill();
  context.strokeStyle = 'rgba(184,232,221,0.78)';
  context.lineWidth = 7;
  context.beginPath();
  context.arc(0, 0, 92, 0, TAU);
  context.stroke();
  context.strokeStyle = 'rgba(90,132,143,0.85)';
  context.lineWidth = 14;
  context.beginPath();
  context.arc(0, 0, 66, 0.3, 2.2);
  context.stroke();
  context.beginPath();
  context.arc(0, 0, 66, 2.3 + Math.PI, 2.2 + Math.PI);
  context.stroke();
  for (let i = 0; i < 6; i += 1) {
    const angle = i * (TAU / 6) + time * 0.01;
    context.strokeStyle = 'rgba(130,172,178,0.6)';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(Math.cos(angle) * 66, Math.sin(angle) * 66);
    context.lineTo(Math.cos(angle) * 92, Math.sin(angle) * 92);
    context.stroke();
  }
  context.fillStyle = '#d7fbf4';
  context.beginPath();
  context.arc(0, 0, 9, 0, TAU);
  context.fill();
  context.fillStyle = 'rgba(255,201,120,0.9)';
  for (let i = 0; i < 10; i += 1) {
    const angle = i * 1.9;
    context.beginPath();
    context.arc(Math.cos(angle) * 105, Math.sin(angle) * 105, 2, 0, TAU);
    context.fill();
  }
  context.restore();
}

function drawShip(context, ship, time) {
  context.save();
  context.translate(ship.x, ship.y);
  context.scale(2.0, 2.0);
  context.rotate(ship.angle);
  const flame = ship.thrusting ? 1 : 0.2;
  if (ship.thrusting) {
    const length = 24 + Math.sin(time * 27) * 5 + (ship.boosting ? 18 : 0);
    const flameGradient = context.createLinearGradient(-40, 0, -40 - length, 0);
    flameGradient.addColorStop(0, 'rgba(255,247,208,0.95)');
    flameGradient.addColorStop(0.35, 'rgba(255,186,102,0.9)');
    flameGradient.addColorStop(1, 'rgba(255,104,62,0)');
    context.fillStyle = flameGradient;
    context.beginPath();
    context.moveTo(-28, -7);
    context.lineTo(-40 - length, 0);
    context.lineTo(-28, 7);
    context.closePath();
    context.fill();
  }
  // Twin outrigger nacelles.
  context.fillStyle = '#617a88';
  context.fillRect(-30, -19, 38, 8);
  context.fillRect(-30, 11, 38, 8);
  context.fillStyle = '#8ea9b5';
  context.fillRect(-30, -18, 38, 3);
  context.fillRect(-30, 12, 38, 3);
  context.fillStyle = '#ffc978';
  context.fillRect(-36, -18, 6, 6);
  context.fillRect(-36, 12, 6, 6);
  // Hull silhouette.
  const hull = context.createLinearGradient(-26, -12, 30, 12);
  hull.addColorStop(0, '#5b7584');
  hull.addColorStop(0.45, '#d9e9ef');
  hull.addColorStop(1, '#8ea6b2');
  context.fillStyle = hull;
  context.beginPath();
  context.moveTo(34, 0);
  context.lineTo(2, -13);
  context.lineTo(-26, -11);
  context.lineTo(-20, 0);
  context.lineTo(-26, 11);
  context.lineTo(2, 13);
  context.closePath();
  context.fill();
  context.strokeStyle = 'rgba(7,16,24,0.55)';
  context.lineWidth = 1;
  context.stroke();
  // Cockpit.
  context.fillStyle = 'rgba(143,245,255,0.95)';
  context.beginPath();
  context.moveTo(16, 0);
  context.lineTo(0, -6);
  context.lineTo(-5, 0);
  context.lineTo(0, 6);
  context.closePath();
  context.fill();
  context.fillStyle = 'rgba(255,255,255,0.8)';
  context.beginPath();
  context.arc(5, -2, 1.7, 0, TAU);
  context.fill();
  // Sensor boom.
  context.strokeStyle = 'rgba(111,231,216,0.75)';
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(33, 0);
  context.lineTo(47, 0);
  context.stroke();
  context.fillStyle = '#8ff5ff';
  context.beginPath();
  context.arc(48, 0, 2.4, 0, TAU);
  context.fill();
  context.globalAlpha = 0.15 + flame * 0.2;
  context.fillStyle = '#ffb45e';
  context.beginPath();
  context.arc(-44, 0, 14 + flame * 10, 0, TAU);
  context.fill();
  context.globalAlpha = 1;
  context.restore();
}

function drawScanBeam(context, ship, body, time) {
  const angle = Math.atan2(body.y - ship.y, body.x - ship.x);
  const startX = ship.x + Math.cos(angle) * 46;
  const startY = ship.y + Math.sin(angle) * 46;
  const endX = body.x - Math.cos(angle) * body.radius;
  const endY = body.y - Math.sin(angle) * body.radius;
  const pulse = 0.55 + Math.sin(time * 6) * 0.2;
  const gradient = context.createLinearGradient(startX, startY, endX, endY);
  gradient.addColorStop(0, `rgba(143,245,255,${pulse * 0.15})`);
  gradient.addColorStop(0.5, `rgba(143,245,255,${pulse * 0.65})`);
  gradient.addColorStop(1, `rgba(217,255,247,${pulse})`);
  context.strokeStyle = gradient;
  context.lineWidth = 1.6;
  context.setLineDash([4, 10]);
  context.lineDashOffset = -time * 90;
  context.beginPath();
  context.moveTo(startX, startY);
  context.lineTo(endX, endY);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = `rgba(143,245,255,${0.35 + pulse * 0.2})`;
  context.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    const t = ((time * 0.5 + i / 3) % 1);
    context.globalAlpha = (1 - t) * 0.7;
    context.beginPath();
    context.arc(body.x, body.y, body.radius * (0.75 + t * 0.55), 0, TAU);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function drawBodyLabel(context, body, x, y, scanning) {
  context.save();
  context.textAlign = 'center';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = scanning ? PALETTE.teal : 'rgba(164,198,212,0.62)';
  context.fillText(body.name, x, y);
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = body.scanned ? 'rgba(111,231,216,0.65)' : 'rgba(127,159,177,0.45)';
  context.fillText(body.scanned ? 'SURVEYED' : scanning ? 'SCANNING…' : 'UNCHARTED', x, y + 11);
  if (scanning) {
    context.strokeStyle = 'rgba(111,231,216,0.5)';
    context.lineWidth = 1;
    context.beginPath();
    context.arc(x, y - 3, 4, 0, TAU);
    context.stroke();
  }
  context.restore();
}

function drawTitle(context, height) {
  context.save();
  context.textAlign = 'center';
  context.font = '300 10px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = 'rgba(143,181,198,0.34)';
  context.fillText('SECTOR 07  ·  VESPER REACH  ·  SURVEY VESSEL KESTREL-9', 640, height - 96);
  context.restore();
}

export { ellipse };
