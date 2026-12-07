// Boot and the one loop. Everything runs on a fixed 1/60 s step and draws at display rate; the
// URL may stage a scene (?shot=cover|map|scan|surface) for a screenshot. The game keeps its own
// state in state.js and only the shell here decides which view is on screen.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createBackdrop, drawBackdrop } from './backdrop.js';
import { createInput } from './input.js';
import { createHUD } from './hud.js';
import { addLog, createWorld } from './state.js';
import { createSurface, updateSurface } from './surface.js';
import { updateShip } from './ship.js';
import { completeScan, nearestBody, stationDistance } from './system.js';
import { emitDiscovery, emitScanRing, emitThrust, updateEffects } from './render/effects.js';
import { drawOrbit } from './render/orbit.js';
import { drawMap, pickBody } from './render/map.js';
import { drawSurface } from './render/surface.js';
import { drawDebrief, drawEndScreen, drawPauseScreen, drawReticle, drawTitleScreen } from './render/screens.js';
import { stageShot } from './shots.js';
import { clamp } from './math.js';

const canvas = document.getElementById('space');
const context = canvas.getContext('2d');
const hud = createHUD();
const input = createInput(canvas);
const world = createWorld();
const backdrop = createBackdrop();
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const view = { width: 0, height: 0, scale: 1, x: 0, y: 0 };

function resize() {
  const ratio = window.devicePixelRatio || 1;
  view.width = Math.round(window.innerWidth * ratio);
  view.height = Math.round(window.innerHeight * ratio);
  canvas.width = view.width;
  canvas.height = view.height;
  view.scale = Math.min(view.width / FIELD.width, view.height / FIELD.height);
  view.x = (view.width - FIELD.width * view.scale) / 2;
  view.y = (view.height - FIELD.height * view.scale) / 2;
}
resize();
window.addEventListener('resize', resize);

function cameraForShot(name) {
  return { x: world.camera.x, y: world.camera.y, zoom: world.camera.zoom, shake: 0 };
}

function drawFrame(time) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#02060e';
  context.fillRect(0, 0, view.width, view.height);
  context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

  if (world.mode === 'map') {
    if (input.takeClick()) {
      const picked = pickBody(world.system, input.pointer.x, input.pointer.y);
      if (picked) world.selected = picked;
    }
    drawMap(context, world.system, world.ship, world.selected, time);
  } else if (world.mode === 'surface' && world.surface) {
    const cameraX = clamp(world.surface.rover.x - 640, 0, world.surface.length - 1280);
    drawSurface(context, world.surface, cameraX, time);
  } else {
    drawBackdrop(context, backdrop, world.camera, time);
    drawOrbit(context, world, world.camera, time);
    const shipX = (FIELD.width / 2) + (world.ship.x - world.camera.x) * world.camera.zoom;
    const shipY = (FIELD.height / 2) + (world.ship.y - world.camera.y) * world.camera.zoom;
    drawReticle(context, shipX, shipY, time);
  }

  if (world.screen === 'title') drawTitleScreen(context, time);
  if (world.screen === 'debrief' && world.debrief) drawDebrief(context, world.debrief, time);
  if (world.screen === 'paused') drawPauseScreen(context);
  if (world.screen === 'won' || world.screen === 'lost') {
    drawEndScreen(context, world.screen === 'won', {
      scanned: world.system.scannedCount,
      data: world.data,
      samples: world.samples,
      time: clockString(world.elapsed),
    });
  }
}

function clockString(seconds) {
  const total = Math.floor(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function updateHUD() {
  hud.sync(world);
  if (world.mode === 'surface' && world.surface) {
    const surface = world.surface;
    hud.setScan(surface.body, surface.collected / surface.total, `SAMPLES  ${surface.collected} / ${surface.total}   ·   ${Math.ceil(surface.time)}S`);
    return;
  }
  const near = nearestBody(world.system, world.ship.x, world.ship.y, 260);
  if (world.ship.scanning) {
    hud.setScan(world.ship.scanning, world.ship.scanProgress, world.ship.scanProgress >= 0.99 ? 'SURVEY COMPLETE' : 'HOLD SPACE TO SCAN');
  } else if (near) {
    hud.setScan(near, near.scanned ? 1 : 0, near.scanned ? 'SURVEY COMPLETE' : 'HOLD SPACE TO SCAN');
  } else if (stationDistance(world.system, world.ship.x, world.ship.y) < 160) {
    hud.setScan({ name: 'WAYFARER' }, 1, 'DOCKED · REFUELLING');
  } else {
    hud.setScan(null, 0, 'NO TARGET IN RANGE');
  }
}

function updateOrbit(dt) {
  const events = updateShip(world.ship, world.system, input, dt, audio);
  if (world.ship.thrusting) {
    emitThrust(world.effects, world.ship);
    if (Math.random() < 0.3 && world.ship.boosting) emitThrust(world.effects, world.ship);
  }
  if (events.scanned) {
    const body = world.system.targets.find((target) => target.name === events.scanned.name);
    if (body) emitDiscovery(world.effects, body.x, body.y);
    world.data += events.scanned.reward;
    addLog(world, events.scanned);
    hud.toast(events.scanned);
    world.toast = events.scanned;
  }
  if (events.hit) {
    world.toast = null;
    hud.toast({ name: 'HULL IMPACT', detail: 'Micrometeorite strike', reward: 0 });
  }
  if (events.docked) {
    world.ship.fuel = Math.min(100, world.ship.fuel + dt * 24);
    world.credits += 0;
    if (world.system.scannedCount >= 7 && world.ship.fuel > 99) {
      world.screen = 'won';
      addLog(world, { name: 'VESTA GATE', detail: 'Gate resonance locked', reward: 0 });
    }
  }
  if (world.ship.fuel <= 0) {
    world.driftTimer = (world.driftTimer ?? 0) + dt;
    if ((world.driftTimer > 10 && world.ship.speed < 40) || world.ship.hull <= 0) world.screen = 'lost';
  } else {
    world.driftTimer = 0;
  }
  if (events.fuelEmpty) hud.toast({ name: 'FUEL CRITICAL', detail: 'Thrust offline', reward: 0 });
  if (world.ship.hull <= 0) world.screen = 'lost';

  // Camera follows with a little look-ahead in the direction of travel.
  const targetX = world.ship.x + clamp(world.ship.vx * 0.55, -190, 190);
  const targetY = world.ship.y + clamp(world.ship.vy * 0.55, -140, 140);
  world.camera.x += (targetX - world.camera.x) * Math.min(1, dt * 2.4);
  world.camera.y += (targetY - world.camera.y) * Math.min(1, dt * 2.4);
  world.camera.zoom += (0.82 - world.camera.zoom) * Math.min(1, dt * 1.8);
  world.camera.shake = Math.max(0, world.camera.shake - dt * 6);
}

function updateSurfaceMode(dt) {
  const surface = world.surface;
  const events = updateSurface(surface, input, dt, audio);
  if (events.collected) {
    world.samples += 1;
    world.data += 45;
    addLog(world, { name: `SAMPLE ${events.collected}`, detail: surface.body.surfaceName, reward: 45 });
    hud.toast({ name: `SAMPLE ${events.collected}`, detail: surface.body.surfaceName, reward: 45 });
  }
  if (events.exited) {
    world.data += surface.collected * 45;
    world.mode = 'orbit';
    world.surface = null;
    addLog(world, { name: surface.body.name, detail: 'Lift-off complete', reward: 0 });
  }
}

function update(dt) {
  world.elapsed += dt;
  if (world.mode === 'surface') updateSurfaceMode(dt);
  else if (world.screen === 'play') {
    if (input.pressed('KeyM', 'Tab')) { world.mode = 'map'; hud.setVisible(false); }
    else updateOrbit(dt);
    const near = nearestBody(world.system, world.ship.x, world.ship.y, 280);
    if (near && near.scanned && near.surface && stationDistance(world.system, world.ship.x, world.ship.y) > 50) {
      hud.prompt('E', `LAND ON ${near.name}`);
      if (input.pressed('KeyE')) {
        world.surface = createSurface(near);
        world.mode = 'surface';
        addLog(world, { name: near.name, detail: `Landed at ${near.surfaceName}`, reward: 0 });
        hud.prompt(null);
      }
    } else {
      hud.prompt(null);
    }
  }
  updateEffects(world.effects, dt);
  updateHUD();
}

function handleKeys() {
  if (world.screen === 'title' && input.pressed('Enter', 'Space')) {
    audio.unlock();
    world.screen = 'play';
    world.data = 0;
    world.credits = 0;
    world.samples = 0;
    world.elapsed = 0;
    world.log = [];
    world.system.scannedCount = 0;
    for (const body of world.system.bodies) { body.scanned = false; body.scan = 0; }
    world.ship.x = world.system.station.x + 210;
    world.ship.y = world.system.station.y + 30;
    world.ship.vx = 0; world.ship.vy = 0; world.ship.fuel = 100; world.ship.hull = 100;
    world.camera.x = world.ship.x; world.camera.y = world.ship.y;
    hud.setBoot(true);
    hud.setVisible(true);
    addLog(world, { name: 'WAYFARER', detail: 'Survey licence granted', reward: 0 });
  } else if (world.screen === 'play' || world.screen === 'paused') {
    if (input.pressed('Escape')) {
      world.screen = world.screen === 'paused' ? 'play' : 'paused';
      hud.setVisible(world.screen !== 'paused');
    }
    if (world.mode === 'map' && input.pressed('KeyM', 'Tab')) { world.mode = 'orbit'; hud.setVisible(true); }
  } else if (world.screen === 'won' || world.screen === 'lost') {
    if (input.pressed('Enter')) {
      world.screen = 'title';
      hud.setVisible(false);
      hud.setBoot(true);
    }
  }
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    if (world.screen === 'play' && world.mode !== 'map') update(STEP);
    else if (world.screen === 'play' && world.mode === 'map') updateHUD();
    accumulator -= STEP;
  }
  handleKeys();
  input.endFrame();
  drawFrame(now / 1000);
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot, world);
  hud.setBoot(true);
  hud.setVisible(shot !== 'title' && shot !== 'map' && shot !== 'debrief');
  hud.sync(world);
  updateHUD();
  let painted = 0;
  function paintShot() {
    drawFrame(0.7);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
} else {
  hud.setVisible(false);
  requestAnimationFrame((now) => {
    last = now;
    hud.setBoot(true);
    requestAnimationFrame(frame);
  });
}

window.addEventListener('keydown', () => audio.unlock(), { once: true });
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
