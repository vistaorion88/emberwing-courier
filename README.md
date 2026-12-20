# emberwing-courier

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/vistaorion88/emberwing-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/vistaorion88/emberwing-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Emberwing Courier** — an original sunset mail-flight game, drawn entirely
with canvas code (no image files, no libraries, fully offline). You pilot a
little orange mail plane from chase view over a valley of fields, a river,
village lights and a lit home runway. Thread the glowing courier rings to
deliver the post before dark: each ring pays 100 points, consecutive rings
build a combo up to x4, a dead-centre pass adds 50, and every delivery buys
back time and fuel. Sky-stars refuel you; balloons, signal towers and storm
cells dent your hull — though a near miss pays 25. Three routes (Dawn Post,
Ember Run, Storm Mail) raise the ring count, the wind and the traffic, and a
finished route is rated up to three stars.

The cockpit is lit and honest: a compass tape with live heading, artificial
horizon, altimeter and airspeed gauges, fuel and hull bars, wind readout and
a next-ring guide. The plane banks, pitches, streams contrails and boosts
with a flame; every sound — prop-engine hum that follows airspeed, ring
chimes that climb with your combo, star sparkles, clip thuds — is synthesized
with WebAudio. Steer with mouse, arrow keys or touch drag; W/S works the
throttle, Shift boosts, P pauses, M mutes, R restarts, T shows the routes.
Every route comes from a seeded RNG shown in the game, so any flight replays
exactly. The game is playable the moment the page opens.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or just open game/index.html in a desktop browser
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # seeded verification + dossier
```

`main.ts` flies an autopilot through all three routes on 72 fixed seeds with
the same pure logic module the browser game uses, prints a showcase flight
log, then copies `game/` and `screenshots/` to the output directory and
writes `dossier.json`. It is deterministic: two runs produce identical output.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mellow-heron-98-6895&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
