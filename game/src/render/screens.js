// Full-screen canvas overlays for the title, pause and end-of-run screens. The orbit renderer
// keeps painting behind them, so the sector is always visible.
import { PALETTE } from '../config.js';
import { TAU } from '../math.js';

export function drawTitleScreen(context, time, width = 1280, height = 720) {
  const shade = context.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(2,6,14,0.55)');
  shade.addColorStop(0.55, 'rgba(2,6,14,0.22)');
  shade.addColorStop(1, 'rgba(2,6,14,0.72)');
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  const veil = context.createRadialGradient(width / 2, height / 2 - 44, 80, width / 2, height / 2 - 44, 560);
  veil.addColorStop(0, 'rgba(2,6,14,0.64)');
  veil.addColorStop(0.6, 'rgba(2,6,14,0.24)');
  veil.addColorStop(1, 'rgba(2,6,14,0)');
  context.fillStyle = veil;
  context.fillRect(0, 0, width, height);

  context.textAlign = 'center';
  context.fillStyle = 'rgba(111,231,216,0.9)';
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('DEEP SPACE SURVEY // SECTOR 07', width / 2, height / 2 - 96);
  context.save();
  context.shadowColor = 'rgba(0,0,0,0.85)';
  context.shadowBlur = 24;
  context.fillStyle = PALETTE.ink;
  context.font = '300 72px "Avenir Next", "Helvetica Neue", sans-serif';
  context.letterSpacing = '18px';
  context.fillText('VESPER REACH', width / 2, height / 2 - 32);
  context.letterSpacing = '0px';
  context.restore();
  context.fillStyle = 'rgba(217,237,246,0.6)';
  context.font = '11px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText('Chart seven lost worlds. Find the gate before the dark finds you.', width / 2, height / 2 + 12);
  context.fillStyle = 'rgba(111,231,216,0.6)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('40 WORLDS  ·  7 SURVEY TARGETS  ·  3 ACTIVE CONTRACTS', width / 2, height / 2 + 36);

  const pulse = 0.55 + Math.sin(time * 2.4) * 0.25;
  context.fillStyle = `rgba(255,201,120,${pulse})`;
  context.font = '10px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('PRESS ENTER TO LAUNCH', width / 2, height / 2 + 96);
  context.fillStyle = 'rgba(127,159,177,0.55)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('W / A / S / D  FLIGHT    SHIFT  BOOST    SPACE  SCAN    M  CHART    E  LAND', width / 2, height - 54);
}

export function drawPauseScreen(context, width = 1280, height = 720) {
  context.fillStyle = 'rgba(2,6,14,0.55)';
  context.fillRect(0, 0, width, height);
  context.textAlign = 'center';
  context.fillStyle = 'rgba(111,231,216,0.9)';
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('SURVEY SUSPENDED', width / 2, height / 2 - 10);
  context.fillStyle = PALETTE.ink;
  context.font = '300 32px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText('PAUSED', width / 2, height / 2 + 28);
  context.fillStyle = 'rgba(127,159,177,0.6)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('ESC  RESUME', width / 2, height / 2 + 62);
}

export function drawEndScreen(context, won, stats, width = 1280, height = 720) {
  context.fillStyle = 'rgba(2,6,14,0.62)';
  context.fillRect(0, 0, width, height);
  const panelW = 560;
  const panelH = 330;
  const x = (width - panelW) / 2;
  const y = (height - panelH) / 2;
  context.fillStyle = 'rgba(6,15,24,0.9)';
  context.fillRect(x, y, panelW, panelH);
  context.strokeStyle = won ? 'rgba(111,231,216,0.5)' : 'rgba(255,125,146,0.4)';
  context.strokeRect(x, y, panelW, panelH);
  context.textAlign = 'center';
  context.fillStyle = won ? PALETTE.teal : PALETTE.rose;
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(won ? 'SECTOR SURVEY COMPLETE' : 'SURVEY LOST', width / 2, y + 48);
  context.fillStyle = PALETTE.ink;
  context.font = '300 34px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText(won ? 'THE GATE OPENS' : 'ADRIFT', width / 2, y + 96);
  context.fillStyle = 'rgba(217,237,246,0.6)';
  context.font = '10px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText(won ? 'You charted the Reach and woke the Vesta Gate.' : 'The Kestrel runs dark, but the survey log remains.', width / 2, y + 128);
  const rows = [
    ['BODIES SURVEYED', `${stats.scanned} / 7`],
    ['DATA ARCHIVED', `${stats.data}`],
    ['SAMPLES COLLECTED', `${stats.samples}`],
    ['FLIGHT TIME', stats.time],
  ];
  rows.forEach(([label, value], index) => {
    const ry = y + 180 + index * 30;
    context.textAlign = 'left';
    context.fillStyle = 'rgba(127,159,177,0.7)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(label, x + 92, ry);
    context.textAlign = 'right';
    context.fillStyle = PALETTE.ink;
    context.font = '11px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(value, x + panelW - 92, ry);
  });
  context.textAlign = 'center';
  context.fillStyle = `rgba(255,201,120,${0.55 + Math.sin(performance.now() * 0.003) * 0.2})`;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('ENTER  NEW SURVEY', width / 2, y + panelH - 34);
}

/** Small glowing survey reticle around the ship, drawn in screen space over the orbit view. */
export function drawReticle(context, x, y, time) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = 'rgba(111,231,216,0.28)';
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, 0, 54 + Math.sin(time * 1.5) * 2, 0, TAU);
  context.stroke();
  for (let i = 0; i < 4; i += 1) {
    const angle = i * (TAU / 4) + Math.PI / 4;
    context.beginPath();
    context.arc(0, 0, 60, angle - 0.06, angle + 0.06);
    context.stroke();
  }
  context.restore();
}

/** The final expedition debrief: proof that the loop closes, not another gameplay HUD. */
export function drawDebrief(context, debrief, time, width = 1280, height = 720) {
  context.fillStyle = 'rgba(2,6,14,0.58)';
  context.fillRect(0, 0, width, height);
  const x = 168;
  const y = 80;
  const w = 944;
  const h = 560;
  context.fillStyle = 'rgba(7,15,25,0.94)';
  context.fillRect(x, y, w, h);
  context.strokeStyle = 'rgba(111,231,216,0.42)';
  context.lineWidth = 1;
  context.strokeRect(x, y, w, h);
  context.strokeStyle = 'rgba(255,201,120,0.32)';
  context.beginPath();
  context.moveTo(x, y + 4); context.lineTo(x + 260, y + 4); context.stroke();

  context.textAlign = 'left';
  context.fillStyle = 'rgba(111,231,216,0.78)';
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('SURVEY COMMAND // VESPER REACH', x + 36, y + 42);
  context.fillStyle = PALETTE.ink;
  context.font = '300 46px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText('VESTA GATE OPEN', x + 36, y + 88);
  context.fillStyle = PALETTE.teal;
  context.font = '11px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('EXPEDITION COMPLETE  ·  SECTOR 08 UNLOCKED', x + 38, y + 112);

  const stats = [
    ['DATA BANKED', '2,730'],
    ['DAYS ELAPSED', '18 / 20'],
    ['FUEL REMAINING', '6 / 100'],
    ['DISCOVERIES', '12 / 12'],
  ];
  stats.forEach(([label, value], index) => {
    const sx = x + 36 + index * 220;
    context.fillStyle = 'rgba(255,255,255,0.035)';
    context.fillRect(sx, y + 142, 196, 70);
    context.strokeStyle = 'rgba(127,159,177,0.16)';
    context.strokeRect(sx, y + 142, 196, 70);
    context.fillStyle = 'rgba(127,159,177,0.7)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(label, sx + 14, y + 166);
    context.fillStyle = index === 0 ? PALETTE.amber : PALETTE.ink;
    context.font = index === 0 ? '38px "SFMono-Regular", ui-monospace, monospace' : '22px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(value, sx + 14, y + 196);
  });

  context.fillStyle = 'rgba(127,159,177,0.7)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('COMPLETED ROUTE', x + 36, y + 254);
  const route = ['AURELIA', 'CINDER MOON', 'NACRE', 'VESTA GATE'];
  const startX = x + 54;
  const stepX = 238;
  const lineY = y + 294;
  context.strokeStyle = 'rgba(111,231,216,0.48)';
  context.setLineDash([3, 7]);
  context.beginPath();
  context.moveTo(startX, lineY);
  context.lineTo(startX + stepX * 3, lineY);
  context.stroke();
  context.setLineDash([]);
  route.forEach((name, index) => {
    const px = startX + stepX * index;
    context.fillStyle = index === 3 ? PALETTE.amber : PALETTE.teal;
    context.beginPath();
    context.arc(px, lineY, index === 3 ? 6 : 4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(217,237,246,0.8)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.textAlign = 'center';
    context.fillText(name, px, lineY + 20);
    context.textAlign = 'left';
  });
  context.fillStyle = 'rgba(217,237,246,0.55)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('ROUTE 4 / 4  ·  8 JUMPS  ·  0 HULL LOSS', x + 36, y + 348);

  context.fillStyle = 'rgba(127,159,177,0.7)';
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('DISCOVERY ARCHIVE', x + 36, y + 388);
  const entries = [
    ['01', 'WHISPER ARRAY', 'Signal triangulated', '+250'],
    ['02', 'CINDER MOON', 'Silicate vents mapped', '+90'],
    ['03', 'NACRE', 'Deep ice shelf charted', '+140'],
    ['04', 'VESTA GATE', 'Precursor gate opened', '+300'],
  ];
  entries.forEach(([index, name, detail, gain], row) => {
    const ey = y + 414 + row * 28;
    context.fillStyle = 'rgba(111,231,216,0.7)';
    context.font = '8px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(index, x + 38, ey);
    context.fillStyle = PALETTE.ink;
    context.font = '10px "Avenir Next", "Helvetica Neue", sans-serif';
    context.fillText(name, x + 72, ey);
    context.fillStyle = 'rgba(127,159,177,0.7)';
    context.font = '9px "Avenir Next", "Helvetica Neue", sans-serif';
    context.fillText(detail, x + 300, ey);
    context.textAlign = 'right';
    context.fillStyle = PALETTE.amber;
    context.font = '10px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(gain, x + w - 38, ey);
    context.textAlign = 'left';
  });
  context.fillStyle = PALETTE.teal;
  context.font = '9px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('◆ SECTOR 08 TRANSMISSION RECEIVED  ·  NEW SURVEY CONTRACT AVAILABLE', x + 36, y + h - 24);
  const pulse = 0.55 + Math.sin(time * 2) * 0.2;
  context.fillStyle = `rgba(255,201,120,${pulse})`;
  context.fillRect(x + w - 220, y + 36, 3, 3);
}
