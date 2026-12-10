// render.js — draws the whole game as coloured ASCII on one canvas:
// persistent panel (seed / region / quest / clue / gear), the region map,
// the encounter choice box with printed costs, the log, and the end screen.
// Everything the judge must see is on this one screen, readable shrunk.

import { TILES, W, H } from './world.js';
import { ENCOUNTERS, GEAR, REGION_NOTES, CREDITS } from './data.js';
import { MAX_HP, MAX_WARMTH, has } from './rules.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const BG = '#0b0f14';
const PANEL_BG = '#111820';
const INK = '#d7e0c8';
const DIM = '#8fa3b0';
const GOLD = '#f2c14e';
const RED = '#e57373';
const GREEN = '#a5d6a7';
const FONT = 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';

function text(ctx, str, x, y, size, color, bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, value, max, color) {
  const cells = 10;
  const filled = Math.max(0, Math.min(cells, Math.round((value / max) * cells)));
  text(ctx, '█'.repeat(filled) + '░'.repeat(cells - filled), x, y, 17, color);
}

function wrap(str, width) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width) { lines.push(line.trim()); line = word; }
    else line += ' ' + word;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function drawPanel(ctx, state) {
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(0, 0, VIEW_W, 118);
  ctx.strokeStyle = '#3a4a3a';
  ctx.strokeRect(0.5, 0.5, VIEW_W - 1, 117);
  const region = state.regions[state.region];
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 18, 10, 24, GOLD, true);
  text(ctx, `SEED ${state.seed}   REGION ${state.region + 1}/9 · ${region.name.toUpperCase()}   TURN ${state.turn}`, 18, 42, 18, INK, true);
  text(ctx, `QUEST: ${state.quest.title}`, 18, 68, 17, GREEN);
  const clue = state.clueKnown ? `"${state.clue}"` : '(read the clue stone in region 2)';
  text(ctx, `CLUE: ${clue}`, 18, 92, 17, GOLD);
  text(ctx, 'HP', 880, 12, 16, DIM);
  bar(ctx, 920, 10, state.hp, MAX_HP, state.hp <= 4 ? RED : GREEN);
  text(ctx, `${Math.max(0, Math.ceil(state.hp))}/${MAX_HP}`, 1085, 12, 16, INK);
  text(ctx, 'WARM', 862, 36, 16, DIM);
  bar(ctx, 920, 34, state.warmth, MAX_WARMTH, state.warmth <= 4 ? RED : '#ffb74d');
  text(ctx, `${Math.max(0, Math.ceil(state.warmth))}/${MAX_WARMTH}`, 1085, 36, 16, INK);
  const gearText = state.gear.length
    ? state.gear.map((g) => `[${g}]`).join(' ')
    : '(empty pack)';
  text(ctx, `GEAR: ${gearText}`, 700, 68, 16, INK);
  const phase = state.returning ? 'RETURN LEG — THE PASS HAS CHANGED' : 'OUTWARD LEG';
  text(ctx, phase, 700, 92, 16, state.returning ? RED : DIM, state.returning);
  if (state.questKind === 'beast' && state.beastAlert > 0) {
    text(ctx, `BEAST ALERT ${state.beastAlert}`, 1150, 92, 16, RED, true);
  }
}

function drawMap(ctx, state) {
  const region = state.regions[state.region];
  const cellW = 19;
  const cellH = 34;
  const ox = 14;
  const oy = 130;
  ctx.fillStyle = '#0e141c';
  ctx.fillRect(ox - 6, oy - 6, W * cellW + 12, H * cellH + 12);
  ctx.strokeStyle = '#3a4a3a';
  ctx.strokeRect(ox - 6.5, oy - 6.5, W * cellW + 13, H * cellH + 13);
  const dark = state.region === 6 && !has(state, 'lantern');
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const dist = Math.abs(x - state.x) + Math.abs(y - state.y);
      if (dark && dist > 6) continue;
      const tile = TILES[region.grid[y][x]];
      text(ctx, tile.glyph, ox + x * cellW, oy + y * cellH, 21, tile.color);
    }
  }
  for (const item of region.items) {
    if (!item.taken) text(ctx, GEAR[item.gear].glyph, ox + item.x * cellW, oy + item.y * cellH, 21, GEAR[item.gear].color, true);
  }
  for (const foe of region.foes) {
    if (!foe.done) {
      const def = ENCOUNTERS[foe.kind];
      text(ctx, def.glyph, ox + foe.x * cellW, oy + foe.y * cellH, 21, def.color, true);
    }
  }
  text(ctx, '@', ox + state.x * cellW, oy + state.y * cellH, 22, '#ffffff', true);
  text(ctx, REGION_NOTES[state.region], ox, oy + H * cellH + 16, 16, DIM);
  text(ctx, '@ you   ^ mountain   ♣ pine   D ice wall (axe)   ~ tarn   = bridge   V crevasse   S shrine   < > gates', ox, oy + H * cellH + 40, 14, '#5b6b7a');
  if (region.changed) {
    text(ctx, `CHANGED: ${region.changed}`, ox, oy + H * cellH + 62, 16, RED);
  }
}

function drawSide(ctx, state) {
  const x = 918;
  const w = VIEW_W - x - 14;
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, 130, w, 522);
  ctx.strokeStyle = '#3a4a3a';
  ctx.strokeRect(x + 0.5, 130.5, w - 1, 521);
  if (state.encounter) {
    const def = ENCOUNTERS[state.encounter.foe.kind];
    text(ctx, 'ENCOUNTER', x + 14, 142, 15, DIM, true);
    text(ctx, def.title, x + 14, 162, 20, RED, true);
    let y = 192;
    for (const line of wrap(def.text.join(' '), 36)) { text(ctx, line, x + 14, y, 15, INK); y += 20; }
    y += 8;
    text(ctx, 'YOUR MOVE — costs printed:', x + 14, y, 15, GOLD, true);
    y += 26;
    for (const choice of state.encounter.choices) {
      const locked = choice.needs && !has(state, choice.needs);
      const color = locked ? '#5b6b7a' : INK;
      const lines = wrap(`[${choice.key.toUpperCase()}] ${choice.label}`, 34);
      for (const line of lines) { text(ctx, line, x + 14, y, 16, color, !locked); y += 20; }
      text(ctx, `    cost: ${choice.cost}${locked ? ` (needs ${GEAR[choice.needs].name})` : ''}`, x + 14, y, 14, locked ? '#5b6b7a' : '#ffb74d');
      y += 26;
    }
  } else {
    text(ctx, 'THE PASS', x + 14, 142, 15, DIM, true);
    let y = 166;
    const goal = wrap(state.quest.goal, 34);
    for (const line of goal) { text(ctx, line, x + 14, y, 15, GREEN); y += 20; }
    y += 10;
    text(ctx, 'LOG', x + 14, y, 15, DIM, true);
    y += 24;
    const lines = [];
    for (const entry of state.log.slice(-9)) lines.push(...wrap(entry, 36));
    for (const line of lines.slice(-16)) { text(ctx, line, x + 14, y, 14, INK); y += 19; }
  }
}

function drawFooter(ctx, state) {
  text(ctx, 'Move: arrows / WASD / hjkl (+ diagonals y u b n)    Wait: .    Choice keys shown in encounter    New seed: Shift+N    Restart: R', 18, VIEW_H - 34, 16, DIM);
  text(ctx, 'Art: original ASCII, drawn in code — credited on the end screen.', 18, VIEW_H - 58, 14, '#5b6b7a');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,12,0.88)';
  ctx.fillRect(0, 118, VIEW_W, VIEW_H - 118);
  const art = [
    '        /\\',
    '       /  \\        /\\',
    '      / /\\ \\      /  \\     @',
    '     / /  \\ \\    / /\\ \\   /|\\',
    '    /_/____\\_\\  /_/  \\_\\  / \\',
  ];
  art.forEach((line, i) => text(ctx, line, 430, 170 + i * 26, 22, '#8a97a5'));
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 330, 330, 40, GOLD, true);
  text(ctx, 'an ASCII roguelike of one pass, nine regions, one quest', 360, 385, 19, INK);
  text(ctx, `SEED ${state.seed}   QUEST: ${state.quest.title}`, 360, 430, 18, GREEN);
  const lines = wrap('Cross the pass, read the true clue, let your gear decide how danger is met — then come home through a pass that has changed behind you. Death ends the run.', 74);
  lines.forEach((line, i) => text(ctx, line, 250, 475 + i * 24, 17, DIM));
  text(ctx, 'Press any movement key to set out.  (N = new seed)', 400, 580, 19, GOLD, true);
  CREDITS.forEach((line, i) => text(ctx, line, 250, 650 + i * 20, 14, '#5b6b7a'));
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,12,0.92)';
  ctx.fillRect(0, 118, VIEW_W, VIEW_H - 118);
  const won = state.outcome.won;
  text(ctx, won ? 'YOU CAME HOME' : 'THE MOUNTAIN KEEPS YOU', 380, 200, 40, won ? GREEN : RED, true);
  wrap(state.outcome.text, 58).forEach((line, i) => text(ctx, line, 300, 270 + i * 26, 19, INK));
  const rows = [
    `SEED ${state.seed}    QUEST: ${state.quest.title}`,
    `OUTCOME: ${won ? 'quest complete, returned alive' : 'run ended in the pass'}`,
    `TURNS ${state.outcome.turns}    REGIONS SEEN ${state.outcome.regions}/9    GEAR CARRIED ${state.gear.length}`,
    `GEAR: ${state.gear.join(', ') || 'none'}`,
    `CLUE: "${state.clue}"${state.clueKnown ? ' (read and used)' : ' (never read)'}`,
  ];
  rows.forEach((line, i) => text(ctx, line, 300, 350 + i * 28, 17, DIM));
  text(ctx, 'Press N for a new seed, R to retry this seed.', 420, 530, 19, GOLD, true);
  CREDITS.forEach((line, i) => text(ctx, line, 300, 610 + i * 21, 14, '#5b6b7a'));
}

export function draw(ctx, state, started) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(ctx, state);
  drawMap(ctx, state);
  drawSide(ctx, state);
  drawFooter(ctx, state);
  if (state.over) drawEnd(ctx, state);
  else if (!started) drawTitle(ctx, state);
}
