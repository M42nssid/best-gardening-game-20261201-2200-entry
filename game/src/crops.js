// The six crops of Sunnyplot Garden. Every crop is an original Sunnyplot plant:
// its days to grow, its seed cost, its sale price, the seasons it loves, and the
// colours the renderer draws it with at each growth stage.
export const CROPS = [
  {
    id: 'sunberry',
    name: 'Sunberry',
    days: 3,
    cost: 4,
    sell: 10,
    seasons: [0],
    blurb: 'Sweet red berries. Loves Spring.',
    fruit: '#e23b3b',
    leaf: '#3f9e3f',
    stem: '#2f7d2f',
  },
  {
    id: 'goldcarrot',
    name: 'Goldcarrot',
    days: 2,
    cost: 3,
    sell: 7,
    seasons: [0, 1, 2, 3],
    blurb: 'Quick and golden. Grows all year.',
    fruit: '#f08c1e',
    leaf: '#4fae4f',
    stem: '#2f7d2f',
  },
  {
    id: 'skybean',
    name: 'Skybean',
    days: 4,
    cost: 6,
    sell: 15,
    seasons: [1],
    blurb: 'Climbs high in Summer sun.',
    fruit: '#7ec850',
    leaf: '#2f8f5b',
    stem: '#2f7d2f',
  },
  {
    id: 'starflower',
    name: 'Starflower',
    days: 4,
    cost: 5,
    sell: 14,
    seasons: [1],
    blurb: 'A flower worth more than food.',
    fruit: '#ffd94d',
    leaf: '#3f9e3f',
    stem: '#3a7d44',
  },
  {
    id: 'emberpump',
    name: 'Emberpump',
    days: 5,
    cost: 8,
    sell: 22,
    seasons: [2],
    blurb: 'Slow, heavy, worth it in Autumn.',
    fruit: '#e07b2e',
    leaf: '#4d8a2e',
    stem: '#2f6d1f',
  },
  {
    id: 'snowleaf',
    name: 'Snowleaf',
    days: 2,
    cost: 3,
    sell: 8,
    seasons: [3],
    blurb: 'Crisp leaves that love the cold.',
    fruit: '#bfe8c8',
    leaf: '#7fc8a8',
    stem: '#3a7d44',
  },
];

/** Growth days for a crop in a season: one day faster in season, one slower out of it. */
export function growDays(crop, seasonIndex) {
  if (crop.seasons.includes(seasonIndex)) return Math.max(1, crop.days - 1);
  if (crop.seasons.length === 4) return crop.days;
  return crop.days + 1;
}

/** Sale price of one harvested crop in a season: +50% when it is in season. */
export function sellPrice(crop, seasonIndex) {
  return crop.seasons.includes(seasonIndex) ? Math.round(crop.sell * 1.5) : crop.sell;
}

/** Stage 0..3 from progress over the growth span. */
export function growthStage(progress, span) {
  if (progress <= 0) return 0;
  if (progress >= span) return 3;
  return Math.min(2, Math.floor((progress / span) * 3));
}
