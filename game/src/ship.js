// The Kestrel's flight model and the scan beam. A small, readable simulation: turn, thrust,
// drag, a little gravity from the star, and a survey laser that only takes a reading when the
// ship is close enough to the body. It returns events for the shell to translate into sound and UI.
import { FIELD, SCAN, SHIP, SECTOR } from './config.js';
import { clamp, TAU, wrapAngle } from './math.js';
import { completeScan, nearestBody, stationDistance } from './system.js';

export function createShip() {
  return {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100, speed: 0,
    thrusting: false, boosting: false, scanning: null, scanProgress: 0,
    pulse: 0, trailTimer: 0, damageFlash: 0,
  };
}

export function resetShip(ship, system) {
  ship.x = system.station.x + 210;
  ship.y = system.station.y + 30;
  ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
  ship.fuel = 100; ship.hull = 100; ship.speed = 0;
  ship.thrusting = false; ship.boosting = false; ship.scanning = null; ship.scanProgress = 0;
  ship.pulse = 0; ship.trailTimer = 0; ship.damageFlash = 0;
}

/**
 * Advance the ship one fixed step. Returns an event object: { scanned?, docked?, fuelEmpty?,
 * hit? } where scanned is the body just surveyed.
 */
export function updateShip(ship, system, input, dt, audio) {
  const events = {};
  const turnLeft = input.held('KeyA', 'ArrowLeft');
  const turnRight = input.held('KeyD', 'ArrowRight');
  const forward = input.held('KeyW', 'ArrowUp');
  const reverse = input.held('KeyS', 'ArrowDown');
  const boost = input.held('ShiftLeft', 'ShiftRight');

  if (turnLeft) ship.angle -= SHIP.turn * dt;
  if (turnRight) ship.angle += SHIP.turn * dt;

  let fuelUse = 0;
  ship.thrusting = false;
  ship.boosting = false;
  if (ship.fuel > 0 && (forward || reverse)) {
    const direction = forward ? 1 : -0.42;
    const thrust = SHIP.accel * (forward ? 1 : 0.55) * (boost ? SHIP.boost : 1);
    ship.vx += Math.cos(ship.angle) * thrust * direction * dt;
    ship.vy += Math.sin(ship.angle) * thrust * direction * dt;
    ship.thrusting = true;
    ship.boosting = forward && boost;
    fuelUse += SHIP.fuelBurn * (forward ? 1 : 0.5) * (boost ? SHIP.boostBurn / SHIP.fuelBurn : 1);
  }

  // The star pulls gently: enough to feel, never enough to trap a careful pilot.
  const dx = system.star.x - ship.x;
  const dy = system.star.y - ship.y;
  const distanceToStar = Math.max(1, Math.hypot(dx, dy));
  const pull = 9000 / (distanceToStar * distanceToStar);
  ship.vx += (dx / distanceToStar) * pull * dt;
  ship.vy += (dy / distanceToStar) * pull * dt;

  const drag = Math.pow(SHIP.drag, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;
  const maxSpeed = ship.boosting ? SHIP.boostSpeed : SHIP.maxSpeed;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, SECTOR.margin, SECTOR.width - SECTOR.margin);
  ship.y = clamp(ship.y + ship.vy * dt, SECTOR.margin, SECTOR.height - SECTOR.margin);
  ship.speed = Math.hypot(ship.vx, ship.vy);
  ship.fuel = clamp(ship.fuel - fuelUse * dt, 0, 100);
  if (ship.fuel <= 0 && fuelUse > 0) events.fuelEmpty = true;
  ship.pulse += dt;

  // Collision with a body: push the hull out and scrub most of the speed.
  for (const body of system.bodies) {
    const bx = ship.x - body.x;
    const by = ship.y - body.y;
    const d = Math.hypot(bx, by);
    const floor = body.radius + 22;
    if (d < floor && d > 0.01) {
      ship.x = body.x + (bx / d) * floor;
      ship.y = body.y + (by / d) * floor;
      const inward = ship.vx * (bx / d) + ship.vy * (by / d);
      if (inward < 0) {
        ship.vx -= inward * (bx / d) * 1.2;
        ship.vy -= inward * (by / d) * 1.2;
        if (-inward > 180) {
          ship.hull = clamp(ship.hull - Math.min(12, -inward / 45), 0, 100);
          ship.damageFlash = 0.45;
          events.hit = true;
          if (audio) audio.warning();
        }
      }
    }
  }

  // Scan the nearest body when close enough. Hold Space; progress is deterministic.
  const near = nearestBody(system, ship.x, ship.y, SCAN.range + 80);
  const nearSurface = near ? Math.hypot(ship.x - near.x, ship.y - near.y) - near.radius : Infinity;
  if (near && nearSurface < SCAN.range && !near.scanned && input.held('Space') && ship.fuel > 0) {
    ship.scanning = near;
    ship.scanProgress += dt / SCAN.hold;
    if (ship.scanProgress >= 1) {
      const entry = completeScan(system, near);
      ship.scanProgress = 0;
      ship.scanning = null;
      events.scanned = entry;
      if (audio) audio.discovery();
    }
  } else {
    ship.scanning = near && !near.scanned ? near : null;
    ship.scanProgress = 0;
  }

  if (stationDistance(system, ship.x, ship.y) < 26) {
    events.docked = true;
  }
  return events;
}
