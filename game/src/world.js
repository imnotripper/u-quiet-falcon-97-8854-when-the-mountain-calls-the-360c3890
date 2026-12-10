// world.js — generates the seeded pass: nine connected regions, each a grid
// of ASCII tiles with its own terrain character, gear, gates and dangers.
// Deterministic per seed; the return leg mutates these grids (rules.js).

import { streamRng, randInt, chance } from './rng.js';
import { REGION_NAMES, GEAR_PLACEMENT } from './data.js';

export const W = 46;
export const H = 15;

// Tile kinds. `glyph` is what renders; `solid` blocks movement.
export const TILES = {
  wall:    { glyph: '^', color: '#8a97a5', solid: true },
  snow:    { glyph: '.', color: '#5b6b7a', solid: false },
  path:    { glyph: ':', color: '#93a5b5', solid: false },
  tree:    { glyph: '♣', color: '#4e7a51', solid: true },
  rock:    { glyph: 'o', color: '#9a938a', solid: true },
  tarn:    { glyph: '~', color: '#7fb6c9', solid: false },
  bridge:  { glyph: '=', color: '#b08968', solid: false },
  crevasse:{ glyph: 'V', color: '#274b63', solid: false },
  icewall: { glyph: 'D', color: '#bfe3f2', solid: true },
  shrine:  { glyph: 'S', color: '#f2c14e', solid: false },
  clue:    { glyph: '?', color: '#f2c14e', solid: false },
  curse:   { glyph: '!', color: '#b39ddb', solid: false },
  relic:   { glyph: '*', color: '#ffd97a', solid: false },
  home:    { glyph: 'H', color: '#a5d6a7', solid: false },
  gateW:   { glyph: '<', color: '#d7e0c8', solid: false },
  gateE:   { glyph: '>', color: '#d7e0c8', solid: false },
  rubble:  { glyph: '#', color: '#7a7268', solid: true },
  tracks:  { glyph: ';', color: '#c9b8a3', solid: false },
};

function blankRegion(index) {
  const grid = [];
  for (let y = 0; y < H; y += 1) {
    const row = [];
    for (let x = 0; x < W; x += 1) row.push('snow');
    grid.push(row);
  }
  return {
    index,
    name: REGION_NAMES[index],
    grid,
    items: [],      // {x, y, gear}
    foes: [],       // {x, y, kind, done}
    seen: false,
    changed: null,  // return-leg change text once transformed
  };
}

function set(region, x, y, tile) {
  if (x >= 0 && x < W && y >= 0 && y < H) region.grid[y][x] = tile;
}

function scatter(rng, region, tile, count, avoid) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 40) {
    guard += 1;
    const x = randInt(rng, 1, W - 2);
    const y = randInt(rng, 1, H - 2);
    if (region.grid[y][x] !== 'snow' || avoid(x, y)) continue;
    region.grid[y][x] = tile;
    placed += 1;
  }
}

/**
 * Build one region. The pass runs west→east; a carved path guarantees the
 * crossing, terrain and features vary by seed and by region character.
 */
export function buildRegion(seed, index, questKind) {
  const rng = streamRng(seed, `region-${index}`);
  const region = blankRegion(index);
  const midY = Math.floor(H / 2);

  // Mountain walls top and bottom, ragged.
  for (let x = 0; x < W; x += 1) {
    const top = randInt(rng, 0, 2);
    const bot = randInt(rng, 0, 2);
    for (let y = 0; y <= top; y += 1) set(region, x, y, 'wall');
    for (let y = H - 1 - bot; y < H; y += 1) set(region, x, y, 'wall');
  }
  for (let y = 0; y < H; y += 1) { set(region, 0, y, 'wall'); set(region, W - 1, y, 'wall'); }

  // Carve the pass path: a wandering corridor west to east.
  let py = midY;
  const pathCells = new Set();
  for (let x = 1; x < W - 1; x += 1) {
    if (chance(rng, 0.35)) py = Math.max(3, Math.min(H - 4, py + randInt(rng, -1, 1)));
    set(region, x, py, 'path');
    pathCells.add(`${x},${py}`);
    if (chance(rng, 0.5)) { set(region, x, py + 1, 'path'); pathCells.add(`${x},${py + 1}`); }
  }
  const onPath = (x, y) => pathCells.has(`${x},${y}`);

  // Region character.
  if (index <= 2) scatter(rng, region, 'tree', 34 - index * 8, onPath);
  if (index === 3) { scatter(rng, region, 'rock', 26, onPath); scatter(rng, region, 'tree', 16, onPath); }
  if (index === 4) scatter(rng, region, 'rock', 14, onPath);
  if (index === 5) {
    // The frozen tarn fills the middle; the path skirts its north shore.
    for (let y = 5; y < H - 3; y += 1) {
      for (let x = 8; x < W - 8; x += 1) {
        if (!onPath(x, y) && region.grid[y][x] === 'snow') set(region, x, y, 'tarn');
      }
    }
    scatter(rng, region, 'tree', 8, onPath);
  }
  if (index === 6) { scatter(rng, region, 'rock', 22, onPath); scatter(rng, region, 'tree', 4, onPath); }
  if (index === 7) scatter(rng, region, 'rock', 20, onPath);
  if (index === 8) { scatter(rng, region, 'rock', 10, onPath); scatter(rng, region, 'tree', 5, onPath); }

  // Gates, with the path cleared up to each one.
  for (let x = 1; x <= 3; x += 1) if (region.grid[midY][x] === 'wall') set(region, x, midY, 'path');
  set(region, 1, midY, index === 0 ? 'home' : 'gateW');
  set(region, W - 3, midY, 'path');
  set(region, W - 2, midY, index === 8 ? 'shrine' : 'gateE');

  // Gear for this region, just off the path where a traveller would cache it.
  for (const gear of GEAR_PLACEMENT[index]) {
    let x = randInt(rng, 6, W - 8);
    let y = Math.max(2, Math.min(H - 3, midY + randInt(rng, -3, 3)));
    if (region.grid[y][x] === 'wall') { x = 10; y = midY - 2; }
    if (region.grid[y][x] === 'wall' || region.grid[y][x] === 'tree') set(region, x, y, 'snow');
    region.items.push({ x, y, gear, taken: false });
  }

  // Fixed story features.
  if (index === 1) { // bell shrine + clue stone
    set(region, 22, midY - 3, 'shrine');
    set(region, 24, midY + 2, 'clue');
  }
  if (index === 3) { // ice wall across the stair: axe country
    for (let y = 2; y < H - 2; y += 1) if (region.grid[y][30] !== 'wall') set(region, 30, y, 'icewall');
    set(region, 30, midY, 'icewall');
  }
  if (index === 4) { // gorge + rope bridge
    for (let y = 2; y < H - 2; y += 1) if (region.grid[y][23] !== 'wall') set(region, 23, y, 'crevasse');
    set(region, 23, midY, 'bridge');
    set(region, 22, midY, 'path'); set(region, 24, midY, 'path');
  }
  if (index === 8) {
    set(region, W - 6, midY - 3, 'shrine');
    set(region, W - 6, midY + 3, 'shrine');
    if (questKind === 'relic') set(region, W - 4, midY, 'relic');
  }
  if (questKind === 'curse' && (index === 2 || index === 5 || index === 8)) {
    set(region, index === 8 ? W - 8 : 26, midY - 2, 'curse');
  }

  // Ordinary encounters wait near the path, never on the gates.
  const foePlan = {
    2: ['goats'], 3: ['wolves'], 4: ['rockfall'], 5: ['thinice'],
    6: ['storm'], 7: ['wolves', 'storm'],
  }[index] || [];
  foePlan.forEach((kind, i) => {
    const x = 14 + i * 16 + randInt(rng, 0, 5);
    const y = Math.max(2, Math.min(H - 3, midY + (i % 2 === 0 ? -2 : 2)));
    if (region.grid[y][x] === 'wall' || region.grid[y][x] === 'tree') set(region, x, y, 'snow');
    region.foes.push({ x, y, kind, done: false });
  });
  if (questKind === 'curse' && index === 6) {
    region.foes.push({ x: 30, y: midY + 2, kind: 'wraith', done: false });
  }
  if (questKind === 'relic' && index === 8) {
    region.foes.push({ x: W - 7, y: midY, kind: 'guardian', done: false });
  }
  if (questKind === 'beast' && index === 8) {
    region.foes.push({ x: W - 7, y: midY, kind: 'beast', done: false });
  }

  region.entryWest = { x: 2, y: midY };
  region.entryEast = { x: W - 3, y: midY };
  return region;
}

export function buildPass(seed, questKind) {
  const regions = [];
  for (let i = 0; i < 9; i += 1) regions.push(buildRegion(seed, i, questKind));
  return regions;
}

export function tileAt(region, x, y) {
  if (x < 0 || x >= W || y < 0 || y >= H) return 'wall';
  return region.grid[y][x];
}

export function isSolid(region, x, y) {
  return TILES[tileAt(region, x, y)].solid;
}
