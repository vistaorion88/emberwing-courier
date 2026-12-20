// Emberwing Courier — pure flight logic, shared by the browser game,
// the screenshot renderer and the deterministic entrypoint check.
//
// You pilot a little mail plane over a sunset valley. Thread the glowing
// courier rings to deliver the post, gather sky-stars, and keep clear of
// signal towers, balloons and storm cells. Every run comes from a seeded
// RNG: the same seed and the same inputs always fly the same route.
// No Math.random, no clock, no DOM in this module.

export const ROUTES = [
  { id: 'dawn', name: 'Dawn Post', rings: 12, time: 75, wind: 0.25, traffic: 0.5 },
  { id: 'ember', name: 'Ember Run', rings: 18, time: 90, wind: 0.55, traffic: 0.8 },
  { id: 'storm', name: 'Storm Mail', rings: 24, time: 105, wind: 0.9, traffic: 1.15 },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

let nextId = 1;

function spawn(state, kind, z) {
  const rng = state.rng;
  const e = {
    id: nextId++,
    kind,
    z,
    x: (rng() * 2 - 1) * 0.78,
    y: (rng() * 2 - 1) * 0.62,
    r: kind === 'ring' ? 0.44 : kind === 'star' ? 0.3 : 0.34,
    drift: (rng() * 2 - 1) * 0.05,
    spin: rng() * Math.PI * 2,
    hue: Math.floor(rng() * 4),
    done: false,
  };
  if (kind === 'tower') {
    e.y = -0.72;
    e.r = 0.4;
  }
  state.entities.push(e);
  return e;
}

export function createGame(seed = 20261220, routeIndex = 1) {
  const route = ROUTES[clamp(routeIndex, 0, ROUTES.length - 1)];
  const state = {
    seed,
    routeIndex,
    route,
    screen: 'flying', // flying | title | paused | landed | down
    time: 0,
    distance: 0,
    score: 0,
    best: 0,
    combo: 0,
    maxCombo: 0,
    rings: 0,
    ringsMissed: 0,
    stars: 0,
    hits: 0,
    hull: 100,
    fuel: 100,
    timeLeft: route.time,
    level: 1,
    windX: 0,
    shake: 0,
    invuln: 0,
    banner: 'Thread the glowing rings — deliver the post!',
    bannerT: 4,
    message: '',
    messageT: 0,
    events: [],
    log: [],
    entities: [],
    spawnZ: 0,
    sinceRing: 0,
    rng: mulberry32(seed),
    plane: {
      x: 0,
      y: 0.05,
      vx: 0,
      vy: 0,
      bank: 0,
      pitch: 0,
      heading: 42,
      speed: 118,
      altitude: 1450,
      throttle: 0.55,
      boost: 0,
      prop: 0,
    },
  };
  // Opening sky: a welcoming first ring dead ahead, then the route unfolds.
  const first = spawn(state, 'ring', 520);
  first.x = 0.08;
  first.y = 0.1;
  spawn(state, 'star', 760);
  spawn(state, 'ring', 980);
  spawn(state, 'balloon', 1250);
  spawn(state, 'ring', 1450);
  state.spawnZ = 1700;
  return state;
}

function fillSky(state) {
  while (state.spawnZ < state.distance + 2600) {
    const z = state.spawnZ - state.distance;
    const roll = state.rng();
    const traffic = state.route.traffic + (state.level - 1) * 0.12;
    // Never let the route starve: a ring at least every third spawn.
    if (state.sinceRing >= 2 || roll < 0.52) {
      spawn(state, 'ring', z);
      state.sinceRing = 0;
    }
    else if (roll < 0.68) { spawn(state, 'star', z); state.sinceRing += 1; }
    else if (roll < 0.68 + 0.14 * traffic) { spawn(state, 'balloon', z); state.sinceRing += 1; }
    else if (roll < 0.82 + 0.1 * traffic) { spawn(state, 'tower', z); state.sinceRing += 1; }
    else { spawn(state, 'storm', z); state.sinceRing += 1; }
    state.spawnZ += 300 + state.rng() * 260 - Math.min(90, state.level * 12);
  }
}

function say(state, text, event) {
  state.message = text;
  state.messageT = 1.6;
  if (event) state.events.push(event);
}

function crossEntity(state, e) {
  const p = state.plane;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  if (e.kind === 'ring') {
    if (dist <= e.r) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      const centreBonus = dist < 0.14 ? 50 : 0;
      const points = 100 * Math.min(4, state.combo) + centreBonus;
      state.score += points;
      state.rings += 1;
      state.timeLeft += 2.5;
      state.fuel = clamp(state.fuel + 4, 0, 100);
      say(state, centreBonus ? `Dead centre! +${points}` : `Ring delivered +${points}`, 'ring');
      state.log.push(`t=${state.time.toFixed(1)} ring ${state.rings} +${points} combo x${state.combo}`);
      if (state.rings % 6 === 0 && state.rings < state.route.rings) {
        state.level += 1;
        state.banner = `Leg ${state.level} — the wind picks up`;
        state.bannerT = 3;
        state.events.push('level');
      }
      if (state.rings >= state.route.rings) {
        state.screen = 'landed';
        state.score += Math.round(state.hull * 2 + state.timeLeft * 5 + state.fuel);
        state.events.push('win');
        state.log.push(`landed score=${state.score}`);
      }
    } else {
      state.ringsMissed += 1;
      state.combo = 0;
      say(state, 'Ring missed — combo lost', 'miss');
      state.log.push(`t=${state.time.toFixed(1)} ring missed`);
    }
    return;
  }
  if (e.kind === 'star') {
    if (dist <= e.r + 0.12) {
      state.stars += 1;
      state.score += 75;
      state.fuel = clamp(state.fuel + 7, 0, 100);
      say(state, 'Sky-star +75 · fuel topped up', 'star');
      state.log.push(`t=${state.time.toFixed(1)} star ${state.stars}`);
    }
    return;
  }
  // Hazards: balloon, signal tower, storm cell.
  const reach = e.kind === 'tower' ? 0.34 : e.r;
  const towerHit = e.kind === 'tower' && Math.abs(dx) < reach && p.y < -0.18;
  if ((dist <= reach || towerHit) && state.invuln <= 0) {
    state.hits += 1;
    state.combo = 0;
    state.hull -= e.kind === 'storm' ? 22 : 16;
    state.shake = 1;
    state.invuln = 1.4;
    p.vx += dx >= 0 ? 0.9 : -0.9;
    p.vy += 0.35;
    say(state, e.kind === 'storm' ? 'Storm cell! Hull shaken' : 'Clip! Hull damaged', 'hit');
    state.log.push(`t=${state.time.toFixed(1)} hit ${e.kind} hull=${Math.max(0, Math.round(state.hull))}`);
    if (state.hull <= 0) {
      state.hull = 0;
      state.screen = 'down';
      state.events.push('lose');
      state.log.push(`down score=${state.score}`);
    }
  } else if (dist <= reach + 0.22 && state.invuln <= 0) {
    state.score += 25;
    say(state, 'Near miss +25', 'near');
  }
}

// input: { x, y } steer targets in -1..1 (y up), throttle 0..1, boost bool.
export function step(state, input = {}, dt = 1 / 60) {
  if (state.screen !== 'flying') return state;
  const p = state.plane;
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.messageT = Math.max(0, state.messageT - dt);
  state.shake = Math.max(0, state.shake - dt * 2.2);
  state.invuln = Math.max(0, state.invuln - dt);

  const steerX = clamp(input.x ?? 0, -1, 1);
  const steerY = clamp(input.y ?? 0, -1, 1);
  p.throttle = clamp(input.throttle ?? p.throttle, 0, 1);
  p.boost = input.boost && state.fuel > 1 ? 1 : Math.max(0, p.boost - dt * 3);

  // Wind: a slow seeded-feeling gust curve, stronger on later legs.
  state.windX =
    Math.sin(state.time * 0.45 + state.seed * 0.001) * 0.16 * state.route.wind +
    Math.sin(state.time * 1.7) * 0.05 * state.route.wind * state.level;

  const agility = 3.4;
  p.vx = lerp(p.vx, steerX * 1.55 + state.windX, Math.min(1, agility * dt));
  p.vy = lerp(p.vy, steerY * 1.25, Math.min(1, agility * dt));
  p.x = clamp(p.x + p.vx * dt, -1.05, 1.05);
  p.y = clamp(p.y + p.vy * dt, -0.92, 0.95);
  if (p.x <= -1.05 || p.x >= 1.05) p.vx *= 0.4;
  p.bank = lerp(p.bank, clamp(p.vx * 0.62, -0.95, 0.95), Math.min(1, 7 * dt));
  p.pitch = lerp(p.pitch, clamp(p.vy * 0.42, -0.55, 0.55), Math.min(1, 7 * dt));
  p.heading = (p.heading + p.bank * 26 * dt + 360) % 360;
  const targetSpeed = 92 + p.throttle * 72 + p.boost * 38 + (state.level - 1) * 4;
  p.speed = lerp(p.speed, targetSpeed, Math.min(1, 1.6 * dt));
  p.altitude = Math.round(1450 + p.y * 780 + Math.sin(state.time * 2.1) * 9);
  p.prop += dt * (18 + p.speed * 0.22);

  const advance = p.speed * dt * 2.35;
  state.distance += advance;
  state.fuel = clamp(state.fuel - dt * (0.55 + p.throttle * 0.75 + p.boost * 2.4), 0, 100);
  state.timeLeft -= dt;
  state.score += Math.round(advance * 0.02);

  fillSky(state);
  for (const e of state.entities) {
    e.z -= advance;
    e.x += e.drift * dt;
    e.spin += dt * 1.4;
    if (!e.done && e.z <= 0) {
      e.done = true;
      crossEntity(state, e);
      if (state.screen !== 'flying') break;
    }
  }
  state.entities = state.entities.filter((e) => e.z > -140);

  if (state.screen === 'flying' && (state.timeLeft <= 0 || state.fuel <= 0)) {
    state.screen = 'down';
    state.banner = state.fuel <= 0 ? 'Out of fuel' : 'The light has gone';
    state.events.push('lose');
    state.log.push(`down (${state.fuel <= 0 ? 'fuel' : 'time'}) score=${state.score}`);
  }
  state.best = Math.max(state.best, state.score);
  return state;
}

export function nearestRing(state) {
  let best = null;
  for (const e of state.entities) {
    if (e.kind === 'ring' && !e.done && e.z > -20 && (!best || e.z < best.z)) best = e;
  }
  return best;
}

// A competent autopilot: aim at the next ring, dodge hazards on the way.
// Used by the entrypoint check to prove every route can be flown.
export function autopilotInput(state) {
  const p = state.plane;
  const ring = nearestRing(state);
  let tx = ring ? ring.x : 0;
  let ty = ring ? ring.y : 0.05;
  for (const e of state.entities) {
    if (e.kind === 'ring' || e.kind === 'star' || e.done) continue;
    if (e.z > 0 && e.z < 420 && Math.hypot(p.x - e.x, p.y - e.y) < 0.55) {
      tx += p.x >= e.x ? 0.75 : -0.75;
      ty += e.kind === 'tower' ? 0.8 : p.y >= e.y ? 0.55 : -0.55;
    }
  }
  return {
    x: clamp((tx - p.x) * 2.4, -1, 1),
    y: clamp((ty - p.y) * 2.4, -1, 1),
    throttle: 0.62,
    boost: ring !== null && ring.z > 700,
  };
}

export function simulateFlight(seed, routeIndex, maxSeconds = 240) {
  const state = createGame(seed, routeIndex);
  const dt = 1 / 60;
  let steps = 0;
  while (state.screen === 'flying' && steps < maxSeconds * 60) {
    step(state, autopilotInput(state), dt);
    steps += 1;
  }
  return state;
}

export function starRating(state) {
  if (state.screen !== 'landed') return 0;
  let stars = 1;
  if (state.hull >= 55 && state.ringsMissed <= 4) stars += 1;
  if (state.hull >= 82 && state.maxCombo >= 5) stars += 1;
  return stars;
}
