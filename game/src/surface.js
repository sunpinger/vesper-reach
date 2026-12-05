// The surface survey: a small side-scrolling rover stage on a procedurally drawn planet
// surface. Drive, jump and collect glowing samples; return to the lander to lift off.
import { ROVER } from './config.js';
import { clamp, noise1 } from './math.js';

export function createSurface(body) {
  const noise = noise1(body.surfaceSeed);
  const terrain = (x) => 548 + Math.sin(x * 0.0062) * 34 + Math.sin(x * 0.017 + 1.4) * 13 + (noise(x * 0.018) - 0.5) * 18;
  const samples = [];
  const total = 5;
  for (let i = 0; i < total; i += 1) {
    const x = 360 + i * 390 + (i % 2) * 60;
    samples.push({ x, y: terrain(x) - 13, taken: false, phase: i * 1.7 });
  }
  return {
    body,
    terrain,
    length: 2480,
    rover: { x: 160, y: terrain(160) - 22, vx: 0, vy: 0, onGround: true, tilt: 0, facing: 1 },
    samples,
    total,
    collected: 0,
    time: 90,
    dust: 0,
    log: [],
    exitPrompt: false,
  };
}

export function updateSurface(surface, input, dt, audio) {
  const events = {};
  const rover = surface.rover;
  const left = input.held('KeyA', 'ArrowLeft');
  const right = input.held('KeyD', 'ArrowRight');
  const jump = input.pressed('Space', 'KeyW', 'ArrowUp');
  const grab = input.pressed('KeyE');
  surface.time = Math.max(0, surface.time - dt);

  const direction = (right ? 1 : 0) - (left ? 1 : 0);
  if (direction !== 0) {
    rover.facing = direction;
    rover.vx += direction * ROVER.accel * dt;
    surface.dust = Math.min(1, surface.dust + dt * 3);
  } else {
    rover.vx *= Math.pow(0.08, dt);
    surface.dust = Math.max(0, surface.dust - dt * 2);
  }
  rover.vx = clamp(rover.vx, -ROVER.speed, ROVER.speed);
  if (jump && rover.onGround) {
    rover.vy = -ROVER.jump;
    rover.onGround = false;
    if (audio) audio.ui();
  }
  rover.vy += ROVER.gravity * dt;
  rover.x = clamp(rover.x + rover.vx * dt, 60, surface.length - 60);
  rover.y += rover.vy * dt;
  const ground = surface.terrain(rover.x) - 22;
  if (rover.y >= ground) {
    rover.y = ground;
    rover.vy = 0;
    rover.onGround = true;
  } else {
    rover.onGround = false;
  }
  rover.tilt = clamp(rover.vx / ROVER.speed, -1, 1) * 0.12;

  if (grab) {
    for (const sample of surface.samples) {
      if (!sample.taken && Math.abs(sample.x - rover.x) < ROVER.sampleRange) {
        sample.taken = true;
        surface.collected += 1;
        surface.log.push({ name: `SAMPLE ${surface.collected}`, detail: surface.body.surfaceName, value: 45 });
        if (audio) audio.discovery();
        events.collected = surface.collected;
        break;
      }
    }
  }

  surface.exitPrompt = rover.x < 210;
  if (surface.exitPrompt && input.pressed('KeyL', 'KeyE', 'Enter')) {
    events.exited = true;
  }
  if (surface.time <= 0 || surface.collected >= surface.total) {
    if (input.pressed('KeyL', 'Enter') || surface.time <= 0) events.exited = true;
  }
  return events;
}
