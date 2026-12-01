// Boot and the one loop: input is read every frame, the garden answers at once,
// particles drift, and the renderer paints what is there. The game moves between
// five screens: title, play, paused, day summary and festival. Mouse clicks hit
// the garden, the tools, the seed slots, the Sell button or the Sleep button;
// keyboard 1-6 picks a seed, Q/W/E/R picks a tool, N sleeps, V sells.
//
// ?seed=N fixes the weather and weed pattern. ?shot=cover|play|harvest|festival
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, ENERGY_MAX } from './config.js';
import { CROPS, sellPrice } from './crops.js';
import { createRandom } from './random.js';
import { createGarden, TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './garden.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createRenderer, END_DAY_RECT, SCREEN_FESTIVAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SELL_RECT, endDayAt, plotIndexAt, plotRect, seedIndexAt, sellAt, toolIndexAt } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const particles = createParticles();
const audio = createAudio();
const renderer = createRenderer(canvas);
const state = garden.state;

const ui = {
  tool: TOOL_PLANT,
  selectedSeed: 0,
  hoverPlot: -1,
  cursorPlot: 0,
  wateringAnim: 0,
  toast: '',
  mouse: { x: -1, y: -1 },
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function showToast(message) {
  ui.toast = message;
  window.setTimeout(() => {
    if (ui.toast === message) ui.toast = '';
  }, 2600);
}

function runShot(name) {
  const scene = stageShot(name, garden);
  Object.assign(ui, scene.ui || {});
  ui.mouse = { x: -1, y: -1 };
  if (name === 'festival') particles.confetti(640, 200);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, ui, particles, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (dx, dy, w, h) => ({
    x: (dx / w) * 1280,
    y: (dy / h) * 720,
  }));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function startGame() {
    garden.reset();
    ui.tool = TOOL_PLANT;
    ui.selectedSeed = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endDay() {
    const summary = garden.endDay();
    audio.day();
    if (state.totalEarned > best) {
      best = state.totalEarned;
      saveBest(best);
    }
    if (state.festival && screen !== SCREEN_FESTIVAL) {
      screen = SCREEN_FESTIVAL;
      audio.festival();
      particles.confetti(640, 200);
      announce('Harvest Festival! You earned 150 coins.');
      return;
    }
    screen = SCREEN_SUMMARY;
    announce(`Day ${summary.day} of ${summary.season}. ${summary.grew} crops grew.`);
  }

  function actOnPlot(index) {
    const plot = garden.plotAt(index);
    if (!plot) return;
    const rect = plotRect(index);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (ui.tool === TOOL_PLANT) {
      const result = garden.plant(index, ui.selectedSeed);
      if (result.ok) {
        audio.plant();
        particles.burst(cx, cy + 30, '#7ec850', 8, 60, 'dot');
        announce(`Planted ${result.crop.name}.`);
      } else {
        audio.error();
        showToast(result.reason);
      }
    } else if (ui.tool === TOOL_WATER) {
      const result = garden.water(index);
      if (result.ok) {
        audio.water();
        ui.wateringAnim = 0.5;
        particles.waterDrops(cx, cy - 10);
        announce('Watered. It will grow overnight.');
      } else {
        audio.error();
        showToast(result.reason);
      }
    } else if (ui.tool === TOOL_HARVEST) {
      const result = garden.harvest(index);
      if (result.ok) {
        audio.harvest();
        particles.harvestSparkle(cx, cy, result.crop.fruit);
        particles.floatText(cx, cy - 40, `+1 ${result.crop.name}`, '#ffd94d');
        announce(`Harvested ${result.crop.name}. Sell it from the basket.`);
      } else {
        audio.error();
        showToast(result.reason);
      }
    } else if (ui.tool === TOOL_CLEAR) {
      const result = garden.clear(index);
      if (result.ok) {
        audio.plant();
        particles.burst(cx, cy, '#4d9b2e', 8, 60, 'dot');
        announce('Cleared.');
      } else {
        audio.error();
        showToast(result.reason);
      }
    }
  }

  function sellHarvest() {
    const result = garden.sellBasket();
    if (result.ok) {
      audio.coin();
      particles.floatText(1100, 620, `+${result.coins} coins!`, '#f2c94c');
      showToast(`Sold ${result.count} crops for ${result.coins} coins.`);
      announce(`Sold ${result.count} crops for ${result.coins} coins.`);
      if (state.festival && screen !== SCREEN_FESTIVAL) {
        screen = SCREEN_FESTIVAL;
        audio.festival();
        particles.confetti(640, 200);
      }
    } else {
      audio.error();
      showToast(result.reason);
    }
  }

  function handleClick(point) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen === SCREEN_SUMMARY || screen === SCREEN_FESTIVAL) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (endDayAt(point.x, point.y)) {
      endDay();
      return;
    }
    if (sellAt(point.x, point.y)) {
      sellHarvest();
      return;
    }
    const toolIndex = toolIndexAt(point.x, point.y);
    if (toolIndex >= 0) {
      ui.tool = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_CLEAR][toolIndex];
      if (ui.tool === TOOL_PLANT) announce('Plant tool. Pick a seed, then click a bed.');
      return;
    }
    const seedIndex = seedIndexAt(point.x, point.y);
    if (seedIndex >= 0) {
      if (state.seeds[seedIndex] > 0) {
        ui.selectedSeed = seedIndex;
        ui.tool = TOOL_PLANT;
        announce(`${CROPS[seedIndex].name} selected.`);
      } else {
        const result = garden.buySeed(seedIndex);
        if (result.ok) {
          audio.coin();
          ui.selectedSeed = seedIndex;
          ui.tool = TOOL_PLANT;
          announce(`Bought a ${result.crop.name} seed.`);
        } else {
          audio.error();
          showToast(result.reason);
        }
      }
      return;
    }
    const plotIndex = plotIndexAt(point.x, point.y);
    if (plotIndex >= 0) {
      ui.cursorPlot = plotIndex;
      actOnPlot(plotIndex);
    }
  }

  function handleActions() {
    for (const action of input.takeActions()) {
      if (action.type === ACTION_CONFIRM) {
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_SUMMARY || screen === SCREEN_FESTIVAL) screen = SCREEN_PLAY;
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        else if (screen === SCREEN_PLAY) actOnPlot(ui.cursorPlot);
      } else if (action.type === ACTION_END_DAY) {
        if (screen === SCREEN_PLAY) endDay();
      } else if (action.type === ACTION_PAUSE) {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (action.type === ACTION_MUTE) {
        const muted = audio.toggleMute();
        showToast(muted ? 'Sound off' : 'Sound on');
      } else if (action.type === ACTION_SELL) {
        if (screen === SCREEN_PLAY) sellHarvest();
      } else if (action.type === 'seed') {
        ui.selectedSeed = action.index;
        ui.tool = TOOL_PLANT;
        if (state.seeds[action.index] <= 0) {
          const result = garden.buySeed(action.index);
          if (!result.ok) showToast(result.reason);
        }
      } else if (action.type === 'tool') {
        ui.tool = action.tool;
      } else if (action.type === 'cursor') {
        const cols = 6;
        let cursor = ui.cursorPlot;
        if (action.code === 'ArrowLeft') cursor = Math.max(0, cursor - 1);
        else if (action.code === 'ArrowRight') cursor = Math.min(17, cursor + 1);
        else if (action.code === 'ArrowUp') cursor = Math.max(0, cursor - cols);
        else if (action.code === 'ArrowDown') cursor = Math.min(17, cursor + cols);
        ui.cursorPlot = cursor;
        ui.hoverPlot = cursor;
      }
    }
    const click = input.takeClick();
    if (click) handleClick(click);
    const mouse = input.mouse();
    ui.mouse = mouse;
    ui.hoverPlot = mouse.inside ? plotIndexAt(mouse.x, mouse.y) : -1;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    handleActions();
    if (ui.wateringAnim > 0) ui.wateringAnim -= dt;
    particles.step(dt);
    renderer.draw(state, screen, ui, particles, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnyplot Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { ENERGY_MAX, sellPrice };
