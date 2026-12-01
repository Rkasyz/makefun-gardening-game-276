// Every pixel of Taman Embun: sky, beds, crops at each growth stage, the watering
// can that follows the mouse, the season calendar, the seed and harvest shelves,
// the toolbelt and the title / year-end screens. Canvas 2D only, no images.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, SEASONS, CROPS, DAYS_PER_SEASON, YEAR_DAYS,
  GOAL_COINS, BEDS, PLOTS_PER_BED, PLOT, GARDEN,
} from './config.js';
import {
  cropById, seasonOfDay, dayInSeason, seasonIndexOfDay, growthStage, isReady,
  bedLabel, weatherLabel, TOOL_CAN, TOOL_TROWEL, TOOL_GLOVE, TOOL_SHOVEL,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const SIDEBAR_X = 716;
const SIDEBAR_W = 528;
const TOOLBELT_Y = 648;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function plotRect(bed, slot) {
  const x = GARDEN.x + slot * (PLOT.w + PLOT.gapX);
  const y = GARDEN.y + bed * (PLOT.h + PLOT.gapY + GARDEN.bedGapY);
  return { x, y, w: PLOT.w, h: PLOT.h };
}

export function plotIndexAtPoint(px, py) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      const r = plotRect(bed, slot);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
        return bed * PLOTS_PER_BED + slot;
      }
    }
  }
  return -1;
}

export function drawBackground(ctx, world) {
  const season = seasonOfDay(world.day);
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, '#fdf6e3');
  sky.addColorStop(1, '#e8f3d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Rolling hills behind the garden.
  ctx.fillStyle = season.leaf;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.ellipse(240, 96, 420, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1020, 84, 460, 54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Sun or rain in the sky, matching the weather.
  if (world.weather === 'sunny') drawSun(ctx, 1150, 66);
  if (world.weather === 'rainy') drawRainCloud(ctx, 1150, 52);
  if (world.weather === 'cloudy') drawCloud(ctx, 1150, 56);
}

function drawSun(ctx, x, y) {
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
    ctx.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44);
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x - 26, y + 6, 18, 0, Math.PI * 2);
  ctx.arc(x, y - 6, 24, 0, Math.PI * 2);
  ctx.arc(x + 28, y + 6, 18, 0, Math.PI * 2);
  ctx.fill();
}

function drawRainCloud(ctx, x, y) {
  drawCloud(ctx, x, y);
  ctx.strokeStyle = '#5b9bd5';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 22, y + 26);
    ctx.lineTo(x + i * 22 - 5, y + 40);
    ctx.stroke();
  }
}

export function drawTopBar(ctx, world) {
  panel(ctx, 16, 12, CANVAS_WIDTH - 32, 56, 'rgba(255,252,240,0.92)');
  text(ctx, '🌱 Taman Embun', 34, 48, 26, '#3c5a24', '800');
  text(ctx, 'a four-season garden', 252, 48, 14, '#7a6a4f');
  const season = seasonOfDay(world.day);
  text(ctx, `🪙 ${world.coins} coins`, 460, 48, 20, '#8a6d1f', '800');
  text(ctx, `Goal ${Math.min(world.earned, GOAL_COINS)}/${GOAL_COINS} earned`, 640, 48, 14, '#7a6a4f');
  const goalW = 120;
  ctx.fillStyle = '#e5dcc4';
  roundRect(ctx, 640, 56, goalW, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 640, 56, goalW * Math.min(1, world.earned / GOAL_COINS), 6, 3);
  ctx.fill();
  text(ctx, `${season.name} · Day ${dayInSeason(world.day)}/${DAYS_PER_SEASON} (Year day ${world.day}/${YEAR_DAYS})`, 790, 40, 17, season.color === '#f2b234' ? '#a87608' : '#4a5a3a', '700');
  text(ctx, `${weatherLabel(world.weather)} · ${world.order && !world.order.done ? `Order: ${world.order.amount}× ${cropById(world.order.crop).name}` : 'No order'}`, 790, 60, 13, '#7a6a4f');
  text(ctx, '[M]ute  [H]elp', 1180, 48, 12, '#9a8a6f', '600', 'right');
}

function drawBed(ctx, world, bed, hoverPlot) {
  const labelY = GARDEN.y + bed * (PLOT.h + PLOT.gapY + GARDEN.bedGapY) - 8;
  text(ctx, bedLabel(bed), GARDEN.x, labelY, 13, '#6a5a3a', '700');
  // Wooden bed frame.
  const x0 = GARDEN.x - 8;
  const y0 = GARDEN.y + bed * (PLOT.h + PLOT.gapY + GARDEN.bedGapY) - 6;
  const w0 = PLOTS_PER_BED * PLOT.w + (PLOTS_PER_BED - 1) * PLOT.gapX + 16;
  ctx.fillStyle = '#a9805a';
  roundRect(ctx, x0, y0, w0, PLOT.h + 12, 10);
  ctx.fill();
  for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
    drawPlot(ctx, world, bed * PLOTS_PER_BED + slot, plotRect(bed, slot), hoverPlot);
  }
}

function drawPlot(ctx, world, index, r, hoverPlot) {
  const plot = world.plots[index];
  const wet = plot.moisture >= 40;
  ctx.fillStyle = wet ? '#5d3f24' : '#8a6a44';
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (i * r.h) / 4);
    ctx.lineTo(r.x + r.w - 8, r.y + (i * r.h) / 4);
    ctx.stroke();
  }
  if (plot.moisture >= 40) {
    ctx.fillStyle = 'rgba(90,160,220,0.35)';
    roundRect(ctx, r.x + 4, r.y + r.h - 12, r.w - 8, 8, 4);
    ctx.fill();
  }
  if (plot.crop) drawPlant(ctx, plot, r.x + r.w / 2, r.y + r.h - 14);
  if (plot.pest) drawPest(ctx, r.x + r.w - 18, r.y + 16);
  if (hoverPlot === index) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
    ctx.stroke();
  }
  if (isReady(plot)) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 12, r.y + r.h - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '✓', r.x + r.w - 12, r.y + r.h - 8, 12, '#3c5a24', '800', 'center');
  }
}

function drawPlant(ctx, plot, cx, baseY) {
  const crop = cropById(plot.crop);
  const stage = growthStage(plot);
  const leaf = crop.sprout;
  if (stage === 0) {
    // Freshly sown: three seed dots and the first two leaves.
    ctx.fillStyle = '#3a2a18';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 6);
    ctx.quadraticCurveTo(cx - 6, baseY - 14, cx - 9, baseY - 16);
    ctx.moveTo(cx, baseY - 6);
    ctx.quadraticCurveTo(cx + 6, baseY - 14, cx + 9, baseY - 16);
    ctx.stroke();
    return;
  }
  const height = stage === 1 ? 22 : stage === 2 ? 36 : 48;
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - height);
  ctx.stroke();
  // Leaves at every stage, more of them as it grows.
  ctx.fillStyle = leaf;
  const leaves = stage + 1;
  for (let i = 0; i < leaves; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const ly = baseY - 8 - (i * height) / (leaves + 1);
    ctx.beginPath();
    ctx.ellipse(cx + side * 9, ly, 10, 5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) drawRipeFruit(ctx, crop, cx, baseY - height);
  else if (stage === 2) drawBud(ctx, crop, cx, baseY - height);
}

function drawBud(ctx, crop, cx, y) {
  ctx.fillStyle = crop.ripe;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx, y - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawRipeFruit(ctx, crop, cx, y) {
  ctx.fillStyle = crop.ripe;
  if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.ellipse(cx, y + 12, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 4, y + 8, 3, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'vine') {
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.quadraticCurveTo(cx - 18, y + 6, cx - 24, y + 18);
    ctx.moveTo(cx, y);
    ctx.quadraticCurveTo(cx + 18, y + 6, cx + 24, y + 18);
    ctx.stroke();
    for (const dx of [-24, 24]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.arc(cx + dx, y + 20, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'bush') {
    for (const [dx, dy] of [[-10, -4], [10, -8], [0, -14], [-4, 4], [12, 2]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.arc(cx + dx, y + dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // leaf: a full head of leaves.
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.ellipse(cx, y - 6, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, y - 14, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPest(ctx, x, y) {
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.ellipse(x, y, 7, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 1.5;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(x - 5, y + dy);
    ctx.lineTo(x - 10, y + dy - 3);
    ctx.moveTo(x + 5, y + dy);
    ctx.lineTo(x + 10, y + dy - 3);
    ctx.stroke();
  }
  text(ctx, '!', x, y - 12, 14, '#d23b2e', '800', 'center');
}

export function drawCalendar(ctx, world) {
  const x = SIDEBAR_X;
  const y = 84;
  const w = SIDEBAR_W;
  const h = 168;
  panel(ctx, x, y, w, h, 'rgba(255,252,240,0.94)');
  text(ctx, "📅 The season's calendar", x + 16, y + 26, 16, '#3c5a24', '800');
  const cellW = 46;
  const cellH = 26;
  const startX = x + 96;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const rowY = y + 40 + s * 30;
    const season = SEASONS[s];
    ctx.fillStyle = season.color;
    roundRect(ctx, x + 16, rowY - 2, 72, 24, 6);
    ctx.fill();
    text(ctx, season.name, x + 52, rowY + 15, 13, '#fff', '700', 'center');
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const cx = startX + (d - 1) * (cellW + 4);
      const dayNumber = s * DAYS_PER_SEASON + d;
      const isToday = dayNumber === world.day;
      const isPast = dayNumber < world.day;
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#e8e0cc' : '#f4efe0';
      roundRect(ctx, cx, rowY - 2, cellW, 24, 6);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#8a6d1f';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text(ctx, String(d), cx + cellW / 2, rowY + 15, 13, isPast ? '#a89a7c' : '#4a3f2a', isToday ? '800' : '600', 'center');
    }
  }
  const season = seasonOfDay(world.day);
  text(ctx, `${season.name} favours ${CROPS.filter((c) => c.season === season.id).map((c) => c.name).join(' & ')} — 2× growth, +50% sale.`, x + 16, y + h - 10, 12, '#7a6a4f');
}

export function drawSeedShelf(ctx, world) {
  const x = SIDEBAR_X;
  const y = 264;
  const w = SIDEBAR_W;
  const h = 128;
  panel(ctx, x, y, w, h, 'rgba(255,252,240,0.94)');
  text(ctx, '🌰 Seed inventory — click a seed, then a plot (keys 1–8)', x + 16, y + 26, 15, '#3c5a24', '800');
  const cellW = 118;
  const cellH = 34;
  CROPS.forEach((crop, i) => {
    const cx = x + 14 + (i % 4) * (cellW + 6);
    const cy = y + 40 + Math.floor(i / 4) * (cellH + 8);
    const selected = world.tool === TOOL_TROWEL && world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : crop.season === seasonOfDay(world.day).id ? '#eaf6dc' : '#f4efe0';
    roundRect(ctx, cx, cy, cellW, cellH, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#8a6d1f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(cx + 12, cy + 17, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1} ${crop.name}`, cx + 24, cy + 15, 11, '#4a3f2a', '700');
    text(ctx, `×${world.seeds[crop.id] || 0} · ${crop.cost}c · ${crop.days}d`, cx + 24, cy + 29, 10, '#7a6a4f');
  });
  text(ctx, 'Buy seeds: press B, or click a seed with 0 left', x + 16, y + h - 8, 11, '#9a8a6f');
}

export function drawHarvestShelf(ctx, world) {
  const x = SIDEBAR_X;
  const y = 404;
  const w = SIDEBAR_W;
  const h = 104;
  panel(ctx, x, y, w, h, 'rgba(255,252,240,0.94)');
  text(ctx, '🧺 Harvest inventory', x + 16, y + 26, 15, '#3c5a24', '800');
  const total = CROPS.reduce((sum, c) => sum + (world.harvest[c.id] || 0), 0);
  if (total === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops glow gold. Pick them with the glove (E).', x + 16, y + 56, 12, '#7a6a4f');
    if (world.order && !world.order.done) {
      text(ctx, `📦 Market order: ${world.order.amount}× ${cropById(world.order.crop).name} → +${world.order.reward}c`, x + 16, y + 80, 12, '#8a6d1f', '700');
    }
  } else {
    const parts = CROPS.filter((c) => (world.harvest[c.id] || 0) > 0)
      .map((c) => `${c.name} ×${world.harvest[c.id]}`);
    text(ctx, parts.join('   ·   '), x + 16, y + 50, 14, '#4a3f2a', '700');
    text(ctx, `${total} crops waiting — press S to sell them all.`, x + 16, y + 70, 12, '#7a6a4f');
    if (world.order && !world.order.done) {
      text(ctx, `📦 Market order: ${world.order.amount}× ${cropById(world.order.crop).name} → +${world.order.reward}c`, x + 16, y + 90, 12, '#8a6d1f', '700');
    }
  }
}

export function drawButtons(ctx, world) {
  const x = SIDEBAR_X;
  const y = 520;
  const w = SIDEBAR_W;
  panel(ctx, x, y, w, 52, 'rgba(255,252,240,0.94)');
  drawButton(ctx, x + 14, y + 10, 150, 32, '🌙 End day (N)', '#7ec850');
  drawButton(ctx, x + 176, y + 10, 150, 32, '💰 Sell harvest (S)', '#f2b234');
  drawButton(ctx, x + 338, y + 10, 176, 32, '🌰 Buy seeds (B)', '#7fb2d9');
}

function drawButton(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  roundRect(ctx, x, y + h - 6, w, 6, 3);
  ctx.fill();
  text(ctx, label, x + w / 2, y + 21, 14, '#fff', '800', 'center');
}

export function drawToolbelt(ctx, world) {
  panel(ctx, 16, TOOLBELT_Y, 660, 96, 'rgba(255,252,240,0.94)');
  text(ctx, 'Tools — click or press a key', 32, TOOLBELT_Y + 24, 14, '#3c5a24', '800');
  const tools = [
    { id: TOOL_CAN, key: 'Q', name: 'Watering can', desc: 'water a plot' },
    { id: TOOL_TROWEL, key: 'W', name: 'Trowel', desc: 'plant the seed' },
    { id: TOOL_GLOVE, key: 'E', name: 'Harvest glove', desc: 'pick ripe crops' },
    { id: TOOL_SHOVEL, key: 'R', name: 'Shovel', desc: 'clear a plot' },
  ];
  tools.forEach((tool, i) => {
    const x = 32 + i * 158;
    const y = TOOLBELT_Y + 34;
    const selected = world.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f4efe0';
    roundRect(ctx, x, y, 148, 50, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#8a6d1f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    text(ctx, `[${tool.key}] ${tool.name}`, x + 12, y + 20, 13, '#4a3f2a', '800');
    text(ctx, tool.desc, x + 12, y + 38, 11, '#7a6a4f');
  });
  // Message line.
  const shown = Date.now() < world.messageUntil || world.over ? world.message : 'Click a bed to tend it. Watered plants grow overnight.';
  text(ctx, shown, 700, TOOLBELT_Y + 62, 14, '#4a3f2a', '600');
}

export function drawWateringCanCursor(ctx, world, mouse) {
  if (world.tool !== TOOL_CAN || !mouse.inside) return;
  const x = mouse.x;
  const y = mouse.y;
  ctx.save();
  ctx.translate(x + 14, y - 26);
  // Can body.
  ctx.fillStyle = '#5b9bd5';
  roundRect(ctx, 0, 0, 34, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#4a86c2';
  ctx.beginPath();
  ctx.moveTo(34, 6);
  ctx.lineTo(52, -2);
  ctx.lineTo(52, 10);
  ctx.lineTo(34, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a86c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(6, 4, 8, Math.PI, 0);
  ctx.stroke();
  // Droplets falling from the spout.
  ctx.fillStyle = 'rgba(90,160,220,0.85)';
  const t = Date.now() / 240;
  for (let i = 0; i < 3; i += 1) {
    const dy = ((t + i * 0.33) % 1) * 26;
    ctx.beginPath();
    ctx.arc(52 + i * 3, 12 + dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawTooltip(ctx, world, mouse, hoverPlot) {
  if (hoverPlot < 0 || !mouse.inside) return;
  const plot = world.plots[hoverPlot];
  const lines = [];
  if (!plot.crop) lines.push('Empty soil', `Moisture ${plot.moisture}% — water it after planting`);
  else {
    const crop = cropById(plot.crop);
    lines.push(`${crop.name} — ${isReady(plot) ? 'RIPE! Pick it' : `stage ${growthStage(plot) + 1}/4, ${plot.growth}/${crop.days} growth`}`);
    lines.push(`Moisture ${plot.moisture}%${plot.moisture < 40 ? ' — thirsty!' : ''}${plot.pest ? ' · Aphids! Click to shoo' : ''}`);
  }
  const w = 250;
  const h = 48;
  let x = Math.min(mouse.x + 18, CANVAS_WIDTH - w - 8);
  let y = Math.min(mouse.y + 18, CANVAS_HEIGHT - h - 8);
  panel(ctx, x, y, w, h, 'rgba(40,32,20,0.92)');
  text(ctx, lines[0], x + 10, y + 20, 13, '#fff', '700');
  text(ctx, lines[1], x + 10, y + 38, 11, '#ffe9a8');
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30,40,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 290, 150, 700, 470, 'rgba(255,252,240,0.98)');
  text(ctx, '🌱 Taman Embun', 640, 220, 52, '#3c5a24', '800', 'center');
  text(ctx, 'A four-season gardening game', 640, 256, 20, '#7a6a4f', '600', 'center');
  const lines = [
    'Plant seeds in the beds, water them with the can, and watch them grow.',
    'Crops grow overnight — but only if their soil is wet. Rain waters for free.',
    'Each crop loves one season: plant it then to grow twice as fast and sell for more.',
    'Fill the market order, sell your harvest, and earn 400 coins before winter ends.',
    '',
    'Mouse: click beds, seeds and buttons.  Keys: 1–8 seeds · Q can · W trowel',
    'E glove · R shovel · N end day · S sell · B buy seeds · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 26, 15, '#4a3f2a', '600', 'center'));
  drawButton(ctx, 490, 540, 300, 48, '▶  Start gardening', '#7ec850');
  text(ctx, 'Click anywhere to start', 640, 606, 13, '#9a8a6f', '600', 'center');
}

export function drawSummary(ctx, world) {
  ctx.fillStyle = 'rgba(30,40,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 330, 150, 620, 460, 'rgba(255,252,240,0.98)');
  text(ctx, world.won ? '🏆 A year in bloom!' : '🍂 The year has ended', 640, 220, 40, '#3c5a24', '800', 'center');
  text(ctx, world.won
    ? `You earned ${world.earned} coins — the garden paid for itself!`
    : `You earned ${world.earned} coins of the ${GOAL_COINS}-coin goal.`, 640, 262, 17, '#7a6a4f', '600', 'center');
  const rows = [
    ['Seeds planted', world.plantedCount],
    ['Plots watered', world.wateredCount],
    ['Crops harvested', world.harvestedCount],
    ['Market orders filled', world.ordersDone],
    ['Coins in hand', world.coins],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 320 + i * 34, 16, '#4a3f2a', '600');
    text(ctx, String(value), 860, 320 + i * 34, 16, '#3c5a24', '800', 'right');
  });
  drawButton(ctx, 490, 520, 300, 48, '↻  Play another year', '#7ec850');
  text(ctx, 'Press Enter or click to play again', 640, 592, 13, '#9a8a6f', '600', 'center');
}

export function drawGame(ctx, world, screen, mouse, hoverPlot) {
  drawBackground(ctx, world);
  drawTopBar(ctx, world);
  for (let bed = 0; bed < BEDS; bed += 1) drawBed(ctx, world, bed, hoverPlot);
  drawCalendar(ctx, world);
  drawSeedShelf(ctx, world);
  drawHarvestShelf(ctx, world);
  drawButtons(ctx, world);
  drawToolbelt(ctx, world);
  drawTooltip(ctx, world, mouse, hoverPlot);
  drawWateringCanCursor(ctx, world, mouse);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER) drawSummary(ctx, world);
}
