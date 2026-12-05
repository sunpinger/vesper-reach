// The whole mutable world in one small object, plus the log helper every scene shares.
import { createEffects } from './render/effects.js';
import { createShip } from './ship.js';
import { createSystem } from './system.js';

export function createWorld() {
  const system = createSystem();
  return {
    system,
    ship: createShip(),
    effects: createEffects(),
    surface: null,
    mode: 'orbit',
    screen: 'title',
    data: 0,
    credits: 0,
    samples: 0,
    elapsed: 0,
    log: [],
    selected: system.bodies[0],
    camera: { x: system.station.x, y: system.station.y, zoom: 0.82, shake: 0 },
    toast: null,
  };
}

export function clockLabel(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const rest = String(total % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

export function addLog(world, entry) {
  world.log.unshift({ time: clockLabel(world.elapsed), ...entry });
  if (world.log.length > 9) world.log.length = 9;
}
