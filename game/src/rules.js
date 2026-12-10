// rules.js — the game itself: turns, movement, gear-gated encounters, the
// quest, the changed return leg, death and victory. No DOM in here, so the
// same rules drive the browser game, the screenshot scenes and the tests.

import { streamRng, pick } from './rng.js';
import { buildPass, tileAt, isSolid, W, H } from './world.js';
import { QUESTS, BEAST_WEAKNESSES, CLUES, RETURN_CHANGES, GEAR } from './data.js';

export const MAX_HP = 12;
export const MAX_WARMTH = 16;

export function newGame(seed) {
  const rng = streamRng(seed, 'quest');
  const questKind = pick(rng, ['beast', 'relic', 'curse']);
  const weakness = pick(rng, Object.keys(BEAST_WEAKNESSES));
  const regions = buildPass(seed, questKind);
  const state = {
    seed: String(seed),
    questKind,
    quest: QUESTS[questKind],
    weakness,
    clue: questKind === 'beast' ? BEAST_WEAKNESSES[weakness] : CLUES[questKind],
    clueKnown: false,
    regions,
    region: 0,
    x: 2, y: Math.floor(H / 2),
    hp: MAX_HP,
    warmth: MAX_WARMTH,
    gear: [],
    turn: 0,
    beastAlert: 0,
    curseRung: 0,
    relicHeld: false,
    objectiveDone: false,
    returning: false,
    over: false,
    outcome: null,
    encounter: null, // {foe, choices} while a choice is open
    log: [],
    regionsSeen: new Set([0]),
  };
  regions[0].seen = true;
  say(state, 'The pass is open. Nine regions to the Summit Shrine.');
  say(state, `Quest: ${state.quest.title}. Find the clue stone in region 2.`);
  return state;
}

export function say(state, line) {
  state.log.push(line);
  if (state.log.length > 60) state.log.shift();
}

export function has(state, gear) {
  return state.gear.includes(gear);
}

function hurt(state, hp, warmth, why) {
  if (hp) state.hp -= hp;
  if (warmth) state.warmth -= warmth;
  if (why) say(state, why);
  checkDeath(state);
}

function checkDeath(state) {
  if (state.over) return;
  if (state.hp <= 0) endRun(state, false, 'The mountain keeps you. Your pack is found in spring.');
  else if (state.warmth <= 0) endRun(state, false, 'The cold takes you quietly, mid-step, facing home.');
}

export function endRun(state, won, text) {
  state.over = true;
  state.outcome = { won, text, turns: state.turn, regions: state.regionsSeen.size };
  state.encounter = null;
}

/** Warmth drain per turn: altitude and the risen storm bite; gear answers. */
function warmthDrain(state) {
  let drain = state.region >= 6 ? 0.024 : state.region >= 3 ? 0.016 : 0.008;
  if (state.returning) drain *= 1.5;
  if (has(state, 'cloak')) drain *= 0.5;
  if (has(state, 'lantern') && state.region === 6) drain *= 0.5;
  state.warmth -= drain;
  if (state.warmth < 3 && state.turn % 6 === 0) say(state, 'Your hands are going numb. Find shelter or hurry.');
  checkDeath(state);
}

/** Move one tile (dx, dy). Returns true if the turn was spent. */
export function move(state, dx, dy) {
  if (state.over || state.encounter) return false;
  const region = state.regions[state.region];
  const nx = state.x + dx;
  const ny = state.y + dy;
  const tile = tileAt(region, nx, ny);

  if (tile === 'icewall') {
    if (has(state, 'axe')) {
      region.grid[ny][nx] = 'path';
      say(state, 'The ice axe bites. The wall calves away in blue slabs.');
      return spendTurn(state);
    }
    say(state, 'An ice wall seals the stair. You need an ice axe (region 3).');
    return false;
  }
  if (isSolid(region, nx, ny)) return false;

  state.x = nx; state.y = ny;
  spendTurn(state);
  if (state.over) return true;

  // Terrain consequences.
  if (tile === 'crevasse') {
    if (has(state, 'rope')) say(state, 'The rope takes your weight over the crevasse.');
    else hurt(state, 3, 1, 'You slip into the crevasse and claw out, bleeding. A rope would help.');
  }
  if (tile === 'tarn' && !has(state, 'crampons')) {
    state.warmth -= 0.4;
    if (state.turn % 4 === 0) say(state, 'Bare boots skate on the tarn. Crampons would bite.');
  }
  if (tile === 'bridge' && state.returning) {
    if (has(state, 'rope')) say(state, 'One strand left — your rope makes it a crossing, not a gamble.');
    else hurt(state, 2, 0, 'The last strand parts halfway. You swing, climb, and live — barely.');
  }

  // Pickups.
  for (const item of region.items) {
    if (!item.taken && item.x === nx && item.y === ny) {
      item.taken = true;
      state.gear.push(item.gear);
      say(state, `Taken: ${GEAR[item.gear].name}. ${GEAR[item.gear].blurb}`);
      if (item.gear === 'cloak') state.warmth = Math.min(MAX_WARMTH, state.warmth + 2);
    }
  }

  // Story tiles.
  if (tile === 'clue' && !state.clueKnown) {
    state.clueKnown = true;
    say(state, `The clue stone reads: "${state.clue}" It is true.`);
  }
  if (tile === 'shrine' && state.turn - (state.lastShrineTurn ?? -99) > 12) {
    state.lastShrineTurn = state.turn;
    state.warmth = Math.min(MAX_WARMTH, state.warmth + 3);
    state.hp = Math.min(MAX_HP, state.hp + 1);
    say(state, 'Shrine shelter: warmth and breath return.');
  }
  if (tile === 'curse') ringCurseStone(state, nx, ny);
  if (tile === 'relic' && state.questKind === 'relic' && !state.relicHeld) {
    state.relicHeld = true;
    region.grid[ny][nx] = 'shrine';
    say(state, 'The sun relic is warm in your pack. Now: home, before the pass changes.');
    completeObjective(state);
  }
  if (tile === 'home' && state.returning && state.objectiveDone) {
    endRun(state, true, 'You come down out of the pass alive, and the village bells answer yours.');
    return true;
  }

  // Gates between regions.
  if (tile === 'gateE' && state.region < 8) enterRegion(state, state.region + 1, 'west');
  else if (tile === 'gateW' && state.region > 0) enterRegion(state, state.region - 1, 'east');

  // Encounters trigger on contact or adjacency.
  const foe = region.foes.find((f) => !f.done
    && Math.abs(f.x - state.x) + Math.abs(f.y - state.y) <= 1);
  if (foe && !state.over) openEncounter(state, foe);
  return true;
}

function spendTurn(state) {
  state.turn += 1;
  warmthDrain(state);
  return true;
}

export function enterRegion(state, index, from) {
  state.region = index;
  const region = state.regions[index];
  region.seen = true;
  state.regionsSeen.add(index);
  const entry = from === 'west' ? region.entryWest : region.entryEast;
  state.x = entry.x; state.y = entry.y;
  say(state, `Region ${index + 1}/9 — ${region.name}.`);
  if (region.changed) say(state, region.changed);
  if (index === 6 && !has(state, 'lantern')) {
    say(state, 'Lantern Dark: without a lantern you feel your way, and the cold deepens.');
    state.warmth -= 1;
  }
}

function ringCurseStone(state, x, y) {
  if (state.questKind !== 'curse') return;
  const region = state.regions[state.region];
  if (!has(state, 'bell')) {
    say(state, 'A curse-stone. It wants a bell\'s voice (region 2).');
    return;
  }
  region.grid[y][x] = 'shrine';
  state.curseRung += 1;
  say(state, `You ring the brass bell. The stone forgets a name. (${state.curseRung}/3)`);
  if (state.curseRung >= 3) completeObjective(state);
}

/** Objective met: the pass changes behind you. */
export function completeObjective(state) {
  if (state.objectiveDone) return;
  state.objectiveDone = true;
  state.returning = true;
  say(state, 'THE PASS HAS CHANGED. Get home through what it has become.');
  const changeByRegion = {
    0: RETURN_CHANGES[5], 1: RETURN_CHANGES[0], 2: RETURN_CHANGES[3],
    3: RETURN_CHANGES[3], 4: RETURN_CHANGES[1], 5: RETURN_CHANGES[2],
    6: RETURN_CHANGES[4], 7: RETURN_CHANGES[4], 8: RETURN_CHANGES[5],
  };
  state.regions.forEach((region, i) => { region.changed = changeByRegion[i]; });
  // Avalanche rubble in region 2, cracked tarn in region 6, tracks in 4.
  const r2 = state.regions[1];
  for (let y = 3; y < H - 3; y += 1) if (r2.grid[y][34] === 'path' || r2.grid[y][34] === 'snow') r2.grid[y][34] = 'rubble';
  r2.grid[Math.floor(H / 2)][34] = 'path'; // one crawl-gap remains
  const r6 = state.regions[5];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (r6.grid[y][x] === 'tarn' && (x + y) % 3 === 0) r6.grid[y][x] = 'crevasse';
  const r4 = state.regions[3];
  for (let x = 4; x < W - 4; x += 2) if (r4.grid[Math.floor(H / 2) + 2][x] === 'snow') r4.grid[Math.floor(H / 2) + 2][x] = 'tracks';
  // The pack hunts the way back.
  if (!state.regions[2].foes.some((f) => f.kind === 'wolves')) {
    state.regions[2].foes.push({ x: 20, y: Math.floor(H / 2) - 2, kind: 'wolves', done: false });
  }
}

// ---- Encounters: the tactical heart -------------------------------------
// Every choice prints its cost up front. Gear adds choices; missing gear
// leaves only the expensive ones. No choice is free.

export function encounterChoices(state, kind) {
  const bellCost = state.questKind === 'beast'
    ? 'beast wakes: alert +1' : 'rings through the pass';
  const C = (key, label, cost, needs, run) => ({ key, label, cost, needs, run });
  switch (kind) {
    case 'wolves': return [
      C('a', 'Axe: kill the lead wolf', 'take 2 damage', 'axe', (s) => hurt(s, 2, 0, 'One wolf down, your arm torn. The pack breaks.')),
      C('b', 'Bell: scare the whole pack', bellCost, 'bell', (s) => ringBell(s, 'The bell\'s voice empties the snow.')),
      C('s', 'Salt: throw a scent-burning handful', 'lose the salt pouch', 'salt', (s) => { loseGear(s, 'salt'); say(s, 'Salt in their noses — the pack sneezes itself away.'); }),
      C('r', 'Retreat across the thin ice', 'warmth -2, back 3 tiles', null, (s) => retreat(s, 2)),
      C('w', 'Wait, still as a stone', 'warmth -1, they may leave', null, (s) => { s.warmth -= 1; say(s, 'You out-wait them. Wolves respect patience.'); }),
    ];
    case 'rockfall': return [
      C('a', 'Axe: brace under the overhang', 'axe edge chips, no damage', 'axe', (s) => say(s, 'Stone rings on steel. You walk out whole.')),
      C('r', 'Rope: clip in and swing clear', 'warmth -1', 'rope', (s) => { s.warmth -= 1; say(s, 'The rope swings you out of the fall line.'); }),
      C('d', 'Dive for the gully wall', 'take 1 damage', null, (s) => hurt(s, 1, 0, 'A stone finds your shoulder. Better than your skull.')),
      C('s', 'Sprint the open scree', 'take 3 damage', null, (s) => hurt(s, 3, 0, 'You outrun most of it. Most.')),
    ];
    case 'thinice': return [
      C('k', 'Crampons: bite and walk', 'no cost — gear earns its keep', 'crampons', (s) => say(s, 'Crampons sing on the ice and hold.')),
      C('r', 'Rope: belay across', 'warmth -1', 'rope', (s) => { s.warmth -= 1; say(s, 'Belayed, you cross without a crack.'); }),
      C('c', 'Crawl, spreading your weight', 'warmth -3, soaked', null, (s) => { s.warmth -= 3; say(s, 'You crawl. The ice holds; the cold does not let go.'); }),
      C('l', 'Long way round the shore', 'warmth -2, +6 turns', null, (s) => { s.warmth -= 2; s.turn += 6; say(s, 'The shore path is long and honest.'); }),
    ];
    case 'storm': return [
      C('c', 'Cloak: turn your back and lean in', 'warmth -1 (cloak halves it)', 'cloak', (s) => { s.warmth -= 1; say(s, 'Wool turns the gust. You keep your feet.'); }),
      C('l', 'Lantern: find the lee rocks', 'warmth -1, safe rest +1 HP', 'lantern', (s) => { s.warmth -= 1; s.hp = Math.min(MAX_HP, s.hp + 1); say(s, 'Lantern light finds the lee. You breathe.'); }),
      C('b', 'Brace standing tall', 'warmth -4', null, (s) => { s.warmth -= 4; say(s, 'The gust takes your heat like a tax.'); }),
      C('d', 'Drop flat and crawl', 'take 1 damage, warmth -2', null, (s) => hurt(s, 1, 2, 'You crawl through the worst of it.')),
    ];
    case 'goats': return [
      C('s', 'Salt: lure the herd aside', 'lose the salt pouch', 'salt', (s) => { loseGear(s, 'salt'); say(s, 'Goats follow salt like a parade. The ledge is yours.'); }),
      C('b', 'Bell: startle them off', `${bellCost}, stampede risk`, 'bell', (s) => { ringBell(s, 'The herd stampedes past — horns everywhere.'); hurt(s, 1, 0, 'A horn clips you on the way by.'); }),
      C('a', 'Axe: wave it and shout', 'take 2 damage', 'axe', (s) => hurt(s, 2, 0, 'The old billy accepts your challenge. Once.')),
      C('w', 'Wait for the herd to move on', 'warmth -2, +8 turns', null, (s) => { s.warmth -= 2; s.turn += 8; say(s, 'Goats keep their own schedule. Eventually, so do you.'); }),
    ];
    case 'wraith': return [
      C('s', 'Salt: burn the shape apart', 'lose the salt pouch', 'salt', (s) => { loseGear(s, 'salt'); say(s, 'Salt hisses through old snow. The face is gone.'); }),
      C('b', 'Bell: toll it apart', bellCost, 'bell', (s) => ringBell(s, 'Each toll takes a piece of it. Then none is left.')),
      C('m', 'Mirror: show it its own face', 'warmth -2', 'mirror', (s) => { s.warmth -= 2; say(s, 'It sees itself, and cannot stay.'); }),
      C('r', 'Run past its touch', 'take 3 damage', null, (s) => hurt(s, 3, 0, 'Cold fingers rake your back as you pass.')),
    ];
    case 'guardian': return [
      C('m', 'Mirror: dazzle the stone eyes', 'no damage — gear earns its keep', 'mirror', (s) => say(s, 'Sunlight in stone eyes. It counts the wrong heartbeats.')),
      C('b', 'Bell: buy one still moment', `${bellCost}, take 1 damage`, 'bell', (s) => { ringBell(s, 'The toll freezes it — almost long enough.'); hurt(s, 1, 0, 'A stone finger grazes you.'); }),
      C('t', 'Throw a stone aside', 'take 2 damage', null, (s) => hurt(s, 2, 0, 'It turns toward the clatter. Not quite fast enough.')),
    ];
    case 'beast': return beastChoices(state);
    default: return [];
  }
}

function beastChoices(state) {
  const weak = state.weakness;
  const label = {
    bell: 'Bell: ring what it fears',
    salt: 'Salt: throw what it fears',
    mirror: 'Mirror: show what it fears',
  };
  const choices = [{
    key: weak[0], label: label[weak],
    cost: state.clueKnown ? 'the true clue — drive it out' : 'a guess at its fear',
    needs: weak,
    run: (s) => {
      say(s, 'The clue was true. The beast breaks and flees the pass.');
      completeObjective(s);
    },
  }];
  choices.push(
    { key: 'a', label: 'Axe: fight it head-on', cost: 'take 6 damage, it stays', needs: 'axe',
      run: (s) => hurt(s, 6, 0, 'Blades do not move it. You barely crawl clear.') },
    { key: 'r', label: 'Retreat and rethink', cost: 'warmth -2, back 3 tiles', needs: null,
      run: (s) => retreat(s, 2) },
  );
  // If the weakness gear is missing, the winning choice shows as locked:
  // the player learns exactly what to go back for.
  return choices;
}

function ringBell(state, line) {
  say(state, line);
  if (state.questKind === 'beast' && !state.objectiveDone) {
    state.beastAlert += 1;
    say(state, `Somewhere above, the beast wakes. (alert ${state.beastAlert})`);
    if (state.beastAlert >= 3) hurt(state, 2, 0, 'It comes down angry in the night and mauls your camp.');
  }
}

function loseGear(state, gear) {
  state.gear = state.gear.filter((g) => g !== gear);
  say(state, `The ${GEAR[gear].name} is spent.`);
}

function retreat(state, warmthCost) {
  state.warmth -= warmthCost;
  state.x = Math.max(2, state.x - 3);
  say(state, 'You give ground and live to choose again.');
  checkDeath(state);
}

export function openEncounter(state, foe) {
  state.encounter = { foe, choices: encounterChoices(state, foe.kind) };
  say(state, `Encounter: ${foe.kind}. Choose — every cost is printed.`);
}

/** Resolve a choice by key. Locked (gear-missing) choices refuse. */
export function choose(state, key) {
  if (!state.encounter) return false;
  const choice = state.encounter.choices.find((c) => c.key === key.toLowerCase());
  if (!choice) return false;
  if (choice.needs && !has(state, choice.needs)) {
    say(state, `You do not carry the ${GEAR[choice.needs].name}. That choice is closed.`);
    return false;
  }
  const foe = state.encounter.foe;
  state.encounter = null;
  state.turn += 1;
  choice.run(state);
  // Retreat leaves the foe waiting; everything else resolves it.
  if (!choice.label.startsWith('Retreat')) foe.done = true;
  checkDeath(state);
  return true;
}

export function waitTurn(state) {
  if (state.over || state.encounter) return false;
  spendTurn(state);
  return true;
}
