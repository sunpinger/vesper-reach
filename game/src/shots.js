// The staged frames behind ?shot=cover|map|scan|surface. Every scene is built from the real
// world and drawn by the real renderers, then held still for a screenshot; the same seed always
// gives the same frame.
import { createSurface } from './surface.js';

function mark(system, ids) {
  for (const body of system.bodies) {
    if (ids.includes(body.id)) {
      body.scanned = true;
      body.scan = 1;
    }
  }
  system.scannedCount = system.targets.filter((body) => body.scanned).length;
}

function log(world, entries) {
  world.log = entries.map((entry) => ({ time: entry[0], name: entry[1], detail: entry[2], reward: entry[3] }));
}

export function stageShot(name, world) {
  const system = world.system;
  world.screen = 'play';
  world.mode = 'orbit';
  world.surface = null;
  if (name === 'menu') {
    world.screen = 'title';
    mark(system, ['aurelia', 'cinder', 'whisper']);
    world.data = 1840;
    world.credits = 320;
    world.elapsed = 5216;
    world.ship.x = 4050;
    world.ship.y = 1800;
    world.ship.angle = -0.78;
    world.ship.vx = 74;
    world.ship.vy = -28;
    world.ship.fuel = 62;
    world.ship.hull = 94;
    world.ship.thrusting = true;
    world.ship.boosting = true;
    world.ship.scanning = system.targets.find((body) => body.id === 'aurelia');
    world.ship.scanProgress = 0.64;
    world.orbitFind = { kicker: 'ORBITAL FIND', name: 'AURELIA', detail: 'Ring ice, helium-3 traces · +120 DATA', route: 'NEW ROUTE: 6-FUEL DRIFT TO WHISPER ARRAY' };
    world.camera.x = 4300;
    world.camera.y = 1510;
    world.camera.zoom = 0.80;
    log(world, [
      ['14:22', 'AURELIA', 'Ring ice, helium-3 traces', 120],
      ['14:19', 'WHISPER ARRAY', 'Signal triangulated', 250],
      ['14:11', 'CINDER MOON', 'Silicate vents mapped', 90],
    ]);
  } else if (name === 'cover') {
    mark(system, ['aurelia', 'cinder', 'whisper']);
    world.data = 1840;
    world.credits = 320;
    world.elapsed = 5216;
    world.ship.x = 4050;
    world.ship.y = 1800;
    world.ship.angle = -0.78;
    world.ship.vx = 74;
    world.ship.vy = -28;
    world.ship.fuel = 62;
    world.ship.hull = 94;
    world.ship.thrusting = true;
    world.ship.boosting = true;
    world.ship.scanning = system.targets.find((body) => body.id === 'aurelia');
    world.ship.scanProgress = 0.64;
    world.orbitFind = { kicker: 'ORBITAL FIND', name: 'AURELIA', detail: 'Ring ice, helium-3 traces · +120 DATA', route: 'NEW ROUTE: 6-FUEL DRIFT TO WHISPER ARRAY' };
    world.camera.x = 4300;
    world.camera.y = 1510;
    world.camera.zoom = 0.80;
    log(world, [
      ['14:22', 'AURELIA', 'Ring ice, helium-3 traces', 120],
      ['14:19', 'WHISPER ARRAY', 'Signal triangulated', 250],
      ['14:11', 'CINDER MOON', 'Silicate vents mapped', 90],
    ]);
  } else if (name === 'map') {
    world.mode = 'map';
    mark(system, ['aurelia', 'cinder', 'whisper', 'ember']);
    world.data = 2010;
    world.credits = 365;
    world.elapsed = 6040;
    world.ship.x = 3320;
    world.ship.y = 2100;
    world.ship.angle = 0.4;
    world.ship.fuel = 71;
    world.ship.hull = 92;
    world.selected = system.targets.find((body) => body.id === 'gate');
    world.camera.x = system.station.x;
    world.camera.y = system.station.y;
    world.camera.zoom = 0.82;
    log(world, [
      ['15:04', 'VESTA GATE', 'Resonance echo on long-range', 0],
      ['14:52', 'EMBER', 'Rare-earth plume detected', 150],
      ['14:22', 'AURELIA', 'Ring ice, helium-3 traces', 120],
    ]);
  } else if (name === 'scan') {
    mark(system, ['aurelia', 'cinder', 'whisper', 'ember']);
    world.data = 2210;
    world.credits = 410;
    world.elapsed = 6890;
    const nacre = system.targets.find((body) => body.id === 'nacre');
    world.ship.x = nacre.x - 340;
    world.ship.y = nacre.y - 250;
    world.ship.angle = 0.63;
    world.ship.vx = 18;
    world.ship.vy = -4;
    world.ship.fuel = 48;
    world.ship.hull = 89;
    world.ship.thrusting = true;
    world.ship.boosting = true;
    world.ship.scanning = nacre;
    world.ship.scanProgress = 0.72;
    world.camera.x = nacre.x - 160;
    world.camera.y = nacre.y - 40;
    world.camera.zoom = 1.12;
    world.selected = nacre;
    log(world, [
      ['16:02', 'NACRE', 'Ice shelf survey underway', 0],
      ['15:47', 'ANOMALY', 'Cryo-volcanic plume', 60],
      ['15:04', 'VESTA GATE', 'Resonance echo on long-range', 0],
    ]);
  } else if (name === 'debrief') {
    mark(system, system.targets.map((body) => body.id));
    world.data = 2730;
    world.credits = 490;
    world.elapsed = 86400;
    world.ship.fuel = 6;
    world.ship.hull = 72;
    world.camera.x = system.targets.find((body) => body.id === 'gate').x - 80;
    world.camera.y = system.targets.find((body) => body.id === 'gate').y - 40;
    world.camera.zoom = 0.88;
    world.ship.x = system.camera?.x ?? system.targets.find((body) => body.id === 'gate').x + 280;
    world.ship.y = system.targets.find((body) => body.id === 'gate').y + 140;
    world.ship.angle = -2.4;
    world.screen = 'debrief';
    world.debrief = {
      data: '2,730', days: '18 / 20', fuel: '6 / 100', discoveries: '12 / 12',
      route: ['AURELIA', 'CINDER MOON', 'NACRE', 'VESTA GATE'],
    };
    log(world, [
      ['18:44', 'VESTA GATE', 'Precursor gate opened', 300],
      ['18:31', 'NACRE', 'Deep ice shelf charted', 140],
      ['17:58', 'CINDER MOON', 'Silicate vents mapped', 90],
      ['17:32', 'WHISPER ARRAY', 'Signal triangulated', 250],
    ]);
  } else if (name === 'surface') {
    mark(system, ['aurelia', 'cinder', 'whisper', 'ember', 'nacre']);
    world.data = 2400;
    world.credits = 445;
    world.elapsed = 7360;
    world.ship.fuel = 78;
    world.ship.hull = 88;
    const ember = system.targets.find((body) => body.id === 'ember');
    world.surface = createSurface(ember);
    world.surface.rover.x = 980;
    world.surface.rover.y = world.surface.terrain(980) - 22;
    world.surface.collected = 3;
    world.surface.samples[0].taken = true;
    world.surface.samples[1].taken = true;
    world.surface.samples[3].taken = true;
    world.mode = 'surface';
    world.selected = ember;
    log(world, [
      ['17:12', 'SAMPLE 3', 'Rare-earth crystal sealed', 45],
      ['17:08', 'SAMPLE 2', 'Basalt glass secured', 45],
      ['17:03', 'SAMPLE 1', 'Sulfur nodule sealed', 45],
      ['16:58', 'ASH PLAIN', 'Landing zone marked', 0],
    ]);
  }
  world.toast = null;
  return world;
}
