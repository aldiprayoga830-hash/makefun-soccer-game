# Ember League

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aldiprayoga830-hash/makefun-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aldiprayoga830-hash/makefun-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Arcade 7v7 soccer in a single browser page. You lead **Ember** (orange)
against the AI **Tide** (teal) on a striped pitch with animated crowds,
a broadcast scorebug and a 90-minute match clock scaled to 2, 3 or 5 real
minutes. Passing with lead, through balls, pressing and tackling, charged
shots that lift off the turf, keeper saves and parries, post bounces,
throw-ins, corners, goal kicks, confetti goal celebrations and a full-time
results panel with shots, saves and possession. Three difficulties
(Rookie / Pro / Legend) change AI speed, pressing, shot accuracy and keeper
reactions. All sound — whistle, kicks, crowd, bassline — is synthesised
with WebAudio; there are no libraries, assets or network calls.

## How to play

- **WASD / arrow keys** — move the ringed player
- **Shift** — sprint (drains stamina; the arc and HUD bar show what is left)
- **Space / J** — pass to the best-placed team-mate, or tackle when defending
- **L** — through ball into space ahead of a runner
- **Hold K or the mouse button, release** — charged shot; aim with the mouse
- **Q / Tab** — switch controlled player · **P** — pause · **M** — mute
- Title screen: **←/→** difficulty, **↑/↓** match length, **Enter** kick off

## Run it

```sh
node serve.ts        # then open http://localhost:8080/
```

Any static file server pointed at `game/` works too. Screenshot staging
lives at `?shot=cover|press|goal|fulltime` (see `shots.json`).

## Layout

One job per file under `game/src/`: `config` (pitch, kits, tuning),
`input`, `audio`, `ball` (physics), `players` (formation + AI),
`match` (rules and user control), `pitch` (stadium rendering),
`render` (players, HUD, screens), `shots` (screenshot staging), `main`
(loop and menus). `main.ts` packages `game/` + `screenshots/` and writes
the make.fun dossier; `vendor/makefun-game.ts` is the kit helper, vendored
byte-identical.
