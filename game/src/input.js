// Mouse and keyboard: where the pointer is, which plot it hovers, which button it
// pressed, and which keys pick tools, seeds and day actions. No game rules here.

import { CROPS } from './config.js';
import { plotIndexAtPoint } from './render.js';
import {
  applyTool, buySeed, sellHarvest, endDay, cropById,
  TOOL_CAN, TOOL_TROWEL, TOOL_GLOVE, TOOL_SHOVEL,
} from './world.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

export function createMouse() {
  return { x: 0, y: 0, inside: false };
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function inRect(p, x, y, w, h) {
  return p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
}

// The sidebar buttons, in canvas coordinates — shared with the click handler.
export const SIDEBAR_BUTTONS = {
  endDay: { x: 730, y: 530, w: 150, h: 32 },
  sell: { x: 892, y: 530, w: 150, h: 32 },
  buy: { x: 1054, y: 530, w: 176, h: 32 },
};

export function attachInput(canvas, world, hooks) {
  const mouse = createMouse();
  let hoverPlot = -1;

  function updateHover(point) {
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    hoverPlot = plotIndexAtPoint(point.x, point.y);
  }

  canvas.addEventListener('pointermove', (event) => updateHover(canvasPoint(canvas, event)));
  canvas.addEventListener('pointerleave', () => { mouse.inside = false; hoverPlot = -1; });

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const point = canvasPoint(canvas, event);
    updateHover(point);
    if (hooks.screen === 'title') {
      hooks.startGame();
      sfx.click();
      return;
    }
    if (hooks.screen === 'over') {
      hooks.restart();
      sfx.click();
      return;
    }
    if (inRect(point, SIDEBAR_BUTTONS.endDay.x, SIDEBAR_BUTTONS.endDay.y, SIDEBAR_BUTTONS.endDay.w, SIDEBAR_BUTTONS.endDay.h)) {
      endDay(world);
      sfx.day();
      hooks.afterAction();
      return;
    }
    if (inRect(point, SIDEBAR_BUTTONS.sell.x, SIDEBAR_BUTTONS.sell.y, SIDEBAR_BUTTONS.sell.w, SIDEBAR_BUTTONS.sell.h)) {
      if (sellHarvest(world) > 0) sfx.coin();
      else sfx.error();
      hooks.afterAction();
      return;
    }
    if (inRect(point, SIDEBAR_BUTTONS.buy.x, SIDEBAR_BUTTONS.buy.y, SIDEBAR_BUTTONS.buy.w, SIDEBAR_BUTTONS.buy.h)) {
      hooks.openShop();
      sfx.click();
      return;
    }
    // Seed shelf: click a seed to pick it up with the trowel.
    const shelf = seedCellAt(point);
    if (shelf >= 0) {
      const crop = CROPS[shelf];
      world.tool = TOOL_TROWEL;
      world.selectedCrop = crop.id;
      if ((world.seeds[crop.id] || 0) <= 0) buySeed(world, crop.id, 3);
      else sfx.click();
      hooks.afterAction();
      return;
    }
    const plot = plotIndexAtPoint(point.x, point.y);
    if (plot >= 0) {
      const before = world.plots[plot].crop;
      const result = applyTool(world, plot);
      if (result === 'planted') sfx.plant();
      else if (result === 'watered' || result === 'soil' || result === 'pest') sfx.water();
      else if (result === 'harvested') sfx.harvest();
      else if (result === 'cleared') sfx.click();
      else if (result === 'noseed' || result === 'unripe') sfx.error();
      if (before && result === 'harvested') hooks.afterAction();
      hooks.afterAction();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'm') {
      const nowMuted = toggleMute();
      world.message = nowMuted ? 'Sound off.' : 'Sound on.';
      world.messageUntil = Date.now() + 2000;
      return;
    }
    if (hooks.screen === 'title' && (key === 'enter' || key === ' ')) {
      hooks.startGame();
      return;
    }
    if (hooks.screen === 'over' && key === 'enter') {
      hooks.restart();
      return;
    }
    if (hooks.screen !== 'play') return;
    if (key >= '1' && key <= '8') {
      const crop = CROPS[Number(key) - 1];
      world.tool = TOOL_TROWEL;
      world.selectedCrop = crop.id;
      sfx.click();
      hooks.afterAction();
      return;
    }
    if (key === 'q') { world.tool = TOOL_CAN; sfx.click(); }
    else if (key === 'w') { world.tool = TOOL_TROWEL; sfx.click(); }
    else if (key === 'e') { world.tool = TOOL_GLOVE; sfx.click(); }
    else if (key === 'r') { world.tool = TOOL_SHOVEL; sfx.click(); }
    else if (key === 'n' || key === 'enter') { endDay(world); sfx.day(); }
    else if (key === 's') { if (sellHarvest(world) > 0) sfx.coin(); else sfx.error(); }
    else if (key === 'b') { hooks.openShop(); sfx.click(); }
    else if (key === 'h') { hooks.toggleHelp(); }
    else return;
    hooks.afterAction();
  });

  return {
    mouse,
    get hoverPlot() { return hoverPlot; },
  };
}

// Seed shelf cells, in the same coordinates render.js draws them.
export function seedCellAt(point) {
  const x0 = 716;
  const y0 = 264;
  const cellW = 118;
  const cellH = 34;
  for (let i = 0; i < CROPS.length; i += 1) {
    const cx = x0 + 14 + (i % 4) * (cellW + 6);
    const cy = y0 + 40 + Math.floor(i / 4) * (cellH + 8);
    if (inRect(point, cx, cy, cellW, cellH)) return i;
  }
  return -1;
}

export function shopChoice(world, cropId) {
  return buySeed(world, cropId, 3);
}

export { cropById };
