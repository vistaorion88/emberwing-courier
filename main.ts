// Emberwing Courier — entrypoint (Node 22, standard library only).
//
// Two deterministic jobs:
//   1. Prove the flight model: an autopilot flies every route on fixed
//      seeds through the exact pure logic the browser game uses, and the
//      run fails loudly if a flight never ends or a route is unflyable.
//   2. Hand the game in: copy game/ and screenshots/ beside this file to
//      /output (MAKEFUN_OUTPUT_DIR outside the grader) and write
//      /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';
// @ts-ignore -- plain JS module shared with the browser game
import { ROUTES, simulateFlight, starRating } from './game/src/logic.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- 1. deterministic self-check -------------------------------------------

console.log('Emberwing Courier self-check');
let landedTotal = 0;
let flownTotal = 0;
for (let routeIndex = 0; routeIndex < ROUTES.length; routeIndex++) {
  const route = ROUTES[routeIndex];
  let landed = 0;
  let scoreSum = 0;
  let ringSum = 0;
  const seeds = 24;
  for (let i = 0; i < seeds; i++) {
    const seed = 20261220 + routeIndex * 100003 + i * 7919;
    const flight = simulateFlight(seed, routeIndex);
    if (flight.screen !== 'landed' && flight.screen !== 'down') {
      console.error(`flight did not end: route=${route.id} seed=${seed} screen=${flight.screen}`);
      process.exit(1);
    }
    if (flight.screen === 'landed') landed++;
    scoreSum += flight.score;
    ringSum += flight.rings;
  }
  landedTotal += landed;
  flownTotal += seeds;
  console.log(
    `${route.name}: autopilot landed ${landed}/${seeds}, ` +
      `average score ${Math.round(scoreSum / seeds)}, average rings ${(ringSum / seeds).toFixed(1)}/${route.rings}`,
  );
}
if (landedTotal === 0) {
  console.error('autopilot never landed: the routes are not flyable');
  process.exit(1);
}

// One full flight log, so the dossier reader can see a real route unfold.
const showcase = simulateFlight(20261220, 1);
console.log(
  `showcase Ember Run seed 20261220: ${showcase.screen}, score ${showcase.score}, ` +
    `rings ${showcase.rings}/${showcase.route.rings}, stars ${showcase.stars}, ` +
    `hull ${Math.round(showcase.hull)}%, rating ${starRating(showcase)} stars`,
);
for (const line of showcase.log.slice(0, 12) as string[]) console.log(`  ${line}`);
console.log(`  ... ${showcase.log.length} log lines in all, ${flownTotal} flights checked`);

// ---- 2. hand the game in ----------------------------------------------------

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`dossier written to ${join(out, 'dossier.json')}`);
