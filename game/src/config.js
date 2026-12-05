// Every tuning value and colour the game shares. The simulation runs in a fixed 1280x720
// "field" that the renderer letterboxes to the window, so no rule depends on screen size.
export const FIELD = { width: 1280, height: 720 };

export const STEP = 1 / 60;

export const SHIP = {
  length: 46,
  width: 30,
  accel: 168,
  reverse: 64,
  boost: 2.15,
  maxSpeed: 310,
  boostSpeed: 520,
  turn: 2.65,
  drag: 0.988,
  fuelBurn: 1.35,
  boostBurn: 4.6,
  brakeBurn: 0.2,
};

export const SECTOR = { width: 7200, height: 4800, margin: 260 };

export const SCAN = {
  range: 190,
  hold: 1.55,
  ping: 0.4,
  reward: 120,
};

export const ROVER = {
  speed: 190,
  accel: 330,
  jump: 330,
  gravity: 880,
  sampleRange: 36,
};

export const PALETTE = {
  ink: '#d9edf6',
  dim: '#7f9fb1',
  teal: '#6fe7d8',
  tealSoft: 'rgba(111,231,216,0.28)',
  amber: '#ffc978',
  rose: '#ff7d92',
  violet: '#c792ff',
  solar: '#ffd9a0',
  hull: '#b9d4e2',
  hullDark: '#55717f',
  glass: '#8ff5ff',
  flame: '#ffb45e',
  flameCore: '#fff3c9',
  spaceTop: '#030711',
  spaceBottom: '#0a1422',
  panel: 'rgba(7,15,25,0.58)',
};

export const FONT = '"Avenir Next", "Helvetica Neue", Helvetica, Arial, sans-serif';
export const MONO = '"SFMono-Regular", "Cascadia Code", "Roboto Mono", ui-monospace, monospace';

/** The order the story pushes you through the sector. */
export const OBJECTIVE_TOTAL = 7;

export const AUDIO = { master: 0.18 };
