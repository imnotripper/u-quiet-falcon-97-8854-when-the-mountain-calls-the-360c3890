// sim-test.mjs — headless proof the loop completes: a bot crosses the pass,
// uses gear in encounters, finishes each quest kind, and comes home through
// the changed pass. Run: node tools/sim-test.mjs
import { newGame, move, choose, has } from '../game/src/rules.js';
import { isSolid, tileAt, W, H } from '../game/src/world.js';

function bfsPath(state, tx, ty) {
  const region = state.regions[state.region];
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(state.x, state.y), null]]);
  const queue = [[state.x, state.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(key(nx, ny))) continue;
      const tile = tileAt(region, nx, ny);
      const passable = !isSolid(region, nx, ny)
        || (tile === 'icewall' && has(state, 'axe'));
      if (!passable) continue;
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(tx, ty))) return null;
  const path = [];
  let cur = [tx, ty];
  while (cur && !(cur[0] === state.x && cur[1] === state.y)) {
    path.unshift(cur);
    cur = prev.get(key(cur[0], cur[1]));
  }
  return path;
}

function findTile(state, tile) {
  const region = state.regions[state.region];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    if (region.grid[y][x] === tile) return [x, y];
  }
  return null;
}

function pickChoice(state) {
  const choices = state.encounter.choices;
  // Prefer the quest-winning choice, then gear choices, then cheapest text.
  const win = choices.find((c) => c.cost.includes('true clue'));
  if (win && (!win.needs || has(state, win.needs))) return win.key;
  const gearChoice = choices.find((c) => c.needs && has(state, c.needs)
    && !c.label.startsWith('Bell'));
  if (gearChoice) return gearChoice.key;
  const bell = choices.find((c) => c.label.startsWith('Bell') && has(state, 'bell'));
  if (bell && state.questKind !== 'beast') return bell.key;
  const free = choices.filter((c) => !c.needs && !c.label.startsWith('Retreat'));
  return (free[free.length - 1] || choices[choices.length - 1]).key;
}

function walkTo(state, tx, ty, maxSteps = 400) {
  for (let i = 0; i < maxSteps && !state.over; i += 1) {
    if (state.encounter) { choose(state, pickChoice(state)); continue; }
    if (state.x === tx && state.y === ty) return true;
    const path = bfsPath(state, tx, ty);
    if (!path || !path.length) return state.x === tx && state.y === ty;
    const [nx, ny] = path[0];
    const before = [state.region, state.x, state.y];
    move(state, nx - state.x, ny - state.y);
    if (state.region !== before[0]) return true; // crossed a gate
    if (state.x === before[1] && state.y === before[2] && !state.encounter
      && tileAt(state.regions[state.region], nx, ny) !== 'path') return false;
  }
  return false;
}

function playRun(seed) {
  const state = newGame(seed);
  let guard = 0;
  while (!state.over && guard < 60) {
    guard += 1;
    const region = state.regions[state.region];
    // Detours: gear, clue, curse-stone, relic in this region.
    for (const item of region.items) {
      if (!item.taken) walkTo(state, item.x, item.y);
      if (state.over) break;
    }
    if (state.over) break;
    if (!state.clueKnown) {
      const clue = findTile(state, 'clue');
      if (clue) walkTo(state, clue[0], clue[1]);
    }
    const curse = findTile(state, 'curse');
    if (curse && state.questKind === 'curse') walkTo(state, curse[0], curse[1]);
    const relic = findTile(state, 'relic');
    if (relic) walkTo(state, relic[0], relic[1]);
    if (state.over) break;
    // Beast lair: walk to the foe, encounter opens, clue choice wins.
    const foe = region.foes.find((f) => !f.done && (f.kind === 'beast' || f.kind === 'guardian'));
    if (foe) walkTo(state, foe.x, foe.y);
    if (state.encounter) choose(state, pickChoice(state));
    if (state.over) break;
    // Travel: east until objective done, then west home.
    if (!state.objectiveDone) {
      if (state.region < 8) {
        const gate = findTile(state, 'gateE');
        if (!walkTo(state, gate[0], gate[1])) break;
      } else if (state.questKind === 'curse') {
        break; // curse stones all rung should have completed it
      }
    } else if (state.region > 0) {
      const gate = findTile(state, 'gateW');
      if (!walkTo(state, gate[0], gate[1])) break;
    } else {
      const home = findTile(state, 'home');
      walkTo(state, home[0], home[1]);
      break;
    }
  }
  return state;
}

const results = { beast: [0, 0], relic: [0, 0], curse: [0, 0] };
let seed481516 = null;
for (let seed = 1; seed <= 90; seed += 1) {
  const s = playRun(seed);
  results[s.questKind][1] += 1;
  if (s.over && s.outcome.won) results[s.questKind][0] += 1;
  else console.log(`seed ${seed} ${s.questKind} NOT WON over=${s.over} hp=${s.hp.toFixed(1)} warm=${s.warmth.toFixed(1)} region=${s.region + 1} obj=${s.objectiveDone} gear=${s.gear.join(',')}`);
}
const demo = playRun(481516);
seed481516 = `${demo.questKind}/${demo.weakness} won=${demo.outcome?.won}`;
console.log('wins/total by quest:', JSON.stringify(results));
console.log('seed 481516:', seed481516);
// Death path: stand in the cold with no cloak until warmth ends the run.
const dying = newGame(7);
dying.gear = [];
dying.region = 8; dying.returning = true; dying.warmth = 2;
for (let i = 0; i < 500 && !dying.over; i += 1) move(dying, i % 2 ? 1 : -1, 0);
console.log('death path over:', dying.over, 'won:', dying.outcome?.won);
