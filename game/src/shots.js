// Screenshot scenes behind ?shot=spring|summer|autumn|winter. Each one plays the real
// rules forward from a fresh world for a fixed number of days, steered by a simple
// gardener (sell the harvest, buy the season's seeds, plant empty beds, water
// everything, pick about half the ripe crops), so the frame is what a real game
// looks like at that season and the same seed always gives the same frame.

import { CROPS, GARDEN, PLOT } from './config.js';
import {
  createWorld, seasonOfDay, isReady, plantSeed, waterPlot, harvestPlot,
  buySeed, sellHarvest, endDay, TOOL_CAN, TOOL_TROWEL, TOOL_GLOVE,
} from './world.js';

const TARGET_DAYS = { spring: 4, summer: 10, autumn: 19, winter: 27 };

function tendDay(world) {
  sellHarvest(world);
  const season = seasonOfDay(world.day);
  const favoured = CROPS.filter((c) => c.season === season.id);
  for (const crop of favoured) {
    if ((world.seeds[crop.id] || 0) < 6) buySeed(world, crop.id, 6);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop) continue;
    const crop = favoured[i % favoured.length];
    world.selectedCrop = crop.id;
    world.tool = TOOL_TROWEL;
    plantSeed(world, i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop) continue;
    world.tool = TOOL_CAN;
    waterPlot(world, i);
    if (isReady(plot) && world.rng() < 0.5) {
      world.tool = TOOL_GLOVE;
      harvestPlot(world, i);
    }
  }
  world.tool = TOOL_CAN;
}

/**
 * Reset `world` in place to the named scene and return the mouse position that
 * puts the watering can in hand over the beds.
 */
export function stageShot(name, world) {
  const fresh = createWorld(7);
  Object.keys(world).forEach((key) => delete world[key]);
  Object.assign(world, fresh);
  const target = TARGET_DAYS[name] ?? TARGET_DAYS.spring;
  while (world.day < target) {
    tendDay(world);
    endDay(world);
  }
  tendDay(world);
  // A final morning's sowing fills every empty bed, so the frame shows fresh
  // sprouts beside half-grown and ripe plants.
  const season = seasonOfDay(world.day);
  const favoured = CROPS.filter((c) => c.season === season.id);
  for (const crop of favoured) buySeed(world, crop.id, 9);
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) continue;
    for (const crop of favoured) {
      world.selectedCrop = crop.id;
      world.tool = TOOL_TROWEL;
      if (plantSeed(world, i) === 'planted') break;
    }
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) {
      world.tool = TOOL_CAN;
      waterPlot(world, i);
    }
  }
  world.tool = TOOL_CAN;
  world.selectedCrop = favoured[0].id;
  world.message = `${season.name}, day ${world.day} — the beds are full, the can is in hand.`;
  world.messageUntil = Date.now() + 120000;
  const mx = GARDEN.x + 2 * (PLOT.w + PLOT.gapX) + PLOT.w / 2;
  const my = GARDEN.y + (PLOT.h + PLOT.gapY + GARDEN.bedGapY) + PLOT.h / 2;
  return { x: mx, y: my };
}
