// input.js — keyboard turns. Movement, waiting, encounter choices, restart.

const MOVES = {
  arrowup: [0, -1], w: [0, -1], k: [0, -1],
  arrowdown: [0, 1], s: [0, 1], j: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0],
  arrowright: [1, 0], d: [1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};

/**
 * Translate a keydown into an action:
 * {type:'move',dx,dy} | {type:'wait'} | {type:'choice',key}
 * | {type:'new-seed'} | {type:'restart'} | null.
 * Encounter choices win over movement letters while a choice is open,
 * except N/R which always restart.
 */
export function keyAction(event, encounterOpen) {
  const key = event.key.toLowerCase();
  if (key === 'n' && event.shiftKey) return { type: 'new-seed' };
  if (encounterOpen) {
    if (key.length === 1) return { type: 'choice', key };
    return null;
  }
  if (key === 'r') return { type: 'restart' };
  if (key === '.' || key === ' ') return { type: 'wait' };
  const move = MOVES[key];
  if (move) return { type: 'move', dx: move[0], dy: move[1] };
  return null;
}
