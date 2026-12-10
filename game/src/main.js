// main.js — boot: seed from the URL, canvas, keyboard turns, redraw.
// The game is turn-based: nothing moves until the player does.

import { newGame, move, choose, waitTurn } from './rules.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { keyAction } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || '481519';
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let state = newGame(seed);
let started = shot ? applyShot(state, shot) : false;

function announce() {
  const region = state.regions[state.region];
  status.textContent = state.over
    ? `Run over. ${state.outcome.text}`
    : `Region ${state.region + 1} of 9, ${region.name}. HP ${Math.ceil(state.hp)}, warmth ${Math.ceil(state.warmth)}. ${state.log[state.log.length - 1] || ''}`;
}

function render() {
  draw(ctx, state, started);
  announce();
}

function restart(newSeed) {
  state = newGame(newSeed);
  started = false;
  render();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (state.over || !started) {
    if (key === 'n') { restart(String(Math.floor(Math.random() * 900000) + 100000)); return; }
    if (key === 'r') { restart(state.seed); return; }
    if (state.over) return;
  }
  const action = keyAction(event, Boolean(state.encounter));
  if (!action) return;
  event.preventDefault();
  if (action.type === 'new-seed') restart(String(Math.floor(Math.random() * 900000) + 100000));
  else if (action.type === 'restart') restart(state.seed);
  else if (action.type === 'move') { started = true; move(state, action.dx, action.dy); }
  else if (action.type === 'wait') { started = true; waitTurn(state); }
  else if (action.type === 'choice') choose(state, action.key);
  render();
});

canvas.addEventListener('click', () => canvas.focus());
render();
