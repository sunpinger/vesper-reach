// The surface view: layered ridges under a tinted sky, a rover with real suspension, glowing
// samples and the lander waiting at the start of the traverse.
import { PALETTE } from '../config.js';
import { TAU, clamp } from '../math.js';
import { darken, lighten } from './planet.js';

export function drawSurface(context, surface, cameraX, time, width = 1280, height = 720) {
  const body = surface.body;
  const tint = body.tint ?? '#b6a38e';
  const horizon = 430;

  const sky = context.createLinearGradient(0, 0, 0, horizon + 80);
  sky.addColorStop(0, '#050a14');
  sky.addColorStop(0.55, darken(tint, 150));
  sky.addColorStop(1, lighten(tint, -30));
  context.fillStyle = sky;
  context.fillRect(0, 0, width, horizon + 80);

  // Stars thin out near the horizon.
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 137.7 - cameraX * 0.04) % width + width) % width;
    const y = (i * 71.3) % (horizon - 80);
    context.globalAlpha = 0.18 + ((i * 7) % 10) / 26;
    context.fillStyle = '#cfeaff';
    context.fillRect(x, y, 1.3, 1.3);
  }
  context.globalAlpha = 1;

  // The world in the sky: a huge, softly lit disc.
  context.save();
  context.globalAlpha = 0.9;
  const skyX = 900 - cameraX * 0.012;
  const skyY = 210;
  const skyR = 250;
  const glow = context.createRadialGradient(skyX, skyY, skyR * 0.6, skyX, skyY, skyR * 1.35);
  glow.addColorStop(0, body.atmosphere ? body.atmosphere + '33' : 'rgba(255,255,255,0.06)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(skyX, skyY, skyR * 1.35, 0, TAU);
  context.fill();
  const disc = context.createRadialGradient(skyX - skyR * 0.35, skyY - skyR * 0.4, 4, skyX, skyY, skyR);
  disc.addColorStop(0, lighten(tint, 56));
  disc.addColorStop(0.62, tint);
  disc.addColorStop(1, darken(tint, 70));
  context.fillStyle = disc;
  context.beginPath();
  context.arc(skyX, skyY, skyR, 0, TAU);
  context.fill();
  context.restore();

  drawRidge(context, surface, cameraX * 0.08, horizon - 20, 1.0, darken(tint, 95), time);
  drawRidge(context, surface, cameraX * 0.16, horizon + 12, 0.7, darken(tint, 70), time + 2);
  drawRidge(context, surface, cameraX * 0.28, horizon + 52, 0.45, darken(tint, 48), time + 5);

  // The drivable ground.
  context.save();
  context.translate(-cameraX, 0);
  context.fillStyle = darken(tint, 82);
  context.beginPath();
  context.moveTo(cameraX - 10, height + 10);
  for (let x = cameraX - 10; x < cameraX + width + 30; x += 14) {
    context.lineTo(x, surface.terrain(x));
  }
  context.lineTo(cameraX + width + 30, height + 10);
  context.closePath();
  context.fill();
  context.strokeStyle = lighten(tint, 22);
  context.globalAlpha = 0.5;
  context.lineWidth = 1.4;
  context.beginPath();
  for (let x = cameraX - 10; x < cameraX + width + 30; x += 14) {
    if (x === cameraX - 10) context.moveTo(x, surface.terrain(x));
    else context.lineTo(x, surface.terrain(x));
  }
  context.stroke();
  context.globalAlpha = 1;
  drawGroundDetail(context, surface, cameraX, width);
  drawBeacon(context, surface, cameraX, time);

  drawLander(context, 118, surface.terrain(118), time, body);
  drawRuin(context, 1420, surface.terrain(1420), time, body);
  for (const sample of surface.samples) {
    if (!sample.taken) drawSample(context, sample, time);
  }
  drawTracks(context, surface, surface.rover.x);
  drawRover(context, surface.rover, surface, time);
  context.restore();
  drawSurfaceFind(context, surface, time);

  // Dust trails hang in screen space, in front of the ground.
  if (surface.dust > 0.02) {
    for (let i = 0; i < 7; i += 1) {
      const x = 640 + Math.sin(time * 13 + i * 1.7) * 90;
      const y = 620 - (i % 3) * 12;
      context.globalAlpha = surface.dust * (0.05 + (i % 3) * 0.03);
      context.fillStyle = lighten(tint, 20);
      context.beginPath();
      context.arc(x, y, 9 + i * 2, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }
}

function drawGroundDetail(context, surface, cameraX, width) {
  const body = surface.body;
  const tint = body.tint ?? '#b6a38e';
  for (let i = 0; i < 54; i += 1) {
    const x = cameraX + ((i * 197.3) % width);
    const ground = surface.terrain(x);
    const size = 1.5 + ((i * 37) % 9);
    context.globalAlpha = 0.10 + ((i * 13) % 10) / 55;
    context.fillStyle = i % 3 === 0 ? lighten(tint, 26) : darken(tint, 48);
    context.beginPath();
    context.ellipse(x, ground + 7 + (i % 4) * 3, size * 1.7, size, 0, 0, TAU);
    context.fill();
  }
  // Cracks of warmth below the crust on volcanic worlds.
  if (body.kind === 'volcanic') {
    for (let i = 0; i < 9; i += 1) {
      const x = cameraX + ((i * 311 + 90) % width);
      const ground = surface.terrain(x);
      context.globalAlpha = 0.24 + (i % 3) * 0.07;
      context.strokeStyle = '#ff7d3c';
      context.lineWidth = 1.2;
      context.beginPath();
      context.moveTo(x - 16, ground + 18);
      context.lineTo(x - 3, ground + 8);
      context.lineTo(x + 9, ground + 17);
      context.lineTo(x + 20, ground + 9);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

function drawBeacon(context, surface, cameraX, time) {
  const x = 1500;
  const y = surface.terrain(x);
  const sx = x - cameraX;
  if (sx < -80 || sx > 1360) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
  const glow = context.createLinearGradient(sx, y - 180, sx, y);
  glow.addColorStop(0, 'rgba(143,245,255,0)');
  glow.addColorStop(0.65, `rgba(143,245,255,${0.14 + pulse * 0.1})`);
  glow.addColorStop(1, `rgba(143,245,255,${0.34 + pulse * 0.2})`);
  context.fillStyle = glow;
  context.fillRect(sx - 3, y - 180, 6, 180);
  context.fillStyle = `rgba(255,201,120,${0.5 + pulse * 0.5})`;
  context.beginPath();
  context.arc(sx, y - 186, 3, 0, TAU);
  context.fill();
  context.strokeStyle = 'rgba(217,237,246,0.55)';
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(sx, y);
  context.lineTo(sx, y - 120);
  context.stroke();
  context.fillStyle = 'rgba(217,237,246,0.6)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.textAlign = 'center';
  context.fillText('SITE 07', sx, y - 128);
}

function drawRidge(context, surface, shift, base, scale, colour, time) {
  context.fillStyle = colour;
  context.beginPath();
  context.moveTo(-100, 720);
  for (let x = -100; x <= 1400; x += 24) {
    const world = x + shift;
    const height = surface.terrain(world * 0.55) - 260;
    context.lineTo(x, base + Math.sin(world * 0.004) * 26 + height * scale);
  }
  context.lineTo(1400, 720);
  context.closePath();
  context.fill();
}

function drawLander(context, x, groundY, time, body) {
  context.save();
  context.translate(x, groundY);
  const flash = 0.4 + Math.sin(time * 3.2) * 0.25;
  context.fillStyle = 'rgba(111,231,216,0.18)';
  context.beginPath();
  context.arc(0, -82, 40, 0, TAU);
  context.fill();
  context.strokeStyle = '#9ab6bd';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-26, -2); context.lineTo(-34, 0);
  context.moveTo(26, -2); context.lineTo(34, 0);
  context.stroke();
  context.fillStyle = '#b9d1d6';
  context.beginPath();
  context.moveTo(-22, -74);
  context.lineTo(24, -74);
  context.lineTo(32, -34);
  context.lineTo(-30, -34);
  context.closePath();
  context.fill();
  context.fillStyle = '#607c89';
  context.fillRect(-28, -34, 58, 8);
  context.fillStyle = '#8ff5ff';
  context.beginPath();
  context.arc(0, -57, 8, 0, TAU);
  context.fill();
  context.fillStyle = `rgba(255,201,120,${flash})`;
  context.beginPath();
  context.arc(0, -92, 3.5, 0, TAU);
  context.fill();
  context.scale(1, 1);
  context.restore();
}

function drawRuin(context, x, groundY, time, body) {
  const tint = body.tint ?? '#b6a38e';
  const pulse = 0.55 + 0.45 * Math.sin(time * 1.4);
  context.save();
  context.translate(x, groundY);
  context.fillStyle = darken(tint, 105);
  context.beginPath();
  context.moveTo(-44, 0); context.lineTo(-30, -150); context.lineTo(-12, -150); context.lineTo(-18, 0); context.closePath(); context.fill();
  context.beginPath();
  context.moveTo(28, 0); context.lineTo(18, -150); context.lineTo(38, -150); context.lineTo(50, 0); context.closePath(); context.fill();
  context.beginPath();
  context.moveTo(-34, -148); context.quadraticCurveTo(4, -212, 34, -148); context.lineTo(28, -138); context.quadraticCurveTo(2, -190, -28, -138); context.closePath(); context.fill();
  context.strokeStyle = `rgba(143,245,255,${0.34 + pulse * 0.3})`;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-32, -146);
  context.quadraticCurveTo(2, -202, 32, -146);
  context.stroke();
  context.lineWidth = 1.2;
  for (let i = 0; i < 4; i += 1) {
    context.beginPath();
    context.moveTo(-26 + i * 4, -20 - i * 26);
    context.lineTo(-17 + i * 3, -30 - i * 26);
    context.stroke();
  }
  context.fillStyle = `rgba(143,245,255,${0.45 + pulse * 0.3})`;
  context.beginPath();
  context.arc(3, -190, 2.4, 0, TAU);
  context.fill();
  context.restore();
}

function drawSample(context, sample, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 3 + sample.phase);
  context.save();
  context.translate(sample.x, sample.y);
  const glow = context.createRadialGradient(0, -8, 1, 0, -8, 32);
  glow.addColorStop(0, `rgba(143,245,255,${0.5 * pulse})`);
  glow.addColorStop(1, 'rgba(143,245,255,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, -8, 32, 0, TAU);
  context.fill();
  context.fillStyle = `rgba(160,255,236,${0.7 + 0.3 * pulse})`;
  context.beginPath();
  context.moveTo(0, -26 - pulse * 3);
  context.lineTo(7, -10);
  context.lineTo(2, -2);
  context.lineTo(-6, -9);
  context.closePath();
  context.fill();
  context.strokeStyle = 'rgba(226,255,250,0.75)';
  context.lineWidth = 0.8;
  context.stroke();
  context.fillStyle = 'rgba(111,231,216,0.35)';
  context.beginPath();
  context.ellipse(0, 0, 11, 3, 0, 0, TAU);
  context.fill();
  context.restore();
}

function drawSurfaceFind(context, surface, time) {
  if (surface.collected < 3) return;
  const x = 340;
  const y = 124;
  const w = 480;
  const h = 118;
  context.fillStyle = 'rgba(7,15,25,0.90)';
  context.fillRect(x, y, w, h);
  context.strokeStyle = 'rgba(255,201,120,0.32)';
  context.strokeRect(x, y, w, h);
  context.fillStyle = 'rgba(255,201,120,0.95)';
  context.fillRect(x, y, 4, h);
  context.textAlign = 'left';
  context.fillStyle = 'rgba(255,201,120,0.9)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('ROVER FIND', x + 18, y + 24);
  context.fillStyle = PALETTE.ink;
  context.font = '600 32px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText('GATE ALLOY SAMPLE', x + 18, y + 54);
  context.fillStyle = 'rgba(217,237,246,0.72)';
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('Vesta Gate match', x + 18, y + 76);
  context.fillStyle = PALETTE.amber;
  context.font = '12px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('76% → 91%', x + 120, y + 78);
  context.fillStyle = 'rgba(127,159,177,0.7)';
  context.fillText('· +45 DATA', x + 190, y + 76);
  context.fillStyle = PALETTE.teal;
  context.font = '600 13px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText('SAFE DESCENT WINDOW UNLOCKED', x + 18, y + 100);
}

function drawTracks(context, surface, x) {
  for (let i = 1; i <= 18; i += 1) {
    const tx = x - i * 13;
    const ty = surface.terrain(tx);
    context.globalAlpha = 0.10 + (1 - i / 22) * 0.12;
    context.fillStyle = '#0a1117';
    context.fillRect(tx - 4, ty + 4, 9, 2);
    context.fillRect(tx - 4, ty + 11, 9, 2);
  }
  context.globalAlpha = 1;
}

function drawRover(context, rover, surface, time) {
  const tilt = rover.tilt;
  context.save();
  context.translate(rover.x, rover.y - 8);
  context.scale(1.7, 1.7);
  context.rotate(tilt);
  // Shadow.
  context.fillStyle = 'rgba(0,0,0,0.28)';
  context.beginPath();
  context.ellipse(0, 28, 34, 6, 0, 0, TAU);
  context.fill();
  // Wheels.
  context.fillStyle = '#2b333a';
  for (const wx of [-22, 0, 22]) {
    context.beginPath();
    context.arc(wx, 20, 9, 0, TAU);
    context.fill();
    context.strokeStyle = '#78909d';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(wx, 20, 4.5, 0, TAU);
    context.stroke();
  }
  // Chassis.
  const hull = context.createLinearGradient(-30, -8, 30, 14);
  hull.addColorStop(0, '#6d8792');
  hull.addColorStop(0.4, '#d9e9ec');
  hull.addColorStop(1, '#8ca2aa');
  context.fillStyle = hull;
  context.beginPath();
  context.roundRect(-30, -4, 60, 20, 5);
  context.fill();
  // Cabin.
  context.fillStyle = 'rgba(143,245,255,0.9)';
  context.beginPath();
  context.roundRect(-8, -19, 22, 15, 4);
  context.fill();
  context.fillStyle = 'rgba(255,255,255,0.6)';
  context.fillRect(-3, -16, 5, 2);
  // Mast and dish.
  context.strokeStyle = '#c9dde2';
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(18, -4);
  context.lineTo(18, -24);
  context.stroke();
  context.fillStyle = '#9ab6bd';
  context.beginPath();
  context.arc(18, -27, 6, 0, TAU);
  context.fill();
  // Headlights.
  if (rover.facing > 0) {
    context.fillStyle = 'rgba(255,235,170,0.95)';
    context.beginPath();
    context.arc(31, 2, 3, 0, TAU);
    context.fill();
    context.fillStyle = 'rgba(255,235,170,0.10)';
    context.beginPath();
    context.moveTo(31, 2);
    context.lineTo(160, -15);
    context.lineTo(160, 19);
    context.closePath();
    context.fill();
  }
  // Antenna blink.
  const blink = 0.5 + 0.5 * Math.sin(time * 5);
  context.fillStyle = `rgba(255,201,120,${0.4 + blink * 0.6})`;
  context.beginPath();
  context.arc(-18, -12, 2, 0, TAU);
  context.fill();
  context.restore();
}
