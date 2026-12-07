// Every tuning number, planet and colour in one place. The sector is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  thrust: 460,
  drag: 0.55,
  maxSpeed: 640,
  invulnerable: 1.5,
};

export const FUEL = {
  max: 100,
  thrustDrain: 8,
  idleDrain: 0.4,
  lowAt: 30,
  refillRate: 34,
  /** Distance from the station's centre inside which the tanks refill. */
  refillRange: 86,
};

export const HULL = { max: 100, hitDamage: 18 };

/** How close the ship must be to a planet's edge before its scanner can lock on. */
export const SCAN = { range: 58, seconds: 2.5 };

/** The home station: where the ship starts, and the only place fuel comes back. */
export const STATION = { x: 640, y: 636, radius: 26 };

/** The five worlds worth reaching. Ore is the score a finished survey pays. */
export const PLANETS = [
  { name: 'Ember', x: 170, y: 150, radius: 34, color: '#e0653a', ring: false, resource: 'Iron ore', ore: 50 },
  { name: 'Verdant', x: 1090, y: 140, radius: 30, color: '#58b368', ring: false, resource: 'Xenoflora', ore: 60 },
  { name: 'Azure', x: 250, y: 470, radius: 38, color: '#4f9be0', ring: true, resource: 'Water ice', ore: 55 },
  { name: 'Aurelia', x: 1040, y: 470, radius: 32, color: '#e8b64c', ring: true, resource: 'Helium-3', ore: 70 },
  { name: 'Frost', x: 640, y: 108, radius: 26, color: '#bcd8e8', ring: false, resource: 'Cryo crystals', ore: 65 },
];

/** Drifting rocks: how many, how big, how fast, and how they are placed at boot. */
export const ASTEROIDS = { count: 9, minRadius: 12, maxRadius: 26, minSpeed: 22, maxSpeed: 55 };

/** How many log lines the panel shows; older lines scroll off. */
export const LOG_LINES = 5;

export const PALETTE = {
  backdrop: '#04060f',
  sky: '#070b1a',
  nebulaA: 'rgba(88, 60, 160, 0.16)',
  nebulaB: 'rgba(30, 110, 130, 0.14)',
  nebulaC: 'rgba(170, 60, 90, 0.12)',
  star: '#dfe8ff',
  ship: '#f2f5fa',
  flame: '#ffb347',
  asteroid: '#8d97a8',
  asteroidDark: '#5d6675',
  station: '#e8b64c',
  scan: '#7be0ff',
  panel: 'rgba(16, 22, 40, 0.92)',
  panelEdge: '#2c3a5e',
  text: '#eef1f5',
  muted: '#9aa5bd',
  fuel: '#7be0a8',
  hull: '#e0653a',
  ore: '#e8b64c',
  warn: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best ore total is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
