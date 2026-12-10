[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/imnotripper/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/imnotripper/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — ASCII Roguelike

**Play it:** open `game/index.html` in a desktop browser (offline, no build
step), or run `node serve.ts` and visit http://localhost:8080 — try
`?seed=481519`. Bounty: https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

A seeded mountain pass of **nine connected regions**, one `@` adventurer,
keyboard turns. Each seed sets exactly one quest — *drive out the beast*,
*recover the sun relic*, or *break the curse* — with a **true clue** on a
stone in region 2. The panel always shows seed, region x/9, quest, clue and
gear, so the run reads at a glance.

**Gear is the decision engine.** Cloak, brass bell, ice axe, crampons, rope,
storm lantern, salt pouch and signal mirror each gate a kind of danger: an
ice wall wants the axe, thin ice wants crampons, the gorge wants rope,
Lantern Dark wants light. Ordinary encounters — wolf packs, rockfall, storm
gusts, goats, wraiths — are never bump-combat: each offers choices with
their **costs printed before you commit**, and the gear you carry decides
which choices exist. Ringing the bell scares wolves off but wakes the beast;
that trade is the game.

**The pass changes behind you.** Finish the objective and the return leg is
a different mountain: avalanche rubble chokes region 2, the rope bridge
hangs by one strand, the tarn cracks into crevasses, wolf tracks follow you
down, and the storm rises. Death — by wounds or by cold — ends the run, and
the end screen reports outcome, turns, regions seen, gear and clue.

## Controls

- Move: arrows / WASD / hjkl, diagonals y u b n · Wait: `.`
- Encounter choices: the letter keys printed in the encounter box
- Shift+N: new seed · R: retry this seed · `?seed=<n>` in the URL

## Source layout

- `game/src/rng.js` — seeded randomness; one seed is a whole run
- `game/src/data.js` — regions, gear, quests, clues, encounters, credits
- `game/src/world.js` — generates the nine-region pass
- `game/src/rules.js` — turns, encounters, quest, changed return, death/win
- `game/src/render.js` — the ASCII screen: panel, map, choices, end screen
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — the four screenshot scenes, built through real rules
- `game/src/main.js` — boot and the turn loop
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes dossier)
- `tools/sim-test.mjs` — headless bot proof: `node tools/sim-test.mjs`
  (crosses, quests and returns home across 90 seeds, all three quest kinds)

## Credits

Original game, design, code and every glyph drawn in code by imnotripper.
No external art packs, fonts or libraries — the mountain is text. MIT licensed.
