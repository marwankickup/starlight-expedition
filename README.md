# Starlight Expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/marwankickup/starlight-expedition/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/marwankickup/starlight-expedition/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game in plain static files: fly a survey
ship through the procedurally generated Solara system, scan seven invented
worlds, land to harvest ore, ice and crystals, dodge asteroid fields and the
heat of the star, recover three ancient relics from anomalies, and bring the
finished manifest home to Beacon Alpha. No libraries, no build step, no
network — open `game/` in a browser and explore.

Entered in the make.fun bounty
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## Play

Serve the folder any way you like, for example:

```sh
npx serve game
# or
python3 -m http.server -d game
```

Then open the page in a desktop browser. No network requests are made; all
art is drawn on canvas and all sounds are synthesized with WebAudio.

## Controls

| Input | Action |
| --- | --- |
| W A S D / arrow keys | Thrust and steer (thrust burns fuel, and the ship drifts) |
| Click a planet, station, anomaly or the beacon | Autopilot flies you there |
| E | Scan a nearby world or anomaly |
| L | Land on a nearby planet and harvest its cargo |
| Space | Brake |
| P | Pause |
| M | Mute |

## The expedition

- **Survey all 7 worlds** — fly within scan range and press E. Each survey
  writes a discovery to the log.
- **Land to harvest** — approach slowly and press L. Ore, ice and crystal are
  worth credits; landing on an icy world also tops up your fuel.
- **Recover 3 relics** — scan the five anomalies; three of them hide a relic.
- **Refuel** — dock at Halcyon Depot or Wayfarer Rest when your tanks run low.
- **Survive** — asteroids damage the hull and the heat of Solara burns it.
  Run out of fuel adrift, or lose the hull, and the expedition is lost.
- **Win** — with the manifest complete (7 surveys + 3 relics), return to
  Beacon Alpha to finish.

## Screenshots

The four staged shots under `screenshots/` are real renders of the game's own
code in a browser, driven by `?shot=`:

- `1-title.jpg` — title screen over the live system
- `2-orbit.jpg` — mid-flight near Kavor, autopilot engaged, log full of finds
- `3-scan.jpg` — scanning Thistledown at 62%
- `4-haul.jpg` — the victory screen after a completed expedition

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
