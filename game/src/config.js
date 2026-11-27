// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Gobble Run: a side-scrolling farm escape. The turkey runs right, the farmer chases from
// the left, and the world scrolls left under them.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  x: 230,
  width: 74,
  height: 62,
  duckHeight: 38,
  gravity: 1800,
  jumpSpeed: 1000,
  doubleJumpSpeed: 880,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** Scroll speed in px/s at the start, how fast it grows with distance, and its cap. */
export const SCROLL = { base: 300, perMetre: 0.16, max: 640 };

/** Distance in metres at which the turkey escapes the farm and wins. */
export const ESCAPE_METRES = 1200;

/** Obstacle kinds. */
export const OB_FENCE = 0;
export const OB_HAY = 1;
export const OB_PUMPKIN = 2;
export const OB_OVEN = 3;
export const OB_KNIFE = 4;
export const OB_SCARECROW = 5;

/** width, height, and the minimum distance (m) before this kind may appear. */
export const OBSTACLES = {
  [OB_FENCE]: { width: 46, height: 64, minDist: 0 },
  [OB_HAY]: { width: 84, height: 62, minDist: 40 },
  [OB_PUMPKIN]: { width: 58, height: 58, minDist: 80 },
  [OB_OVEN]: { width: 130, height: 118, minDist: 300 },
  [OB_KNIFE]: { width: 52, height: 74, minDist: 150 },
  [OB_SCARECROW]: { width: 56, height: 108, minDist: 220 },
};

export const PICKUP_CORN = 0;
export const PICKUP_GOLD = 1;
export const PICKUP_FEATHER = 2;

export const CORN = { size: 30, points: 10, goldPoints: 50 };

/** How many obstacles / pickups / particles can exist at once; pools are allocated once. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#2b1a12',
  skyTop: '#ff9d5c',
  skyMid: '#ffc46b',
  skyLow: '#ffe3a1',
  sun: '#fff3c4',
  sunCore: '#ffdf6b',
  cloud: '#fff0d6',
  hillFar: '#c98a4b',
  hillNear: '#a86f3a',
  barn: '#8e3b2f',
  barnRoof: '#6e2b22',
  barnTrim: '#f5e6c8',
  tree: '#5d7a2e',
  treeDark: '#47611f',
  fence: '#7a4a26',
  ground: '#8a5a2e',
  groundTop: '#b5773a',
  grass: '#7da13a',
  grassDark: '#5f7f2a',
  player: '#8a5230',
  playerDark: '#6e3e22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#f0b23e'],
  head: '#e8eef5',
  beak: '#f2a541',
  wattle: '#e5534b',
  eye: '#1c1c1c',
  farmerSkin: '#e8b98a',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3a5a8c',
  farmerHat: '#d9b23a',
  oven: '#3d3d46',
  ovenDoor: '#ff7a3c',
  ovenFire: '#ffb347',
  knife: '#dfe3ea',
  knifeEdge: '#ffffff',
  handle: '#5a3a1e',
  hay: '#e3b94e',
  hayDark: '#c79a2e',
  pumpkin: '#e8722a',
  pumpkinDark: '#c85a1a',
  corn: '#f2c94c',
  cornHusk: '#7da13a',
  gold: '#ffd700',
  feather: '#f5efe0',
  panel: '#2b1a12',
  panelEdge: '#f2a541',
  text: '#fff6e6',
  muted: '#e8c99a',
  danger: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
