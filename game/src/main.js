// Emberwing Courier — browser shell: input (mouse, keyboard, touch),
// a fixed-step loop over the pure logic, particles, and sound events.
// The game is playable the moment the page opens; ?shot= stages a
// deterministic scene for screenshots, ?seed= picks the route seed.

import { createGame, step, autopilotInput } from './logic.js';
import { drawGame, uiButtons, planeScreenPos } from './draw.js';
import { SoundBank } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261220;

let state = createGame(seed, 1);
let best = Number(localStorage.getItem('emberwing-best') || 0);
state.best = best;
const sound = new SoundBank();
const particles = [];
const keys = new Set();
let pointer = null; // {x, y} in -1..1 steer space
let throttle = 0.55;
let lastScreen = state.screen;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

function restart(routeIndex, screen = 'flying') {
  const keepBest = Math.max(best, state.score);
  state = createGame(seed + Math.floor(Math.random() * 0), routeIndex);
  state.best = keepBest;
  best = keepBest;
  state.screen = screen;
  throttle = 0.55;
  particles.length = 0;
  announce(screen === 'title' ? 'Choose a route' : `Flying the ${state.route.name}`);
}

function announce(msg) {
  status.textContent = msg;
}

function burst(x, y, color, n = 26, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: 0.7 + Math.random() * 0.6,
      t: 0,
      color,
      r: 2 + Math.random() * 3.4,
    });
  }
}

function handleEvents(W, H) {
  const pos = planeScreenPos(state, W, H);
  for (const event of state.events) {
    sound.play(event, state.combo);
    if (event === 'ring') burst(pos.x, pos.y - 70, '#ffcf6e', 34, 230);
    if (event === 'star') burst(pos.x, pos.y - 60, '#a8ecff', 22, 170);
    if (event === 'hit') burst(pos.x, pos.y, '#ff8a7a', 30, 210);
    if (event === 'win') burst(W / 2, H * 0.4, '#ffe9a8', 70, 320);
  }
  state.events.length = 0;
}

function currentInput() {
  let x = 0;
  let y = 0;
  if (keys.has('arrowleft') || keys.has('a')) x -= 1;
  if (keys.has('arrowright') || keys.has('d')) x += 1;
  if (keys.has('arrowup')) y += 1;
  if (keys.has('arrowdown')) y -= 1;
  if (x === 0 && y === 0 && pointer) {
    x = pointer.x;
    y = pointer.y;
  }
  if (keys.has('w')) throttle = Math.min(1, throttle + 0.012);
  if (keys.has('s')) throttle = Math.max(0, throttle - 0.012);
  return { x, y, throttle, boost: keys.has('shift') || keys.has(' ') };
}

addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  keys.add(key);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  sound.ensure();
  if (key === 'p' || key === 'escape') {
    if (state.screen === 'flying') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'flying';
  }
  if (key === 'm') announce(sound.toggleMute() ? 'Sound off' : 'Sound on');
  if (key === 'r' && state.screen !== 'title') restart(state.routeIndex);
  if (key === 't') restart(state.routeIndex, 'title');
  if (state.screen === 'title' && ['1', '2', '3'].includes(key)) restart(Number(key) - 1);
});

addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

function pointerSteer(ev) {
  const nx = (ev.clientX / innerWidth) * 2 - 1;
  const ny = 1 - (ev.clientY / innerHeight) * 2;
  pointer = {
    x: Math.max(-1, Math.min(1, nx * 1.7)),
    y: Math.max(-1, Math.min(1, (ny - 0.05) * 1.8)),
  };
}

canvas.addEventListener('pointermove', pointerSteer);
canvas.addEventListener('pointerdown', (ev) => {
  sound.ensure();
  pointerSteer(ev);
  const W = innerWidth;
  const H = innerHeight;
  for (const b of uiButtons(state, W, H)) {
    if (ev.clientX >= b.x && ev.clientX <= b.x + b.w && ev.clientY >= b.y && ev.clientY <= b.y + b.h) {
      if (b.id.startsWith('route')) restart(Number(b.id.slice(5)));
      else if (b.id === 'again') restart(state.routeIndex);
      else if (b.id === 'resume') state.screen = 'flying';
      else if (b.id === 'title') restart(state.routeIndex, 'title');
      return;
    }
  }
});
canvas.addEventListener('pointerleave', () => { pointer = null; });

// Deterministic staged scenes for screenshots: ?shot=cover|title|storm|win
function stageShot(name) {
  if (name === 'title') {
    state.screen = 'title';
    state.time = 6;
    state.distance = 4200;
    return;
  }
  const seconds = name === 'cover' ? 14 : name === 'storm' ? 34 : 95;
  for (let i = 0; i < seconds * 60 && state.screen === 'flying'; i++) {
    step(state, autopilotInput(state), 1 / 60);
  }
  state.events.length = 0;
  if (name === 'win' && state.screen !== 'landed') {
    state.rings = state.route.rings;
    state.screen = 'landed';
  }
  if (name === 'cover') {
    state.banner = 'Thread the glowing rings — deliver the post!';
    state.bannerT = 3;
  }
}
if (params.get('shot')) stageShot(params.get('shot'));

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const W = innerWidth;
  const H = innerHeight;
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.screen === 'title') state.time += dt;
  if (state.screen === 'flying' && !params.get('shot')) {
    accumulator += dt;
    const fixed = 1 / 60;
    while (accumulator >= fixed) {
      step(state, currentInput(), fixed);
      accumulator -= fixed;
    }
    handleEvents(W, H);
  }
  if (state.screen !== lastScreen) {
    lastScreen = state.screen;
    if (state.screen === 'landed' || state.screen === 'down') {
      best = Math.max(best, state.score);
      localStorage.setItem('emberwing-best', String(best));
      announce(state.screen === 'landed'
        ? `Post delivered. Final score ${state.score}.`
        : `Down in the valley. Score ${state.score}.`);
    }
  }
  sound.setEngine(state.plane.speed, state.screen === 'flying');

  // Particles live in screen space, above the world, below nothing else.
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 130 * dt;
    if (pt.t > pt.life) particles.splice(i, 1);
  }
  drawGame(ctx, state, W, H);
  ctx.save();
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
  }
  ctx.restore();
}
requestAnimationFrame(frame);
announce('Emberwing Courier. Steer with mouse or arrow keys through the glowing rings.');
