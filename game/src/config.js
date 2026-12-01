// Taman Embun — game tuning: seasons, crops, economy and layout constants.
// Every number the rules use lives here so the rest of the game reads like the design doc.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, color: '#7ec850', sky: '#bfe8ff', leaf: '#5da83c' },
  { id: 'summer', name: 'Summer', days: 7, color: '#f2b234', sky: '#ffe9a8', leaf: '#3f9e4d' },
  { id: 'autumn', name: 'Autumn', days: 7, color: '#e07840', sky: '#ffd9b0', leaf: '#c96a2e' },
  { id: 'winter', name: 'Winter', days: 7, color: '#7fb2d9', sky: '#e8f1f8', leaf: '#5b7d99' },
];

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// A crop pays off on its own schedule: fast cheap crops fund the slow rich ones,
// and planting in a crop's favourite season grows it faster and sells it dearer.
export const CROPS = [
  { id: 'radish',    name: 'Dew Radish',    season: 'spring', days: 2, cost: 2, sell: 6,  sprout: '#8fce6e', ripe: '#e14b5a', shape: 'root' },
  { id: 'mint',      name: 'Clover Mint',   season: 'spring', days: 3, cost: 3, sell: 9,  sprout: '#6fbf7a', ripe: '#3f9e5f', shape: 'leaf' },
  { id: 'carrot',    name: 'Sun Carrot',    season: 'summer', days: 3, cost: 3, sell: 10, sprout: '#7ec850', ripe: '#f28c28', shape: 'root' },
  { id: 'melon',     name: 'Rain Melon',    season: 'summer', days: 5, cost: 6, sell: 20, sprout: '#5da83c', ripe: '#3fae6a', shape: 'vine' },
  { id: 'tomato',    name: 'Ember Tomato',  season: 'autumn', days: 4, cost: 5, sell: 17, sprout: '#6fbf7a', ripe: '#e2483a', shape: 'bush' },
  { id: 'pumpkin',   name: 'Golden Pumpkin',season: 'autumn', days: 6, cost: 8, sell: 28, sprout: '#7ec850', ripe: '#f2a007', shape: 'vine' },
  { id: 'lettuce',   name: 'Frost Lettuce', season: 'winter', days: 2, cost: 2, sell: 7,  sprout: '#a8d8a0', ripe: '#cfe8b0', shape: 'leaf' },
  { id: 'snowberry', name: 'Snowberry',     season: 'winter', days: 4, cost: 5, sell: 18, sprout: '#8fb8d8', ripe: '#7fa8e0', shape: 'bush' },
];

export const START_COINS = 30;
export const START_SEEDS = { radish: 3, mint: 2, carrot: 2, melon: 0, tomato: 0, pumpkin: 0, lettuce: 2, snowberry: 0 };
export const GOAL_COINS = 400;
export const WATERED_MIN = 40;
export const MOISTURE_DECAY = 35;
export const PEST_CHANCE = 0.16;
export const IN_SEASON_GROWTH = 2;
export const OFF_SEASON_GROWTH = 1;
export const IN_SEASON_SELL_BONUS = 1.5;

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const RAIN_CHANCE = 0.25;
export const CLOUDY_CHANCE = 0.3;

export const PLOT = { w: 96, h: 84, gapX: 14, gapY: 16 };
export const GARDEN = { x: 36, y: 118, bedGapY: 22 };
