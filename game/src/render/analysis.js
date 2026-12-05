// A small screen-space readout that appears while the survey laser is locked: the target's
// composition and the signal strength. It is drawn over the orbit view, not in world space.
import { PALETTE } from '../config.js';

export function drawAnalysis(context, body, progress, width = 1280, height = 720) {
  if (!body || progress <= 0) return;
  const panelW = 292;
  const panelH = 196;
  const x = width - panelW - 28;
  const y = height - panelH - 108;
  context.save();
  context.fillStyle = 'rgba(6,15,24,0.72)';
  context.fillRect(x, y, panelW, panelH);
  context.strokeStyle = 'rgba(111,231,216,0.28)';
  context.strokeRect(x, y, panelW, panelH);
  context.fillStyle = PALETTE.teal;
  context.font = '8px "SFMono-Regular", ui-monospace, monospace';
  context.textAlign = 'left';
  context.fillText('SURVEY ANALYSIS', x + 16, y + 24);
  context.fillStyle = 'rgba(217,237,246,0.78)';
  context.font = '10px "Avenir Next", "Helvetica Neue", sans-serif';
  context.fillText(body.name, x + 16, y + 42);
  context.textAlign = 'right';
  context.fillStyle = PALETTE.amber;
  context.font = '10px "SFMono-Regular", ui-monospace, monospace';
  context.fillText(`${Math.round(progress * 100)}%`, x + panelW - 16, y + 42);

  const rows = body.resourceBars?.length ? body.resourceBars : [{ name: 'SIGNAL', value: progress }];
  rows.slice(0, 3).forEach((row, index) => {
    const ry = y + 72 + index * 26;
    context.textAlign = 'left';
    context.fillStyle = 'rgba(127,159,177,0.8)';
    context.font = '7px "SFMono-Regular", ui-monospace, monospace';
    context.fillText(row.name, x + 16, ry);
    context.fillStyle = 'rgba(255,255,255,0.08)';
    context.fillRect(x + 124, ry - 7, 94, 3);
    context.fillStyle = row.value > 0.7 ? PALETTE.amber : PALETTE.teal;
    context.fillRect(x + 124, ry - 7, 94 * row.value * (index === 0 ? progress : 1), 3);
    context.textAlign = 'right';
    context.fillStyle = 'rgba(217,237,246,0.65)';
    context.fillText(`${Math.round(row.value * 100)}`, x + panelW - 16, ry);
  });
  context.textAlign = 'left';
  context.fillStyle = 'rgba(255,201,120,0.8)';
  context.font = '7px "SFMono-Regular", ui-monospace, monospace';
  context.fillText('SIGNAL LOCK', x + 16, y + panelH - 30);
  context.fillStyle = 'rgba(255,255,255,0.08)';
  context.fillRect(x + 86, y + panelH - 34, panelW - 106, 3);
  context.fillStyle = PALETTE.teal;
  context.fillRect(x + 86, y + panelH - 34, (panelW - 106) * progress, 3);
  context.restore();
}
