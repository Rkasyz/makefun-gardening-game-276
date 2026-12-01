// Taman Embun — boot and frame loop. Wires the world, the renderer and the input
// together, runs the title / play / year-end screens, and stages the ?shot=
// screenshot scenes (a real game state, played forward by the rules).

import { CANVAS_WIDTH, CANVAS_HEIGHT, CROPS } from './config.js';
import { createWorld, restartWorld, buySeed } from './world.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261201;

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let shopOpen = false;
let helpOpen = false;

const input = attachInput(canvas, world, {
  get screen() { return screen; },
  startGame() {
    screen = SCREEN_PLAY;
    sfx.day();
  },
  restart() {
    restartWorld(world);
    screen = SCREEN_TITLE;
  },
  openShop() { shopOpen = !shopOpen; },
  toggleHelp() { helpOpen = !helpOpen; },
  afterAction() {
    if (world.over) screen = SCREEN_OVER;
  },
});

if (shotName) {
  const mouseAt = stageShot(shotName, world);
  screen = SCREEN_PLAY;
  input.mouse.x = mouseAt.x;
  input.mouse.y = mouseAt.y;
  input.mouse.inside = true;
}

// --- seed shop overlay (B key or the Buy seeds button) ---
const SHOP = { x: 380, y: 170, w: 520, h: 420 };
function shopRowAt(point) {
  if (!shopOpen) return -1;
  for (let i = 0; i < CROPS.length; i += 1) {
    const y = SHOP.y + 64 + i * 40;
    if (point.x >= SHOP.x + 16 && point.x < SHOP.x + SHOP.w - 16 && point.y >= y && point.y < y + 34) return i;
  }
  return -1;
}

canvas.addEventListener('pointerdown', (event) => {
  if (!shopOpen) return;
  const rect = canvas.getBoundingClientRect();
  const point = {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
  const row = shopRowAt(point);
  if (row >= 0) {
    if (buySeed(world, CROPS[row].id, 3)) sfx.coin();
    else sfx.error();
    return;
  }
  if (point.x < SHOP.x || point.x > SHOP.x + SHOP.w || point.y < SHOP.y || point.y > SHOP.y + SHOP.h) {
    shopOpen = false;
  }
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    shopOpen = false;
    helpOpen = false;
  }
});

function drawShopOverlay() {
  if (!shopOpen) return;
  ctx.fillStyle = 'rgba(30,40,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = 'rgba(255,252,240,0.98)';
  ctx.beginPath();
  ctx.roundRect(SHOP.x, SHOP.y, SHOP.w, SHOP.h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#3c5a24';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌰 Seed shop — 3 seeds a packet', SHOP.x + 20, SHOP.y + 34);
  ctx.fillStyle = '#7a6a4f';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`Your coins: ${world.coins} — click a row to buy, click outside to close`, SHOP.x + 20, SHOP.y + 56);
  CROPS.forEach((crop, i) => {
    const y = SHOP.y + 64 + i * 40;
    ctx.fillStyle = i % 2 === 0 ? '#f4efe0' : '#faf6ea';
    ctx.beginPath();
    ctx.roundRect(SHOP.x + 16, y, SHOP.w - 32, 34, 8);
    ctx.fill();
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(SHOP.x + 34, y + 17, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3f2a';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`${crop.name} — loves ${crop.season}, ripe in ${crop.days}d, sells ${crop.sell}c`, SHOP.x + 50, y + 22);
    ctx.fillStyle = '#8a6d1f';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`3 for ${crop.cost * 3}c`, SHOP.x + SHOP.w - 30, y + 22);
    ctx.textAlign = 'left';
  });
}

function drawHelpOverlay() {
  if (!helpOpen) return;
  ctx.fillStyle = 'rgba(30,40,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = 'rgba(255,252,240,0.98)';
  ctx.beginPath();
  ctx.roundRect(340, 220, 600, 300, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#3c5a24';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play', CANVAS_WIDTH / 2, 264);
  ctx.fillStyle = '#4a3f2a';
  ctx.font = '600 15px system-ui, sans-serif';
  const lines = [
    '1. Pick a seed (click the shelf, or keys 1–8), then click a plot to plant it.',
    '2. Water it with the can (Q) — a plant only grows overnight on wet soil.',
    '3. When it glows gold it is ripe: pick it with the glove (E).',
    '4. Sell the harvest (S), fill the market order, buy more seeds (B).',
    '5. End the day (N) to grow the garden. Earn 400 coins before winter ends.',
    'Aphids stall a plant — click the plot to shoo them. Rain waters for free.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_WIDTH / 2, 306 + i * 30));
  ctx.fillStyle = '#9a8a6f';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Press H or Esc to close', CANVAS_WIDTH / 2, 500);
  ctx.textAlign = 'left';
}

function frame() {
  if (world.over && screen === SCREEN_PLAY) {
    screen = SCREEN_OVER;
    if (world.won) sfx.win();
  }
  drawGame(ctx, world, screen, input.mouse, input.hoverPlot);
  drawShopOverlay();
  drawHelpOverlay();
  if (statusLine) {
    const ripe = world.plots.filter((p) => p.crop && p.growth >= 0).length;
    statusLine.textContent = `Day ${world.day} of 28, ${world.coins} coins, ${ripe} planted plots. ${world.message}`;
  }
  requestAnimationFrame(frame);
}

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
requestAnimationFrame(frame);
window.__tamanEmbunReady = true;
