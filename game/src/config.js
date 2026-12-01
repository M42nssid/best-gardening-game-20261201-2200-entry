// Sunnyplot Garden — every tuning number, colour and layout measure in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 64 };
export const GARDEN = { x: 16, y: 76, cols: 6, rows: 3, plot: 150, gap: 6 };
export const SIDE_PANEL = { x: 968, y: 76, width: 296, height: 636 };
export const BOTTOM_BAR = { x: 0, y: 560, width: 1280, height: 160 };

export const SEASON_LENGTH = 10;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', accent: '#4d9b2e' },
  { name: 'Summer', color: '#f2b234', sky: '#ffe9a8', accent: '#c77f0a' },
  { name: 'Autumn', color: '#e07b39', sky: '#f7c9a0', accent: '#a34d16' },
  { name: 'Winter', color: '#7fb6d9', sky: '#d7e9f5', accent: '#3d6f92' },
];

export const ENERGY_MAX = 24;
export const START_COINS = 40;
export const FESTIVAL_GOAL = 150;
export const WEED_CHANCE = 0.15;

export const PALETTE = {
  backdrop: '#2e4a2f',
  topBar: '#243d26',
  panel: '#f7efdc',
  panelEdge: '#d9c9a3',
  ink: '#2b2b22',
  muted: '#6b6455',
  soilDry: '#8a5a33',
  soilWet: '#5f3d1f',
  soilEdge: '#6e4525',
  bedGrass: '#69a84f',
  bedGrassDark: '#4e8a3a',
  gold: '#f2c94c',
  red: '#e5534b',
  cream: '#fff8e6',
  button: '#4d9b2e',
  buttonHover: '#5cb531',
  danger: '#c0392b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'sunnyplot.best-earned';
