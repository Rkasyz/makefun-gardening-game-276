// The garden's state and rules: planting, watering, growth, pests, harvest,
// the market order, the day cycle and the year's end. No drawing lives here.

import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, CROPS, SEASONS, DAYS_PER_SEASON, YEAR_DAYS,
  START_COINS, START_SEEDS, GOAL_COINS, WATERED_MIN, MOISTURE_DECAY, PEST_CHANCE,
  IN_SEASON_GROWTH, OFF_SEASON_GROWTH, IN_SEASON_SELL_BONUS,
  WEATHERS, RAIN_CHANCE, CLOUDY_CHANCE,
} from './config.js';
import { mulberry32, pickRandom } from './random.js';

export const TOOL_CAN = 'can';
export const TOOL_TROWEL = 'trowel';
export const TOOL_GLOVE = 'glove';
export const TOOL_SHOVEL = 'shovel';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.days) return 3;
  if (plot.growth >= Math.ceil(crop.days * 0.66)) return 2;
  if (plot.growth >= 1) return 1;
  return 0;
}

export function isReady(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, growth: 0, moisture: 30, pest: false });
  }
  const world = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots,
    tool: TOOL_CAN,
    selectedCrop: 'radish',
    weather: 'sunny',
    order: null,
    ordersDone: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    message: 'Welcome to Taman Embun! Pick a seed, plant it, water it, harvest it.',
    messageUntil: 0,
    over: false,
    won: false,
    log: [],
  };
  for (const crop of CROPS) world.harvest[crop.id] = 0;
  world.order = newMarketOrder(world);
  return world;
}

export function say(world, text) {
  world.message = text;
  world.messageUntil = Date.now() + 5200;
  world.log.push(`Day ${world.day}: ${text}`);
  if (world.log.length > 40) world.log.shift();
}

export function newMarketOrder(world) {
  const crop = pickRandom(world.rng, CROPS);
  const amount = 2 + Math.floor(world.rng() * 3);
  const reward = Math.round(crop.sell * amount * 0.9) + 6;
  return { crop: crop.id, amount, reward, done: false };
}

export function plantSeed(world, plotIndex) {
  const plot = world.plots[plotIndex];
  const crop = cropById(world.selectedCrop);
  if (world.over) return 'done';
  if (plot.crop) return 'occupied';
  if ((world.seeds[crop.id] || 0) <= 0) {
    say(world, `No ${crop.name} seeds left — buy more at the seed shop (B).`);
    return 'noseed';
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 45);
  plot.pest = false;
  world.plantedCount += 1;
  say(world, `Planted ${crop.name}. Water it so it grows — it loves ${crop.season}.`);
  return 'planted';
}

export function waterPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over) return 'done';
  if (plot.pest) {
    plot.pest = false;
    say(world, 'Shooed the aphids away! The plant can grow again.');
    return 'pest';
  }
  if (!plot.crop) {
    plot.moisture = 100;
    say(world, 'Watered bare soil. Plant a seed here first.');
    return 'soil';
  }
  plot.moisture = 100;
  world.wateredCount += 1;
  say(world, `Watered the ${cropById(plot.crop).name}.`);
  return 'watered';
}

export function harvestPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over) return 'done';
  if (plot.pest) {
    plot.pest = false;
    say(world, 'Shooed the aphids away! The plant can grow again.');
    return 'pest';
  }
  if (!plot.crop) return 'empty';
  if (!isReady(plot)) {
    say(world, `${cropById(plot.crop).name} is not ripe yet — keep watering it.`);
    return 'unripe';
  }
  world.harvest[plot.crop] += 1;
  world.harvestedCount += 1;
  const name = cropById(plot.crop).name;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 55;
  say(world, `Harvested ${name}! Sell it or save it for a market order.`);
  checkOrder(world);
  return 'harvested';
}

export function clearPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over) return 'done';
  if (!plot.crop && !plot.pest) return 'empty';
  plot.crop = null;
  plot.growth = 0;
  plot.pest = false;
  plot.moisture = 40;
  say(world, 'Cleared the plot. Fresh soil, ready for a new seed.');
  return 'cleared';
}

export function applyTool(world, plotIndex) {
  if (world.tool === TOOL_TROWEL) return plantSeed(world, plotIndex);
  if (world.tool === TOOL_CAN) return waterPlot(world, plotIndex);
  if (world.tool === TOOL_GLOVE) return harvestPlot(world, plotIndex);
  return clearPlot(world, plotIndex);
}

export function buySeed(world, cropId, count) {
  const crop = cropById(cropId);
  const price = crop.cost * count;
  if (world.coins < price) {
    say(world, `Not enough coins for ${count}× ${crop.name} seeds (${price}c). Sell some harvest first.`);
    return false;
  }
  world.coins -= price;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + count;
  say(world, `Bought ${count}× ${crop.name} seeds for ${price} coins.`);
  return true;
}

export function sellHarvest(world) {
  const season = seasonOfDay(world.day);
  let gained = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const count = world.harvest[crop.id];
    if (count <= 0) continue;
    const price = crop.season === season.id
      ? Math.round(crop.sell * IN_SEASON_SELL_BONUS)
      : crop.sell;
    gained += count * price;
    sold += count;
    world.harvest[crop.id] = 0;
  }
  if (sold === 0) {
    say(world, 'Nothing to sell yet — harvest a ripe crop first.');
    return 0;
  }
  world.coins += gained;
  world.earned += gained;
  say(world, `Sold ${sold} crops for ${gained} coins${season.name === 'Spring' ? '.' : ` (in-season bonus in ${season.name}!).`}`);
  return gained;
}

export function checkOrder(world) {
  const order = world.order;
  if (!order || order.done) return;
  if ((world.harvest[order.crop] || 0) >= order.amount) {
    world.harvest[order.crop] -= order.amount;
    world.coins += order.reward;
    world.earned += order.reward;
    world.ordersDone += 1;
    order.done = true;
    say(world, `Market order filled: ${order.amount}× ${cropById(order.crop).name} → +${order.reward} coins!`);
    world.order = newMarketOrder(world);
  }
}

export function rollWeather(world) {
  const roll = world.rng();
  if (roll < RAIN_CHANCE) return 'rainy';
  if (roll < RAIN_CHANCE + CLOUDY_CHANCE) return 'cloudy';
  return 'sunny';
}

export function endDay(world) {
  if (world.over) return;
  const season = seasonOfDay(world.day);
  // Overnight growth: a watered plot grows; its favourite season grows twice as fast.
  for (const plot of world.plots) {
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
      continue;
    }
    if (plot.pest) {
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
      continue;
    }
    if (plot.moisture >= WATERED_MIN) {
      const crop = cropById(plot.crop);
      plot.growth += crop.season === season.id ? IN_SEASON_GROWTH : OFF_SEASON_GROWTH;
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
  }
  // Rain waters every bed; a dry day may bring aphids to one planted plot.
  if (world.weather === 'rainy') {
    for (const plot of world.plots) plot.moisture = 100;
  } else if (world.rng() < PEST_CHANCE) {
    const planted = world.plots.map((p, i) => (p.crop && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const target = planted[Math.floor(world.rng() * planted.length)];
      world.plots[target].pest = true;
      say(world, `Aphids appeared on a ${cropById(world.plots[target].crop).name}! Click the plot to shoo them.`);
    }
  }
  world.day += 1;
  if (world.day > YEAR_DAYS) {
    world.over = true;
    world.won = world.earned + world.coins - START_COINS >= GOAL_COINS || world.earned >= GOAL_COINS;
    say(world, world.won
      ? `The year ends in bloom — you earned ${world.earned} coins!`
      : `The year ends. You earned ${world.earned} coins of the ${GOAL_COINS} goal.`);
    return;
  }
  world.weather = rollWeather(world);
  if (world.weather === 'rainy') say(world, `Day ${world.day} — rain! Every bed is watered for free.`);
}

export function restartWorld(world) {
  const fresh = createWorld(world.seed + 1);
  Object.keys(world).forEach((key) => delete world[key]);
  Object.assign(world, fresh);
}

export function plotAt(world, bed, slot) {
  return world.plots[bed * PLOTS_PER_BED + slot];
}

export function bedLabel(bed) {
  return ['North Bed', 'East Bed', 'South Bed', 'West Bed'][bed];
}

export function weatherLabel(weather) {
  return { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' }[weather];
}
