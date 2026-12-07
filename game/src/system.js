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
    ring: true, tint: '#d99a56', atmosphere: '#ffc47a', seed: 11, reward: 120,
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
    ring: false, tint: '#64c8ef', atmosphere: '#9ff3ff', seed: 37, reward: 140,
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

/** Small charted rocks and moons that make the Reach feel inhabited; they are scenery, not survey contracts. */
const MINOR_WORLDS = [
  { name: 'VERGE-2', kind: 'ice', x: 3940, y: 1370, radius: 50, tint: '#9fe6f2' },
  { name: 'TALOS-3', kind: 'ice', x: 1080, y: 2060, radius: 72, tint: '#73d7ff' },
  { name: 'KHEPRI', kind: 'rock', x: 2150, y: 780, radius: 58, tint: '#d7b06a' },
  { name: 'NOMAD', kind: 'ice', x: 3060, y: 940, radius: 42, tint: '#b8f2ff' },
  { name: 'ORISON', kind: 'ocean', x: 5180, y: 850, radius: 96, tint: '#58c7ff' },
  { name: 'SABLE', kind: 'volcanic', x: 6250, y: 1980, radius: 84, tint: '#ff8b5c' },
  { name: 'PERIHELION', kind: 'rock', x: 6550, y: 3380, radius: 64, tint: '#d79c77' },
  { name: 'MORROW', kind: 'ice', x: 5660, y: 4210, radius: 78, tint: '#8fe3f0' },
  { name: 'LATTICE', kind: 'gas', x: 4230, y: 4300, radius: 132, tint: '#ffd08a' },
  { name: 'HOLLOW', kind: 'rock', x: 2850, y: 4380, radius: 52, tint: '#b6a18a' },
  { name: 'PELAGIC', kind: 'ocean', x: 2050, y: 3980, radius: 90, tint: '#4fb8ee' },
  { name: 'RIFT-9', kind: 'volcanic', x: 1180, y: 3700, radius: 66, tint: '#ff7958' },
  { name: 'ANVIL', kind: 'rock', x: 760, y: 2980, radius: 74, tint: '#c7a68c' },
  { name: 'MERIDIAN', kind: 'ice', x: 980, y: 1420, radius: 56, tint: '#96e8ff' },
  { name: 'CALDERA', kind: 'volcanic', x: 2320, y: 2460, radius: 48, tint: '#ff9a6a' },
  { name: 'VANTAGE', kind: 'rock', x: 3000, y: 2950, radius: 40, tint: '#d8bc9e' },
  { name: 'SERAPH', kind: 'gas', x: 4700, y: 2860, radius: 118, tint: '#f0c97a' },
  { name: 'TIDEWELL', kind: 'ocean', x: 4020, y: 3300, radius: 62, tint: '#67d9ee' },
  { name: 'LAST LIGHT', kind: 'ice', x: 1800, y: 4880, radius: 50, tint: '#d5f7ff' },
  { name: 'THE NEEDLE', kind: 'rock', x: 5920, y: 520, radius: 36, tint: '#b9a88f' },
  { name: 'ESPER', kind: 'ice', x: 2680, y: 1120, radius: 54, tint: '#8fe6f4' },
  { name: 'KIRIN', kind: 'gas', x: 5050, y: 2100, radius: 128, tint: '#e6b56e' },
  { name: 'THALASSA', kind: 'ocean', x: 6150, y: 2700, radius: 88, tint: '#5fc8ee' },
  { name: 'BLACKWELL', kind: 'rock', x: 5400, y: 1500, radius: 46, tint: '#b69e86' },
  { name: 'SUNWARD', kind: 'volcanic', x: 3250, y: 1880, radius: 38, tint: '#ff8f67' },
  { name: 'CANTICLE', kind: 'gas', x: 1420, y: 2500, radius: 106, tint: '#f0c97c' },
  { name: 'TARNWICK', kind: 'ice', x: 800, y: 4200, radius: 60, tint: '#b5edff' },
  { name: 'OKAPI', kind: 'rock', x: 3850, y: 2100, radius: 34, tint: '#cabb9e' },
  { name: 'VIGIL', kind: 'gas', x: 3730, y: 1040, radius: 74, tint: '#dda9e8' },
  { name: 'MORROW-2', kind: 'ice', x: 6200, y: 4200, radius: 64, tint: '#aee9f2' },
  { name: 'KESTREL ROCK', kind: 'rock', x: 3500, y: 2790, radius: 28, tint: '#c3b09b' },
  { name: 'AURORA SHOAL', kind: 'ice', x: 2400, y: 3320, radius: 82, tint: '#9fdcf0' },
  { name: 'THE ANVIL', kind: 'volcanic', x: 4750, y: 4750, radius: 96, tint: '#e98a64' },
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
  const minors = MINOR_WORLDS.map((body, index) => ({
    ...body,
    index: bodies.length + index,
    scanned: true,
    scan: 1,
    visited: false,
    samples: 0,
    minor: true,
    resourceBars: [],
    surfaceSeed: 900 + index * 31,
    log: 'Minor body',
    reward: 0,
    lore: 'A minor body in the Vesper Reach.',
    surface: false,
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
    bodies: [...bodies, ...minors],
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
