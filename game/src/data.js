// data.js — the pass in words: region names, gear, quests, clues, encounters.
// Pure data; world.js places it and rules.js resolves it.

export const REGION_NAMES = [
  'Trailhead Hollow',
  'The Bell Shrine',
  'Pinefall Shelf',
  'The Howling Stair',
  'Ropebridge Gorge',
  'The Frozen Tarn',
  'Lantern Dark',
  'Saltwind Col',
  'The Summit Shrine',
];

export const REGION_NOTES = [
  'Home gate. The village smoke is still visible.',
  'A shrine where travellers ring for safe weather.',
  'Pines bent double by old avalanches.',
  'Wind funnels up the stair and howls.',
  'A gorge crossed by one rope bridge.',
  'A mountain lake frozen clear as glass.',
  'A defile the sun never reaches.',
  'Salt crust on black rock, wind like knives.',
  'The top of the pass. Whatever waits, waits here.',
];

// Gear is the decision engine: every piece opens one kind of danger and
// changes what an ordinary encounter costs.
export const GEAR = {
  cloak: {
    name: 'wool cloak', glyph: 'c', color: '#c98f4e',
    blurb: 'Halves warmth loss in wind and storm.',
  },
  bell: {
    name: 'brass bell', glyph: 'b', color: '#f2c14e',
    blurb: 'Scares beasts off — but wakes whatever sleeps above.',
  },
  axe: {
    name: 'ice axe', glyph: 'a', color: '#d7e0c8',
    blurb: 'Cuts ice walls; kills what it hits, one at a time.',
  },
  rope: {
    name: 'climbing rope', glyph: 'r', color: '#b08968',
    blurb: 'Cross crevasses and broken bridges safely.',
  },
  lantern: {
    name: 'storm lantern', glyph: 'l', color: '#ffd97a',
    blurb: 'Lights Lantern Dark; warmth drains slower near it.',
  },
  crampons: {
    name: 'crampons', glyph: 'k', color: '#a8c5d6',
    blurb: 'Walk thin ice and steep snow without slipping.',
  },
  salt: {
    name: 'salt pouch', glyph: 's', color: '#f4f1e6',
    blurb: 'Melts curse-ice; burns what hunts by scent.',
  },
  mirror: {
    name: 'signal mirror', glyph: 'm', color: '#cfe8ef',
    blurb: 'Flash sunlight: blinds one foe, signals home.',
  },
};

// Where each piece lies (region index 0..8). Found before the danger it gates.
export const GEAR_PLACEMENT = [
  ['cloak'],            // 1 Trailhead Hollow
  ['bell'],             // 2 The Bell Shrine
  ['axe'],              // 3 Pinefall Shelf
  ['crampons'],         // 4 The Howling Stair
  ['rope'],             // 5 Ropebridge Gorge
  ['lantern'],          // 6 The Frozen Tarn
  ['salt'],             // 7 Lantern Dark
  ['mirror'],           // 8 Saltwind Col
  [],                   // 9 The Summit Shrine
];

export const QUESTS = {
  beast: {
    title: 'Drive out the beast of the pass',
    goal: 'Reach the Summit Shrine and drive the beast from its lair, then come home.',
  },
  relic: {
    title: 'Recover the sun relic',
    goal: 'Take the sun relic from the Summit Shrine and carry it home.',
  },
  curse: {
    title: 'Break the curse of the pass',
    goal: 'Ring the bell at the three curse-stones (regions 3, 6 and 9), then come home.',
  },
};

// The true clue names the beast's weakness; the seed picks which one is true.
export const BEAST_WEAKNESSES = {
  bell: 'It fears bells, not blades.',
  salt: 'Salt on its tongue, and it will flee the pass.',
  mirror: 'It cannot bear its own face in bright glass.',
};

export const CLUES = {
  relic: 'The guardian counts heartbeats. Move when the wind howls.',
  curse: 'Three stones, three rings. The pass forgets a name at a time.',
};

// Ordinary encounters: not bump-combat. Each offers choices whose costs are
// printed before you commit, and gear changes which choices exist.
export const ENCOUNTERS = {
  wolves: {
    title: 'SNOW WOLF PACK',
    glyph: 'W', color: '#e8e4d8',
    text: [
      'Three wolves circle on the snow, patient as weather.',
      'The axe kills one; the bell scares all three but',
      'wakes the beast above; retreat crosses thin ice.',
    ],
  },
  rockfall: {
    title: 'ROCKFALL',
    glyph: 'o', color: '#9a938a',
    text: [
      'Stones clatter down the gully, gathering speed.',
      'Dive for the overhang, brace with the axe, or',
      'sprint the open scree and trust your legs.',
    ],
  },
  thinice: {
    title: 'THIN ICE',
    glyph: '~', color: '#a8d8ea',
    text: [
      'The tarn ice sings under your boots — too thin here.',
      'Crampons bite and hold; crawling spreads your weight',
      'but soaks you; the long way round costs warmth.',
    ],
  },
  storm: {
    title: 'STORM GUST',
    glyph: '%', color: '#cfd8dc',
    text: [
      'A gust comes down the col like a thrown door.',
      'The cloak turns it; the lantern shows the lee rocks;',
      'standing tall to keep your footing chills you deep.',
    ],
  },
  goats: {
    title: 'MOUNTAIN GOATS',
    glyph: 'g', color: '#d8cfc0',
    text: [
      'A herd of goats owns the ledge and knows it.',
      'Salt lures them aside; the bell startles them into',
      'a stampede; squeezing past risks a horn.',
    ],
  },
  wraith: {
    title: 'CURSE WRAITH',
    glyph: 'X', color: '#b39ddb',
    text: [
      'A shape of old snow wears a traveller\'s face.',
      'Salt burns it; the bell tolls it apart but rings',
      'through the whole pass; running invites its touch.',
    ],
  },
  guardian: {
    title: 'RELIC GUARDIAN',
    glyph: 'G', color: '#f2c14e',
    text: [
      'A stone guardian turns its head. It counts heartbeats.',
      'The mirror dazzles it; the bell buys one still moment',
      'at a price; a thrown stone draws its gaze aside.',
    ],
  },
  beast: {
    title: 'THE BEAST OF THE PASS',
    glyph: 'B', color: '#e57373',
    text: [
      'It fills the shrine doorway, breath steaming.',
      'The clue was true — use what it fears. Anything',
      'else is a fight you will not win twice.',
    ],
  },
};

// What changes on the way back, once the quest objective is done.
export const RETURN_CHANGES = [
  'Avalanche sealed the shortcut — the home gate is the only way down.',
  'The rope bridge hangs by one strand now.',
  'The tarn has cracked: thin ice everywhere.',
  'Wolf tracks follow you. The pack is bolder coming down.',
  'The storm has risen: warmth drains faster.',
  'The pass remembers you. It does not forgive.',
];

export const CREDITS = [
  'WHEN THE MOUNTAIN CALLS — an original ASCII roguelike.',
  'Design, code and every glyph drawn in code by imnotripper.',
  'No external art packs, fonts or libraries: the mountain is text.',
  'Built for the make.fun ASCII roguelike bounty, December 2026.',
];
