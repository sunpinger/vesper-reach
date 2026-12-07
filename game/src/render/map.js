// The navigation console: a chart of the whole sector with orbit rings, surveyed marks, a
// plotted course and a target dossier. It is a drawing, not a second world.
import { PALETTE, SECTOR } from '../config.js';
import { mulberry32, TAU } from '../math.js';
import { darken, lighten } from './planet.js';

const PAD = { left: 76, right: 396, top: 96, bottom: 82 };
const MAP_STARS = (() => {
  const random = mulberry32(4812);
  return Array.from({ length: 280 }, () => ({ x: random(), y: random(), a: 0.08 + random() * 0.35, r: 0.4 + random() * 1.1 }));
})();

export function drawMap(context, system, ship, selected, time, width = 1280, height = 720) {
  const background = context.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, 'rgba(2,7,14,0.97)');
  background.addColorStop(1, 'rgba(4,12,22,0.98)');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  for (const cloud of [
    { x: 220, y: 160, r: 360, c: 'rgba(46,112,144,0.14)' },
    { x: 500, y: 640, r: 420, c: 'rgba(105,60,130,0.10)' },
    { x: 900, y: 200, r: 380, c: 'rgba(32,100,112,0.10)' },
  ]) {
    const g = context.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
    g.addColorStop(0, cloud.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = g;
    context.fillRect(cloud.x - cloud.r, cloud.y - cloud.r, cloud.r * 2, cloud.r * 2);
  }

  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const scale = Math.min(innerW / SECTOR.width, innerH / SECTOR.height);
  const offsetX = PAD.left + (innerW - SECTOR.width * scale) / 2;
  const offsetY = PAD.top + (innerH - SECTOR.height * scale) / 2;
  const mapX = (x) => offsetX + x * scale;
  const mapY = (y) => offsetY + y * scale;

  for (const star of MAP_STARS) {
    context.globalAlpha = star.a;
    context.fillStyle = '#d8efff';
    context.fillRect(PAD.left + star.x * (width - PAD.left - PAD.right), PAD.top + star.y * (height - PAD.top - PAD.bottom), star.r, star.r);
  }
  context.globalAlpha = 1;

  // Grid.
  context.strokeStyle = 'rgba(111,231,216,0.08)';
  context.lineWidth = 1;
  for (let x = 0; x <= SECTOR.width; x += 600) {
    context.beginPath();
    context.moveTo(mapX(x), offsetY);
    context.lineTo(mapX(x), offsetY + SECTOR.height * scale);
    context.stroke();
  }
  for (let y = 0; y <= SECTOR.height; y += 600) {
    context.beginPath();
    context.moveTo(offsetX, mapY(y));
    context.lineTo(offsetX + SECTOR.width * scale, mapY(y));
    context.stroke();
  }
  context.strokeStyle = 'rgba(111,231,216,0.20)';
  context.strokeRect(offsetX, offsetY, SECTOR.width * scale, SECTOR.height * scale);

  // Star and its orbit rings.
  const starX = mapX(system.star.x);
  const starY = mapY(system.star.y);
  const starGlow = context.createRadialGradient(starX, starY, 1, starX, starY, 80);
  starGlow.addColorStop(0, 'rgba(255,244,205,0.9)');
  starGlow.addColorStop(0.2, 'rgba(255,210,140,0.35)');
  starGlow.addColorStop(1, 'rgba(255,180,110,0)');
  context.fillStyle = starGlow;
  context.beginPath();
  context.arc(starX, starY, 80, 0, TAU);
  context.fill();
  context.fillStyle = '#fff6d8';
  context.beginPath();
  context.arc(starX, starY, 5, 0, TAU);
  context.fill();
  for (let i = 1; i <= 4; i += 1) {
    context.strokeStyle = `rgba(111,231,216,${0.10 - i * 0.012})`;
    context.setLineDash([2, 9]);
    context.beginPath();
    context.ellipse(starX, starY, 150 * i, 100 * i, -0.12, 0, TAU);
    context.stroke();
  }
  context.setLineDash([]);

  // Named regions give the chart a sense of scale beyond the survey targets.
  context.save();
  context.fillStyle = 'rgba(111,231,216,0.14)';
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.textAlign = 'center';
  const regions = [
    ['VESTA SHOAL', 0.26, 0.20], ['CINDER CLUSTER', 0.34, 0.56],
    ['AURELIA FIELDS', 0.70, 0.28], ['OUTER DRIFT', 0.64, 0.82],
  ];
  for (const [label, rx, ry] of regions) {
    context.fillText(label, offsetX + SECTOR.width * scale * rx, offsetY + SECTOR.height * scale * ry);
  }
  context.restore();

  // Route from ship to the selected body.
  if (selected) {
    const sx = mapX(ship.x);
    const sy = mapY(ship.y);
    const tx = mapX(selected.x);
    const ty = mapY(selected.y);
    context.strokeStyle = 'rgba(255,201,120,0.65)';
    context.lineWidth = 1.4;
    context.setLineDash([6, 8]);
    context.beginPath();
    context.moveTo(sx, sy);
    context.quadraticCurveTo((sx + tx) / 2 + 70, Math.min(sy, ty) - 90, tx, ty);
    context.stroke();
    context.setLineDash([]);
    const mid = { x: (sx + tx) / 2 + 44, y: Math.min(sy, ty) - 46 };
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillStyle = 'rgba(255,201,120,0.68)';
    context.textAlign = 'center';
    context.fillText(`${(Math.hypot(selected.x - ship.x, selected.y - ship.y) / 90).toFixed(1)} AU`, mid.x, mid.y);
  }

  // Bodies.
  for (const body of system.bodies) {
    const x = mapX(body.x);
    const y = mapY(body.y);
    const r = body.minor ? Math.max(2.2, body.radius * scale * 0.7) : Math.max(8, body.radius * scale * 1.7);
    context.save();
    context.translate(x, y);
    const glow = context.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.2);
    glow.addColorStop(0, hexAlpha(body.tint, body.minor ? 0.08 : body.scanned ? 0.24 : 0.10));
    glow.addColorStop(1, hexAlpha(body.tint, 0));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, r * 2.2, 0, TAU);
    context.fill();
    context.fillStyle = body.minor ? hexAlpha(body.tint, 0.55) : body.scanned ? body.tint : darken(body.tint, 45);
    context.beginPath();
    context.arc(0, 0, r, 0, TAU);
    context.fill();
    if (body.ring) {
      context.strokeStyle = hexAlpha(body.tint, 0.55);
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(0, 0, r * 1.7, r * 0.5, -0.3, 0, TAU);
      context.stroke();
    }
    if (body.minor) {
      if (body.radius > 55) {
        context.fillStyle = 'rgba(127,159,177,0.5)';
        context.font = '6px "SFMono-Regular", ui-monospace, monospace';
        context.textAlign = 'center';
        context.fillText(body.name, 0, r + 9);
      }
      context.restore();
      continue;
    }
    context.fillStyle = body.scanned ? PALETTE.teal : 'rgba(127,159,177,0.6)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.textAlign = 'center';
    context.fillText(body.name, 0, r + 16);
    if (body.scanned) {
      context.fillStyle = PALETTE.teal;
      context.beginPath();
      context.arc(0, 0, 2.4, 0, TAU);
      context.fill();
    }
    context.restore();
  }

  // Station.
  const stationX = mapX(system.station.x);
  const stationY = mapY(system.station.y);
  context.strokeStyle = '#9be3d3';
  context.lineWidth = 1.2;
  context.beginPath();
  context.arc(stationX, stationY, 8, 0, TAU);
  context.stroke();
  context.beginPath();
  context.arc(stationX, stationY, 3, 0, TAU);
  context.stroke();
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = 'rgba(155,227,211,0.75)';
  context.textAlign = 'center';
  context.fillText('WAYFARER', stationX, stationY + 20);

  // Ship marker.
  const shipX = mapX(ship.x);
  const shipY = mapY(ship.y);
  context.save();
  context.translate(shipX, shipY);
  context.rotate(ship.angle + Math.PI / 2);
  context.fillStyle = PALETTE.amber;
  context.beginPath();
  context.moveTo(0, -7);
  context.lineTo(5, 6);
  context.lineTo(0, 3);
  context.lineTo(-5, 6);
  context.closePath();
  context.fill();
  context.restore();
  context.strokeStyle = 'rgba(255,201,120,0.35)';
  context.beginPath();
  context.arc(shipX, shipY, 13 + Math.sin(time * 3) * 2, 0, TAU);
  context.stroke();

  drawMapPanels(context, system, ship, selected, width, height);
  drawRouteChoice(context, width, height);
}

function drawRouteChoice(context, width, height) {
  const x = 392;
  const y = height - 168;
  const w = 470;
  const h = 144;
  context.fillStyle = 'rgba(7,15,25,0.94)';
  context.fillRect(x, y, w, h);
  context.strokeStyle = 'rgba(111,231,216,0.30)';
  context.strokeRect(x, y, w, h);
  context.fillStyle = 'rgba(127,159,177,0.7)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.textAlign = 'left';
  context.fillText('ROUTE DECISION // VESTA GATE', x + 18, y + 24);
  const rows = [
    ['FAST BURN', '14 FUEL · 0.6 DAY', 'NO RETURN', PALETTE.rose],
    ['LONG DRIFT', '6 FUEL · 2.4 DAYS', 'HOME OK', PALETTE.teal],
  ];
  rows.forEach(([name, cost, note, colour], index) => {
    const ry = y + 42 + index * 48;
    context.fillStyle = colour;
    context.fillRect(x + 18, ry, 3, 34);
    context.fillStyle = PALETTE.ink;
    context.font = '11px "Avenir Next", "Helvetica Neue", sans-serif';
    context.fillText(name, x + 32, ry + 13);
    context.fillStyle = 'rgba(127,159,177,0.78)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(cost, x + 32, ry + 30);
    context.textAlign = 'right';
    context.fillStyle = colour;
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(note, x + w - 18, ry + 20);
    context.textAlign = 'left';
  });
}

function drawMapPanels(context, system, ship, selected, width, height) {
  // Left title and legend.
  context.textAlign = 'left';
  context.font = '300 22px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillStyle = PALETTE.ink;
  context.fillText('SECTOR CHART', 32, 58);
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = PALETTE.dim;
  context.fillText('VESPER REACH // NAVIGATION CONSOLE', 34, 76);

  const legendY = height - 62;
  const marks = [
    { colour: PALETTE.teal, label: 'SURVEYED' },
    { colour: PALETTE.dim, label: 'UNCHARTED' },
    { colour: PALETTE.amber, label: 'COURSE PLOT' },
  ];
  marks.forEach((mark, index) => {
    const x = 36 + index * 150;
    context.fillStyle = mark.colour;
    context.beginPath();
    context.arc(x, legendY, 2.5, 0, TAU);
    context.fill();
    context.font = '7px "SFMono-Regular", ui-monospace, monospace';
    context.fillStyle = PALETTE.dim;
    context.fillText(mark.label, x + 9, legendY + 3);
  });
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillStyle = 'rgba(127,159,177,0.45)';

  if (!selected) return;
  const panelX = width - 342;
  const panelY = 92;
  const panelW = 310;
  const panelH = height - 170;
  context.fillStyle = 'rgba(5,13,22,0.82)';
  context.fillRect(panelX, panelY, panelW, panelH);
  context.strokeStyle = 'rgba(111,231,216,0.28)';
  context.strokeRect(panelX, panelY, panelW, panelH);
  context.fillStyle = hexAlpha(selected.tint, 0.16);
  context.fillRect(panelX, panelY, panelW, 94);
  context.fillStyle = selected.tint;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(selected.kind.toUpperCase(), panelX + 20, panelY + 26);
  context.fillStyle = PALETTE.ink;
  context.font = '300 24px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText(selected.name, panelX + 20, panelY + 56);
  context.fillStyle = PALETTE.dim;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(`${Math.hypot(selected.x - ship.x, selected.y - ship.y) / 90 | 0} AU FROM KESTREL`, panelX + 20, panelY + 78);

  context.fillStyle = PALETTE.dim;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(selected.scanned ? 'SURVEY COMPLETE' : 'SURVEY PENDING', panelX + 20, panelY + 126);
  context.fillStyle = selected.scanned ? PALETTE.teal : PALETTE.amber;
  context.fillText(selected.scanned ? '● ARCHIVED' : '○ SCAN REQUIRED', panelX + 20, panelY + 142);

  context.fillStyle = 'rgba(127,159,177,0.55)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('SPECTRAL COMPOSITION', panelX + 20, panelY + 182);
  const rows = selected.resourceBars?.length ? selected.resourceBars : [{ name: 'NO DATA', value: 0 }];
  rows.forEach((row, index) => {
    const y = panelY + 202 + index * 26;
    context.fillStyle = 'rgba(217,237,246,0.8)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(row.name, panelX + 20, y);
    context.fillStyle = 'rgba(255,255,255,0.08)';
    context.fillRect(panelX + 130, y - 7, 118, 3);
    context.fillStyle = row.value > 0.75 ? PALETTE.amber : PALETTE.teal;
    context.fillRect(panelX + 130, y - 7, 118 * row.value, 3);
    context.fillStyle = PALETTE.dim;
    context.fillText(`${Math.round(row.value * 100)}%`, panelX + 256, y);
  });

  context.fillStyle = 'rgba(127,159,177,0.55)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('FIELD NOTES', panelX + 20, panelY + 320);
  context.fillStyle = 'rgba(217,237,246,0.72)';
  context.font = '10px "Avenir Next", "Helvetica Neue", sans-serif';
  wrapText(context, selected.lore, panelX + 20, panelY + 342, panelW - 40, 16);

  context.fillStyle = 'rgba(127,159,177,0.55)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('ACTIVE CONTRACTS', panelX + 20, panelY + 438);
  const contracts = [
    ['Chart Aurelia\'s ring', '+120'],
    ['Recover the Whisper signal', '+250'],
    ['Wake the Vesta Gate', '+300'],
  ];
  contracts.forEach(([name, pay], index) => {
    const cy = panelY + 458 + index * 18;
    context.fillStyle = PALETTE.teal;
    context.fillText(`○ ${name}`, panelX + 20, cy);
    context.textAlign = 'right';
    context.fillStyle = PALETTE.amber;
    context.fillText(pay, panelX + panelW - 20, cy);
    context.textAlign = 'left';
  });
  context.fillStyle = 'rgba(127,159,177,0.5)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(`SEED ${selected.seed} // ${selected.surface ? 'LANDABLE' : 'ORBITAL ONLY'}`, panelX + 20, panelY + panelH - 20);
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursor = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > maxWidth && line) {
      context.fillText(line, x, cursor);
      cursor += lineHeight;
      line = word;
    } else line = test;
  }
  if (line) context.fillText(line, x, cursor);
}

function hexAlpha(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** The body nearest a screen point in the chart, for clicking a destination. */
export function pickBody(system, px, py, width = 1280, height = 720) {
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const scale = Math.min(innerW / SECTOR.width, innerH / SECTOR.height);
  const offsetX = PAD.left + (innerW - SECTOR.width * scale) / 2;
  const offsetY = PAD.top + (innerH - SECTOR.height * scale) / 2;
  let found = null;
  let best = 34;
  for (const body of system.bodies) {
    const x = offsetX + body.x * scale;
    const y = offsetY + body.y * scale;
    const d = Math.hypot(px - x, py - y);
    if (d < best) { best = d; found = body; }
  }
  return found;
}
