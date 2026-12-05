// The Vesper Reach sector: its star, station, seven survey targets and every piece of lore
// attached to them. Pure data plus a little book-keeping; nothing here draws.
import { SECTOR } from './config.js';
import { mulberry32 } from './math.js';

export const BODY_KINDS = {
  gas: { label: 'GAS GIANT', colour: '#e8c48f' },
  ice: { label: 'ICE WORLD', colour: '#8fdcff' },
  rock: { label: 'BARREN WORLD', colour: '#b6a38e' },
  volcanic: { label: 'VOLCANIC WORLD', colour: '#ff9b6a' },
  ocean: { label: 'OCEAN WORLD', colour: '#6fbfff' },
  relic: { label: 'ANOMALY', colour: '#d6a8ff' },
  gate: { label: 'PRECURSOR GATE', colour: '#8ff5ff' },
};

/**
 * The seven survey targets, laid out as a loose spiral around the star. Coordinates are in
 * sector space; the ship starts docked at the Wayfarer and every body is reachable on one tank
 * if the pilot scans the refuelling blooms on the way.
 */
const TARGETS = [
  {
    id: 'aurelia', name: 'AURELIA', kind: 'gas', x: 4650, y: 1450, radius: 372,
    ring: true, tint: '#e7c08b', atmosphere: '#ffd6a0', seed: 11, reward: 120,
    resources: [['HELIUM-3', 0.74], ['HYDROGEN', 0.58], ['RING ICE', 0.46]],
    lore: 'A banded giant with a bright ring of frozen volatiles. Its upper atmosphere is laced with helium-3.',
    log: 'Ring ice, helium-3 traces',
    surface: false,
  },
  {
    id: 'cinder', name: 'CINDER MOON', kind: 'rock', x: 2750, y: 1580, radius: 148,
    ring: false, tint: '#a99b86', atmosphere: null, seed: 23, reward: 90,
    resources: [['SILICATES', 0.81], ['IRON', 0.63], ['TRACE WATER', 0.19]],
    lore: 'A tidally locked moon of bare rock. Ancient vent fields still breathe warm silicate dust into the dark.',
    log: 'Silicate vents mapped',
    surface: true, surfaceName: 'RIDGE BASIN',
  },
  {
    id: 'nacre', name: 'NACRE', kind: 'ice', x: 5350, y: 3180, radius: 236,
    ring: false, tint: '#a8e5ff', atmosphere: '#9fe9ff', seed: 37, reward: 140,
    resources: [['WATER ICE', 0.92], ['AMMONIA', 0.44], ['CLATHRATES', 0.31]],
    lore: 'A pale ice world under a thin, glittering atmosphere. The surface sings with cracking frost.',
    log: 'Deep ice shelf charted',
    surface: true, surfaceName: 'FROST SHELF',
  },
  {
    id: 'ember', name: 'EMBER', kind: 'volcanic', x: 1800, y: 3000, radius: 282,
    ring: false, tint: '#d97858', atmosphere: '#ff9f70', seed: 41, reward: 150,
    resources: [['BASALT', 0.77], ['SULFUR', 0.69], ['RARE EARTHS', 0.38]],
    lore: 'A young, angry world of black basalt and slow orange rivers. Its vents throw rare-earth ash into orbit.',
    log: 'Rare-earth plume detected',
    surface: true, surfaceName: 'ASH PLAIN',
  },
  {
    id: 'lumen', name: 'LUMEN', kind: 'ocean', x: 3580, y: 3740, radius: 330,
    ring: false, tint: '#69b9e8', atmosphere: '#8fd8ff', seed: 53, reward: 160,
    resources: [['OXYGEN', 0.86], ['BIOMASS', 0.61], ['DEUTERIUM', 0.27]],
    lore: 'A blue world with continents of drifting weed and a sky full of lightning. Something in the water glows.',
    log: 'Bioluminescent bloom',
    surface: true, surfaceName: 'SHELF SEA',
  },
  {
    id: 'whisper', name: 'WHISPER ARRAY', kind: 'relic', x: 4380, y: 3700, radius: 118,
    ring: true, tint: '#c79dff', atmosphere: '#d9b4ff', seed: 67, reward: 250,
    resources: [['ALLOY', 0.55], ['SIGNAL', 0.97], ['UNKNOWN', 0.42]],
    lore: 'A ring of black monoliths, still warm. Its carrier wave repeats a single coordinate: the gate.',
    log: 'Signal triangulated',
    surface: false,
  },
  {
    id: 'gate', name: 'VESTA GATE', kind: 'gate', x: 1450, y: 1120, radius: 196,
    ring: true, tint: '#83e9e0', atmosphere: '#a8fff6', seed: 79, reward: 300,
    resources: [['EXOTIC MATTER', 0.99], ['GATE ALLOY', 0.76], ['CHRONO SIGNAL', 0.51]],
    lore: 'A precursor gate half-buried in a drifting shoal. The inner ring turns against the stars.',
    log: 'Gate resonance locked',
    surface: false,
  },
];

const STATION = {
  id: 'wayfarer', name: 'WAYFARER STATION', kind: 'station', x: 3320, y: 2280, radius: 112,
  tint: '#9bd6c7', ring: false, seed: 3, reward: 0,
  resources: [], lore: 'A ring station and the only fuel stop in the Reach.', log: 'Docked for refit',
};

export function createSystem() {
  const bodies = TARGETS.map((body, index) => ({
    ...body,
    index,
    scanned: false,
    scan: 0,
    visited: false,
    samples: 0,
    resourceBars: body.resources.map(([name, value]) => ({ name, value })),
    surfaceSeed: body.seed * 7919 + 13,
  }));
  const random = mulberry32(90421);
  const asteroids = [];
  for (let i = 0; i < 120; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 700 + random() * 2500;
    asteroids.push({
      x: SECTOR.width / 2 + Math.cos(angle) * radius,
      y: SECTOR.height / 2 + Math.sin(angle) * radius * 0.72,
      size: 3 + random() * 12,
      drift: random() * Math.PI * 2,
      speed: 2 + random() * 8,
    });
  }
  return {
    star: { x: SECTOR.width / 2, y: SECTOR.height / 2 + 120, radius: 420 },
    station: { ...STATION, scanned: true, scan: 1, visited: true, resourceBars: [] },
    bodies,
    targets: bodies.filter((body) => body.kind !== 'station'),
    asteroids,
    scannedCount: 0,
  };
}

export function nearestBody(system, x, y, range = Infinity) {
  let best = null;
  let bestDistance = range;
  for (const body of system.targets) {
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDistance) {
      best = body;
      bestDistance = d;
    }
  }
  return best;
}

export function stationDistance(system, x, y) {
  return Math.hypot(system.station.x - x, system.station.y - y) - system.station.radius;
}

/** Mark a body surveyed, award its data and return the log entry the HUD should show. */
export function completeScan(system, body) {
  if (body.scanned) return null;
  body.scanned = true;
  body.scan = 1;
  system.scannedCount += 1;
  return {
    name: body.name,
    detail: body.log,
    reward: body.reward,
    data: body.reward,
  };
}
