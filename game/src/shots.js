// The screenshot scenes behind ?shot=cover|play|harvest|festival. Each one sets
// the real garden state — planting real crops at real growth stages through the
// garden's own stagePlot — and returns the screen to draw over it, so the frame
// is what a real game looks like at that moment and the same seed gives the same
// frame every time.
import { CROPS, growDays } from './crops.js';
import { SCREEN_FESTIVAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Fill the beds with a believable mixed garden: every crop, every stage. */
function fillMixedGarden(garden) {
  const g = garden.state;
  g.day = 6;
  g.season = 0;
  g.coins = 86;
  g.energy = 14;
  g.totalEarned = 64;
  g.basket = [2, 3, 0, 1, 0, 0];
  g.seeds = [4, 5, 2, 2, 1, 3];
  const plan = [
    // index, crop, progress (0..span), watered
    [0, 0, 2, true], [1, 0, 1, true], [2, 1, 2, true],
    [3, 1, 1, false], [4, 2, 3, true], [5, 2, 1, false],
    [6, 3, 4, true], [7, 3, 2, true], [8, 4, 5, true],
    [9, 4, 3, false], [10, 5, 2, true], [11, 5, 1, true],
    [12, 0, 2, true], [13, 1, 2, false], [14, 2, 4, true],
    [15, 3, 3, true], [16, 4, 5, true], [17, 0, 0, false],
  ];
  for (const [index, crop, progress, watered] of plan) {
    garden.stagePlot(index, crop, progress, watered);
  }
  // one weed keeps the Clear tool honest
  g.plots[17].crop = -1;
  g.plots[17].weed = true;
}

export function stageShot(name, garden) {
  garden.reset();
  if (name === 'play') {
    garden.state.day = 4;
    garden.state.coins = 52;
    garden.state.energy = 18;
    garden.state.totalEarned = 21;
    garden.state.seeds = [3, 4, 1, 2, 0, 2];
    garden.stagePlot(0, 0, 2, true);
    garden.stagePlot(1, 0, 1, true);
    garden.stagePlot(2, 1, 2, true);
    garden.stagePlot(3, 1, 0, false);
    garden.stagePlot(6, 2, 2, true);
    garden.stagePlot(7, 3, 3, true);
    garden.stagePlot(8, 5, 1, false);
    garden.stagePlot(12, 4, 4, true);
    garden.state.plots[5].weed = true;
    return { screen: SCREEN_PLAY, ui: { selectedSeed: 1, tool: 'water', hoverPlot: 0, cursorPlot: 0 } };
  }
  if (name === 'harvest') {
    garden.state.day = 8;
    garden.state.season = 1;
    garden.state.coins = 118;
    garden.state.energy = 9;
    garden.state.totalEarned = 96;
    garden.state.basket = [4, 2, 1, 0, 0, 2];
    garden.state.seeds = [2, 3, 1, 1, 0, 1];
    garden.stagePlot(0, 0, 2, true);
    garden.stagePlot(1, 2, 3, true);
    garden.stagePlot(2, 2, 3, false);
    garden.stagePlot(3, 3, 3, true);
    garden.stagePlot(4, 3, 3, true);
    garden.stagePlot(6, 1, 2, true);
    garden.stagePlot(7, 4, 4, true);
    garden.stagePlot(8, 4, 4, false);
    garden.stagePlot(12, 0, 2, true);
    garden.stagePlot(13, 5, 3, true);
    garden.stagePlot(4, 1, 1, true);
    garden.stagePlot(5, 2, 2, false);
    garden.stagePlot(9, 5, 2, true);
    garden.stagePlot(10, 3, 2, false);
    garden.stagePlot(11, 1, 1, true);
    garden.stagePlot(14, 2, 1, false);
    garden.stagePlot(15, 0, 1, true);
    garden.stagePlot(16, 4, 5, true);
    garden.stagePlot(17, 3, 1, false);
    return { screen: SCREEN_PLAY, ui: { selectedSeed: 2, tool: 'harvest', hoverPlot: 3, cursorPlot: 3 } };
  }
  if (name === 'festival') {
    fillMixedGarden(garden);
    garden.state.totalEarned = 150;
    garden.state.festival = true;
    return { screen: SCREEN_FESTIVAL, ui: { selectedSeed: 0, tool: 'plant', hoverPlot: 8, cursorPlot: 8 } };
  }
  // cover (and anything else): the fullest garden, mid-Spring, can in hand
  fillMixedGarden(garden);
  return { screen: SCREEN_PLAY, ui: { selectedSeed: 0, tool: 'water', hoverPlot: 4, cursorPlot: 4 } };
}

export { CROPS, growDays };
