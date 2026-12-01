// Drawing only: the garden's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Everything is drawn
// with canvas shapes — no image files — in Sunnyplot's own palette: grass beds,
// brown soil, and a different plant silhouette for every crop at every stage.
import { CROPS, growthStage, growDays, sellPrice } from './crops.js';
import { FIELD, FONT, GARDEN, PALETTE, SEASONS, SEASON_LENGTH, SIDE_PANEL, TOP_BAR } from './config.js';
import { TOOL_CLEAR, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_FESTIVAL = 'festival';

export const TOOL_BUTTONS = [
  { tool: TOOL_PLANT, label: 'Plant', key: 'Q', hint: 'put a seed in' },
  { tool: TOOL_WATER, label: 'Water', key: 'W', hint: 'water a plot' },
  { tool: TOOL_HARVEST, label: 'Harvest', key: 'E', hint: 'pick ripe crops' },
  { tool: TOOL_CLEAR, label: 'Clear', key: 'R', hint: 'pull weeds out' },
];
export const TOOL_RECT = { x: 16, y: 574, w: 120, h: 40, gap: 8 };
export const SEED_RECT = { x: 16, y: 626, w: 150, h: 74, gap: 6 };
export const END_DAY_RECT = { x: 1136, y: 10, w: 128, h: 44 };
export const SELL_RECT = { x: 984, y: 596, w: 264, h: 40 };

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap),
    w: GARDEN.plot,
    h: GARDEN.plot,
  };
}

export function plotIndexAt(x, y) {
  for (let i = 0; i < 18; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function toolIndexAt(x, y) {
  for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
    const r = { x: TOOL_RECT.x + i * (TOOL_RECT.w + TOOL_RECT.gap), y: TOOL_RECT.y, w: TOOL_RECT.w, h: TOOL_RECT.h };
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function seedIndexAt(x, y) {
  for (let i = 0; i < CROPS.length; i += 1) {
    const r = { x: SEED_RECT.x + i * (SEED_RECT.w + SEED_RECT.gap), y: SEED_RECT.y, w: SEED_RECT.w, h: SEED_RECT.h };
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}
export function endDayAt(x, y) { return inside(x, y, END_DAY_RECT); }
export function sellAt(x, y) { return inside(x, y, SELL_RECT); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function leaf(x, y, len, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** One plant, drawn for its crop and growth stage, centred at (cx, baseY). */
  function drawPlant(crop, stage, cx, baseY, scale) {
    const s = scale || 1;
    if (stage === 0) {
      circle(cx - 12 * s, baseY - 4 * s, 3 * s, '#5a3a1e');
      circle(cx, baseY - 8 * s, 3 * s, '#5a3a1e');
      circle(cx + 12 * s, baseY - 4 * s, 3 * s, '#5a3a1e');
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 14 * s);
      ctx.stroke();
      leaf(cx, baseY - 12 * s, 12 * s, -0.7, crop.leaf);
      leaf(cx, baseY - 12 * s, 12 * s, 0.7, crop.leaf);
      return;
    }
    const height = stage === 1 ? 34 : stage === 2 ? 52 : 62;
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - height * s);
    ctx.stroke();
    const leafCount = stage === 1 ? 2 : 4;
    for (let i = 0; i < leafCount; i += 1) {
      const a = (i % 2 === 0 ? -0.8 : 0.8) - (i >= 2 ? 0.3 : 0);
      leaf(cx, baseY - (height * (0.45 + 0.2 * (i % 2))) * s, 20 * s, a, crop.leaf);
    }
    if (stage === 2) {
      circle(cx - 10 * s, baseY - height * s, 5 * s, crop.fruit);
      circle(cx + 10 * s, baseY - (height - 8) * s, 5 * s, crop.fruit);
    }
    if (stage === 3) drawRipeFruit(crop, cx, baseY, height, s);
  }

  /** The ripe look that makes each crop recognisable at a glance. */
  function drawRipeFruit(crop, cx, baseY, height, s) {
    if (crop.id === 'goldcarrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 12 * s, baseY - 6 * s);
      ctx.lineTo(cx + 12 * s, baseY - 6 * s);
      ctx.lineTo(cx, baseY + 16 * s);
      ctx.closePath();
      ctx.fill();
      leaf(cx, baseY - height * s, 26 * s, -0.5, crop.leaf);
      leaf(cx, baseY - height * s, 26 * s, 0.5, crop.leaf);
      leaf(cx, baseY - height * s, 24 * s, 0, crop.leaf);
      return;
    }
    if (crop.id === 'emberpump') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 12 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85a1a';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 34 * s);
      ctx.lineTo(cx, baseY + 10 * s);
      ctx.stroke();
      return;
    }
    if (crop.id === 'starflower') {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        circle(cx + Math.cos(a) * 14 * s, baseY - height * s + Math.sin(a) * 14 * s, 8 * s, crop.fruit);
      }
      circle(cx, baseY - height * s, 8 * s, '#e07b2e');
      return;
    }
    if (crop.id === 'snowleaf') {
      for (let i = 0; i < 5; i += 1) {
        leaf(cx, baseY - 18 * s, 30 * s, -1 + i * 0.5, crop.leaf);
      }
      return;
    }
    // Sunberry and Skybean: clusters of round fruit on the bush.
    const spots = [[-16, -46], [4, -58], [18, -40], [-4, -30], [14, -62]];
    for (const [dx, dy] of spots) {
      circle(cx + dx * s, baseY + dy * s, 7 * s, crop.fruit);
      circle(cx + dx * s - 2 * s, baseY + dy * s - 2 * s, 2 * s, '#ffffff88');
    }
    if (crop.id === 'skybean') {
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - height * s);
      ctx.quadraticCurveTo(cx + 26 * s, baseY - (height + 22) * s, cx + 8 * s, baseY - (height + 34) * s);
      ctx.stroke();
      circle(cx + 8 * s, baseY - (height + 34) * s, 7 * s, crop.fruit);
    }
  }

  function drawWeed(cx, baseY, s) {
    ctx.strokeStyle = '#2f7d2f';
    ctx.lineWidth = 3 * s;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 10 * s, baseY);
      ctx.quadraticCurveTo(cx + i * 14 * s, baseY - 26 * s, cx + i * 20 * s, baseY - 34 * s);
      ctx.stroke();
    }
    text('!', cx, baseY - 40 * s, 20, '#e5534b', 'center', 'bold');
  }

  /** The gardener, standing at the hovered plot with the watering can in hand. */
  function drawGardener(cx, baseY, watering) {
    const s = 1;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // legs
    ctx.fillStyle = '#4a6741';
    ctx.fillRect(cx - 12, baseY - 34, 10, 34);
    ctx.fillRect(cx + 2, baseY - 34, 10, 34);
    // body: green apron over a cream shirt
    ctx.fillStyle = '#f7efdc';
    roundRect(ctx, cx - 16, baseY - 66, 32, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#4d9b2e';
    roundRect(ctx, cx - 13, baseY - 56, 26, 24, 6);
    ctx.fill();
    // head + straw hat
    circle(cx, baseY - 76, 13, '#f2c89b');
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 84, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 11, baseY - 98, 22, 12);
    // arm + watering can, tilted when watering
    ctx.strokeStyle = '#f2c89b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 12, baseY - 58);
    ctx.lineTo(cx + 30, baseY - 48);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx + 34, baseY - 44);
    ctx.rotate(watering ? -0.7 : -0.15);
    ctx.fillStyle = '#5db9e8';
    roundRect(ctx, -6, -12, 26, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#3d8fc0';
    ctx.fillRect(14, -8, 16, 5);
    ctx.fillRect(-12, -14, 6, 8);
    ctx.restore();
    if (watering) {
      ctx.fillStyle = '#7cc7ee';
      for (let i = 0; i < 5; i += 1) {
        circle(cx + 52 + i * 3, baseY - 30 + i * 7, 2.5, '#7cc7ee');
      }
    }
  }

  function drawTopBar(state, ui) {
    const season = SEASONS[state.season];
    ctx.fillStyle = PALETTE.topBar;
    ctx.fillRect(0, 0, FIELD.width, TOP_BAR.height);
    text('🌻 Sunnyplot Garden', 16, 40, 28, '#fff8e6', 'left', 'bold');
    text(`Day ${state.day} / ${SEASON_LENGTH}`, 330, 40, 22, '#ffffff', 'left', 'bold');
    text(season.name, 470, 40, 22, season.color, 'left', 'bold');
    text(`Year ${state.year}`, 580, 40, 18, '#cfe3c0', 'left');
    const weatherIcon = state.weather === 'rain' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
    text(weatherIcon, 660, 40, 18, '#fff8e6', 'left');
    text(`🪙 ${state.coins}`, 800, 40, 22, PALETTE.gold, 'left', 'bold');
    text(`⚡ ${state.energy}/${24}`, 900, 40, 20, '#9be37e', 'left', 'bold');
    // goal progress
    ctx.fillStyle = '#1d2f1e';
    roundRect(ctx, 990, 22, 130, 18, 9);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    const gw = Math.min(1, state.totalEarned / 150) * 126;
    if (gw > 0) {
      roundRect(ctx, 992, 24, gw, 14, 7);
      ctx.fill();
    }
    text(`🎉 ${state.totalEarned}/150`, 990, 58, 13, '#fff8e6', 'left');
    // End Day button
    const hover = ui.mouse.x >= END_DAY_RECT.x && ui.mouse.x < END_DAY_RECT.x + END_DAY_RECT.w && ui.mouse.y >= END_DAY_RECT.y && ui.mouse.y < END_DAY_RECT.y + END_DAY_RECT.h;
    ctx.fillStyle = hover ? '#e07b39' : '#c96a28';
    roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 10);
    ctx.fill();
    text('Sleep 💤 (N)', END_DAY_RECT.x + 64, 38, 16, '#ffffff', 'center', 'bold');
  }

  function drawGarden(state, ui) {
    const season = SEASONS[state.season];
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, TOP_BAR.height, FIELD.width, 496);
    // grass strip behind the beds
    ctx.fillStyle = PALETTE.bedGrass;
    roundRect(ctx, 8, 68, 940, 478, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedGrassDark;
    for (let x = 24; x < 940; x += 46) {
      circle(x, 84, 4, PALETTE.bedGrassDark);
      circle(x + 20, 532, 4, PALETTE.bedGrassDark);
    }
    for (let i = 0; i < 18; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      const hovered = ui.hoverPlot === i;
      ctx.fillStyle = hovered ? '#a06a3a' : PALETTE.soilEdge;
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
      ctx.fill();
      ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      // furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 3;
      for (let fy = r.y + 30; fy < r.y + r.h - 10; fy += 34) {
        ctx.beginPath();
        ctx.moveTo(r.x + 12, fy);
        ctx.lineTo(r.x + r.w - 12, fy);
        ctx.stroke();
      }
      if (plot.weed) {
        drawWeed(r.x + r.w / 2, r.y + r.h - 24, 1);
        text('WEED', r.x + r.w / 2, r.y + 24, 13, '#ffd94d', 'center', 'bold');
      } else if (plot.crop >= 0) {
        const crop = CROPS[plot.crop];
        const span = growDays(crop, state.season);
        const stage = growthStage(plot.progress, span);
        drawPlant(crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1);
        if (plot.progress >= span) {
          ctx.fillStyle = '#ffd94d';
          roundRect(ctx, r.x + 34, r.y + 10, 82, 24, 12);
          ctx.fill();
          text('READY!', r.x + r.w / 2, r.y + 27, 14, '#7a4a00', 'center', 'bold');
          // sparkle
          circle(r.x + 26, r.y + 52, 3, '#ffffff');
          circle(r.x + r.w - 26, r.y + 44, 3, '#ffffff');
        } else {
          text(`${plot.progress}/${span} days`, r.x + r.w / 2, r.y + 24, 13, '#ffe9c4', 'center');
        }
        if (plot.watered) text('💧', r.x + r.w - 22, r.y + r.h - 8, 18, '#ffffff', 'center');
      } else {
        text('+', r.x + r.w / 2, r.y + r.h / 2 + 12, 40, 'rgba(255,255,255,0.35)', 'center');
      }
      if (hovered) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        ctx.stroke();
      }
    }
    // The gardener stands at the hovered (or selected) plot, can in hand.
    const focus = ui.hoverPlot >= 0 ? ui.hoverPlot : ui.cursorPlot;
    if (focus >= 0) {
      const r = plotRect(focus);
      drawGardener(r.x + r.w - 8, r.y + r.h - 6, ui.tool === TOOL_WATER || ui.wateringAnim > 0);
    }
  }

  function drawSidePanel(state, ui) {
    const season = SEASONS[state.season];
    const p = SIDE_PANEL;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, p.x, p.y, p.width, p.height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, p.x, p.y, p.width, p.height, 14);
    ctx.stroke();
    let y = p.y + 30;
    text('📅 Season Calendar', p.x + 16, y, 20, PALETTE.ink, 'left', 'bold');
    y += 12;
    text(`${season.name} • Year ${state.year}`, p.x + 16, y + 16, 15, PALETTE.muted, 'left');
    // 10-day calendar grid
    const cell = 44;
    const gx = p.x + 16;
    const gy = y + 28;
    for (let d = 1; d <= SEASON_LENGTH; d += 1) {
      const col = (d - 1) % 5;
      const row = Math.floor((d - 1) / 5);
      const cx = gx + col * (cell + 6);
      const cy = gy + row * (cell + 6);
      const isToday = d === state.day;
      ctx.fillStyle = isToday ? season.color : '#ffffff';
      roundRect(ctx, cx, cy, cell, cell, 8);
      ctx.fill();
      ctx.strokeStyle = isToday ? season.accent : PALETTE.panelEdge;
      ctx.lineWidth = isToday ? 3 : 1;
      roundRect(ctx, cx, cy, cell, cell, 8);
      ctx.stroke();
      text(String(d), cx + cell / 2, cy + 28, 18, isToday ? '#ffffff' : PALETTE.ink, 'center', 'bold');
      if (d < state.day) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + 6, cy + 6);
        ctx.lineTo(cx + cell - 6, cy + cell - 6);
        ctx.stroke();
      }
    }
    y = gy + 2 * (cell + 6) + 18;
    const inSeason = CROPS.filter((c) => c.seasons.includes(state.season));
    text('In season now:', p.x + 16, y, 14, season.accent, 'left', 'bold');
    const seasonNames = inSeason.map((c) => c.name).join(', ');
    const seasonLines = seasonNames.length > 26
      ? [seasonNames.slice(0, seasonNames.lastIndexOf(',', 26)).trim(), seasonNames.slice(seasonNames.lastIndexOf(',', 26) + 1).trim()]
      : [seasonNames];
    for (let i = 0; i < seasonLines.length; i += 1) {
      text(seasonLines[i], p.x + 16, y + 18 + i * 17, 13, season.accent, 'left');
    }
    y += 18 + seasonLines.length * 17 + 8;
    text(`Tomorrow: ${state.tomorrow === 'rain' ? '🌧 Rain — free watering!' : state.tomorrow === 'cloudy' ? '☁ Cloudy' : '☀ Sunny'}`, p.x + 16, y, 14, PALETTE.muted, 'left');
    y += 30;
    // Selected crop card
    const crop = CROPS[ui.selectedSeed];
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, p.x + 16, y, p.width - 32, 92, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    roundRect(ctx, p.x + 16, y, p.width - 32, 92, 10);
    ctx.stroke();
    drawPlant(crop, 3, p.x + 52, y + 78, 0.7);
    text(crop.name, p.x + 92, y + 28, 18, PALETTE.ink, 'left', 'bold');
    text(crop.blurb, p.x + 92, y + 50, 13, PALETTE.muted, 'left');
    const span = growDays(crop, state.season);
    const price = sellPrice(crop, state.season);
    text(`${span} days • seed ${crop.cost}🪙 • sells ${price}🪙`, p.x + 92, y + 70, 13, season.accent, 'left', 'bold');
    text(crop.seasons.includes(state.season) ? '★ in season — grows faster' : 'Out of season — grows slower', p.x + 92, y + 86, 11, PALETTE.muted, 'left');
    y += 108;
    // Basket + sell
    const basketCount = state.basket.reduce((s, n) => s + n, 0);
    const basketValue = state.basket.reduce((s, n, i) => s + n * sellPrice(CROPS[i], state.season), 0);
    text(`🧺 Basket: ${basketCount} crops • worth ${basketValue}🪙`, p.x + 16, y, 15, PALETTE.ink, 'left', 'bold');
    y += 12;
    const names = [];
    for (let i = 0; i < 6; i += 1) if (state.basket[i] > 0) names.push(`${CROPS[i].name} ×${state.basket[i]}`);
    const basketText = names.length ? names.join('  ') : 'Nothing yet — pick ripe crops!';
    if (basketText.length > 34) {
      const cut = basketText.lastIndexOf('  ', 34);
      text(basketText.slice(0, cut), p.x + 16, y + 16, 13, PALETTE.muted, 'left');
      text(basketText.slice(cut + 2), p.x + 16, y + 34, 13, PALETTE.muted, 'left');
      y += 18;
    } else {
      text(basketText, p.x + 16, y + 16, 13, PALETTE.muted, 'left');
    }
    const hoverSell = ui.mouse.x >= SELL_RECT.x && ui.mouse.x < SELL_RECT.x + SELL_RECT.w && ui.mouse.y >= SELL_RECT.y && ui.mouse.y < SELL_RECT.y + SELL_RECT.h;
    ctx.fillStyle = basketCount > 0 ? (hoverSell ? '#5cb531' : PALETTE.button) : '#9a9a8a';
    roundRect(ctx, SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, 10);
    ctx.fill();
    text(`Sell harvest (V) — ${basketValue}🪙`, SELL_RECT.x + SELL_RECT.w / 2, SELL_RECT.y + 27, 16, '#ffffff', 'center', 'bold');
    y = SELL_RECT.y + 62;
    text('Festival goal: earn 150🪙 from sales.', p.x + 16, y, 13, PALETTE.muted, 'left');
    text('Keys: 1–6 seeds • Q/W/E/R tools', p.x + 16, y + 20, 13, PALETTE.muted, 'left');
    text('N sleep • V sell • M mute • P pause', p.x + 16, y + 40, 13, PALETTE.muted, 'left');
  }

  function drawBottomBar(state, ui) {
    ctx.fillStyle = PALETTE.topBar;
    ctx.fillRect(0, 560, 956, 152);
    // tools
    for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
      const b = TOOL_BUTTONS[i];
      const r = { x: TOOL_RECT.x + i * (TOOL_RECT.w + TOOL_RECT.gap), y: TOOL_RECT.y, w: TOOL_RECT.w, h: TOOL_RECT.h };
      const selected = ui.tool === b.tool;
      const hover = ui.mouse.x >= r.x && ui.mouse.x < r.x + r.w && ui.mouse.y >= r.y && ui.mouse.y < r.y + r.h;
      ctx.fillStyle = selected ? PALETTE.gold : hover ? '#3a5a3d' : '#33502f';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
      }
      const icon = b.tool === TOOL_PLANT ? '🌱' : b.tool === TOOL_WATER ? '💧' : b.tool === TOOL_HARVEST ? '🧺' : '🪓';
      text(`${icon} ${b.label}`, r.x + r.w / 2, r.y + 26, 16, selected ? '#2b2b22' : '#fff8e6', 'center', 'bold');
    }
    text('Click a tool, then click a bed.', 540, 600, 14, '#cfe3c0', 'left');
    // seed slots
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = { x: SEED_RECT.x + i * (SEED_RECT.w + SEED_RECT.gap), y: SEED_RECT.y, w: SEED_RECT.w, h: SEED_RECT.h };
      const selected = ui.selectedSeed === i;
      const hover = ui.mouse.x >= r.x && ui.mouse.x < r.x + r.w && ui.mouse.y >= r.y && ui.mouse.y < r.y + r.h;
      ctx.fillStyle = selected ? '#fff3c4' : hover ? '#f7efdc' : PALETTE.panel;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
      }
      drawPlant(crop, 3, r.x + 30, r.y + 58, 0.55);
      text(crop.name, r.x + 56, r.y + 24, 15, PALETTE.ink, 'left', 'bold');
      const owned = state.seeds[i];
      text(owned > 0 ? `×${owned} seeds` : `buy ${crop.cost}🪙`, r.x + 56, r.y + 44, 13, owned > 0 ? PALETTE.muted : '#c0392b', 'left', owned > 0 ? '' : 'bold');
      text(`[${i + 1}] sells ${sellPrice(crop, state.season)}🪙`, r.x + 56, r.y + 62, 12, PALETTE.muted, 'left');
    }
  }

  function drawParticles(particles) {
    for (const p of particles.list) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = alpha;
      if (p.kind === 'text') {
        text(p.text, p.x, p.y, p.size, p.color, 'center', 'bold');
      } else if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size / 2, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(20,30,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, width, height, 16);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 64, 40, accent || PALETTE.ink, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 34, 19, PALETTE.ink, 'center');
    }
    if (prompt) text(prompt, FIELD.width / 2, y + height - 30, 18, '#4d9b2e', 'center', 'bold');
  }

  function draw(state, screen, ui, particles, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawTopBar(state, ui);
    drawGarden(state, ui);
    drawSidePanel(state, ui);
    drawBottomBar(state, ui);
    drawParticles(particles);
    if (ui.toast) {
      ctx.fillStyle = 'rgba(30,30,20,0.85)';
      roundRect(ctx, 190, 512, 580, 34, 17);
      ctx.fill();
      text(ui.toast, 480, 535, 16, '#fff8e6', 'center');
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('🌻 Sunnyplot Garden', [
        'Plant seeds, water them, and harvest before the season turns.',
        'In-season crops grow a day faster and sell for 50% more.',
        'Rain waters everything for free. Weeds sneak onto empty beds.',
        `Best harvest earnings so far: ${best} coins.`,
      ], 'Press Space or click to start planting', '#4d9b2e');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening', '#4d9b2e');
    } else if (screen === SCREEN_SUMMARY && state.lastSummary) {
      const s = state.lastSummary;
      const lines = [
        `${s.rained ? '🌧 Rain fell — every bed got watered free!' : '☀ A dry night — only watered beds grew.'}`,
        `${s.grew} crops grew, ${s.ripened} ripened. ${s.weeds} new weed${s.weeds === 1 ? '' : 's'} sprouted.`,
        s.newSeason ? `🍂 A new season begins: ${s.season}! Check what is in season now.` : `Tomorrow is Day ${s.day} of ${s.season}.`,
      ];
      drawPanel(`Day ${s.day === 1 && s.newSeason ? SEASON_LENGTH : s.day - 1} done — ${s.season}`, lines, 'Press Space or click to keep going', '#4d9b2e');
    } else if (screen === SCREEN_FESTIVAL) {
      drawPanel('🎉 Harvest Festival!', [
        `You earned ${state.totalEarned} coins from your harvests!`,
        'The whole village is eating Sunberries tonight.',
        'Keep gardening — the next festival goal is 300 coins.',
      ], 'Press Space or click to keep playing', '#c77f0a');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, plotRect };
}
