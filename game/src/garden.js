// Sunnyplot Garden's rules and state, with no drawing and no browser in it: the
// plots, the crops growing in them, water that carries between days, the seed and
// harvest inventories, coins, energy, seasons and weather. Every action returns a
// small result object ({ ok, reason, ... }) so the caller can play a sound, spawn
// particles and announce the outcome without the garden knowing about screens.
import { CROPS, growDays, sellPrice } from './crops.js';
import { ENERGY_MAX, SEASON_LENGTH, SEASONS, START_COINS, WEED_CHANCE } from './config.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_CLEAR = 'clear';
export const TOOLS = [TOOL_PLANT, TOOL_WATER, TOOL_HARVEST, TOOL_CLEAR];

export const WEATHERS = ['sunny', 'rain', 'cloudy'];

function emptyPlot() {
  return { crop: -1, progress: 0, watered: false, weed: false };
}

export function createGarden(random) {
  const plots = [];
  for (let i = 0; i < 18; i += 1) plots.push(emptyPlot());
  const seeds = [2, 2, 1, 1, 0, 1];
  const basket = [0, 0, 0, 0, 0, 0];
  const state = {
    plots,
    seeds,
    basket,
    coins: START_COINS,
    energy: ENERGY_MAX,
    day: 1,
    season: 0,
    year: 1,
    weather: 'sunny',
    tomorrow: 'sunny',
    totalEarned: 0,
    harvested: 0,
    planted: 0,
    wateredCount: 0,
    festival: false,
    lastSummary: null,
  };

  function rollWeather() {
    const r = random();
    return r < 0.6 ? 'sunny' : r < 0.85 ? 'rain' : 'cloudy';
  }

  function reset() {
    for (const plot of plots) Object.assign(plot, emptyPlot());
    for (let i = 0; i < 6; i += 1) {
      state.seeds[i] = [2, 2, 1, 1, 0, 1][i];
      state.basket[i] = 0;
    }
    state.coins = START_COINS;
    state.energy = ENERGY_MAX;
    state.day = 1;
    state.season = 0;
    state.year = 1;
    state.weather = 'sunny';
    state.tomorrow = rollWeather();
    state.totalEarned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.wateredCount = 0;
    state.festival = false;
    state.lastSummary = null;
  }

  function plotAt(index) {
    return index >= 0 && index < plots.length ? plots[index] : null;
  }

  function spendEnergy(amount) {
    if (state.energy < amount) return false;
    state.energy -= amount;
    return true;
  }

  /** Plant the selected seed in a plot: needs an empty, weed-free plot and a seed. */
  function plant(index, cropIndex) {
    const plot = plotAt(index);
    if (!plot) return { ok: false, reason: 'no plot' };
    if (plot.weed) return { ok: false, reason: 'weed in the way — clear it first' };
    if (plot.crop >= 0) return { ok: false, reason: 'already planted here' };
    if (state.seeds[cropIndex] <= 0) return { ok: false, reason: 'no seeds — buy some first' };
    if (!spendEnergy(1)) return { ok: false, reason: 'out of energy — end the day' };
    state.seeds[cropIndex] -= 1;
    plot.crop = cropIndex;
    plot.progress = 0;
    plot.watered = false;
    state.planted += 1;
    return { ok: true, crop: CROPS[cropIndex] };
  }

  /** Buy one seed of a crop with coins. */
  function buySeed(cropIndex) {
    const crop = CROPS[cropIndex];
    if (state.coins < crop.cost) return { ok: false, reason: 'not enough coins' };
    state.coins -= crop.cost;
    state.seeds[cropIndex] += 1;
    return { ok: true, crop };
  }

  /** Water a planted plot: water carries to the next day, when it grows the crop. */
  function water(index) {
    const plot = plotAt(index);
    if (!plot) return { ok: false, reason: 'no plot' };
    if (plot.crop < 0) return { ok: false, reason: 'nothing planted here' };
    if (plot.watered) return { ok: false, reason: 'already watered today' };
    if (!spendEnergy(1)) return { ok: false, reason: 'out of energy — end the day' };
    plot.watered = true;
    state.wateredCount += 1;
    return { ok: true };
  }

  /** Harvest a ready crop into the basket. */
  function harvest(index) {
    const plot = plotAt(index);
    if (!plot) return { ok: false, reason: 'no plot' };
    if (plot.crop < 0) return { ok: false, reason: 'nothing planted here' };
    const span = growDays(CROPS[plot.crop], state.season);
    if (plot.progress < span) return { ok: false, reason: 'not ripe yet — water it and wait' };
    if (!spendEnergy(1)) return { ok: false, reason: 'out of energy — end the day' };
    const cropIndex = plot.crop;
    state.basket[cropIndex] += 1;
    state.harvested += 1;
    Object.assign(plot, emptyPlot());
    return { ok: true, crop: CROPS[cropIndex] };
  }

  /** Clear a weed, or dig out a crop you no longer want. */
  function clear(index) {
    const plot = plotAt(index);
    if (!plot) return { ok: false, reason: 'no plot' };
    if (!plot.weed && plot.crop < 0) return { ok: false, reason: 'nothing to clear' };
    if (!spendEnergy(1)) return { ok: false, reason: 'out of energy — end the day' };
    Object.assign(plot, emptyPlot());
    return { ok: true };
  }

  /** Sell the whole harvest basket at today's prices. */
  function sellBasket() {
    let total = 0;
    let count = 0;
    for (let i = 0; i < 6; i += 1) {
      if (state.basket[i] > 0) {
        total += state.basket[i] * sellPrice(CROPS[i], state.season);
        count += state.basket[i];
        state.basket[i] = 0;
      }
    }
    if (count === 0) return { ok: false, reason: 'basket is empty' };
    state.coins += total;
    state.totalEarned += total;
    if (state.totalEarned >= 150) state.festival = true;
    return { ok: true, coins: total, count };
  }

  function basketCount() {
    return state.basket.reduce((sum, n) => sum + n, 0);
  }

  function basketValue() {
    let total = 0;
    for (let i = 0; i < 6; i += 1) total += state.basket[i] * sellPrice(CROPS[i], state.season);
    return total;
  }

  /** End the day: watered crops grow, rain waters everything, weeds sprout, the
   *  season rolls on. Returns the day summary for the overlay. */
  function endDay() {
    let grew = 0;
    let ripened = 0;
    const rained = state.weather === 'rain';
    for (const plot of plots) {
      if (plot.crop < 0) continue;
      const span = growDays(CROPS[plot.crop], state.season);
      const wasReady = plot.progress >= span;
      if (plot.watered || rained) {
        plot.progress = Math.min(span, plot.progress + 1);
        if (plot.progress >= span && !wasReady) ripened += 1;
        if (plot.progress > 0) grew += 1;
      }
      plot.watered = false;
    }
    let weeds = 0;
    const existingWeeds = plots.filter((p) => p.weed).length;
    for (const plot of plots) {
      if (weeds + existingWeeds >= 3) break;
      if (plot.crop < 0 && !plot.weed && random() < WEED_CHANCE) {
        plot.weed = true;
        weeds += 1;
      }
    }
    state.day += 1;
    let newSeason = false;
    if (state.day > SEASON_LENGTH) {
      state.day = 1;
      state.season = (state.season + 1) % SEASONS.length;
      if (state.season === 0) state.year += 1;
      newSeason = true;
    }
    state.weather = state.tomorrow;
    state.tomorrow = rollWeather();
    state.energy = ENERGY_MAX;
    const summary = {
      day: state.day,
      season: SEASONS[state.season].name,
      grew,
      ripened,
      weeds,
      rained,
      newSeason,
    };
    state.lastSummary = summary;
    return summary;
  }

  /** Direct staging for screenshots: plant a crop with a chosen progress. */
  function stagePlot(index, cropIndex, progress, watered) {
    const plot = plotAt(index);
    if (!plot) return;
    plot.crop = cropIndex;
    plot.progress = progress;
    plot.watered = !!watered;
    plot.weed = false;
  }

  reset();
  return {
    state,
    reset,
    plant,
    buySeed,
    water,
    harvest,
    clear,
    sellBasket,
    basketCount,
    basketValue,
    endDay,
    stagePlot,
    plotAt,
  };
}
