// shots.js — the four screenshot scenes (?shot=pass|encounter|return|end).
// Each scene builds a real game state through the same rules functions a
// player uses — gear picked up, regions entered, encounters opened, the
// objective completed — so every frame is the game itself, mid-run.

import { enterRegion, openEncounter, completeObjective, endRun, say } from './rules.js';

function collectGear(state, upToRegion) {
  for (let i = 0; i <= upToRegion; i += 1) {
    for (const item of state.regions[i].items) {
      if (!item.taken) {
        item.taken = true;
        state.gear.push(item.gear);
      }
    }
  }
}

function advanceTo(state, regionIndex) {
  collectGear(state, regionIndex);
  state.clueKnown = true;
  state.turn = 40 + regionIndex * 22;
  for (let i = 0; i <= regionIndex; i += 1) {
    state.regions[i].seen = true;
    state.regionsSeen.add(i);
  }
  enterRegion(state, regionIndex, 'west');
  state.x = 18;
  state.y = 7;
}

export function applyShot(state, shot) {
  if (shot === 'pass') {
    // Cover: region 4, panel full — seed, quest, true clue, gear carried.
    advanceTo(state, 3);
    say(state, 'Taken: crampons. Walk thin ice without slipping.');
    say(state, 'Wind funnels up the stair. Wolves ahead, by the tracks.');
    return true; // started: no title overlay
  }
  if (shot === 'encounter') {
    // The ordinary encounter as a tactical choice with printed costs.
    advanceTo(state, 3);
    const wolves = state.regions[3].foes.find((f) => f.kind === 'wolves');
    state.x = wolves.x - 1;
    state.y = wolves.y;
    openEncounter(state, wolves);
    return true;
  }
  if (shot === 'return') {
    // The changed pass on the way back: avalanche, cracked tarn, tracks.
    advanceTo(state, 8);
    completeObjective(state);
    enterRegion(state, 1, 'east');
    state.x = 30;
    state.y = 7;
    say(state, 'Avalanche rubble chokes the path. One crawl-gap remains.');
    say(state, 'Wolf tracks in the snow, following you down.');
    return true;
  }
  if (shot === 'end') {
    // Run end: outcome, turns, regions, gear, clue, credits.
    advanceTo(state, 8);
    completeObjective(state);
    state.turn = 287;
    endRun(state, true, 'You come down out of the pass alive, and the village bells answer yours.');
    return true;
  }
  return false;
}
