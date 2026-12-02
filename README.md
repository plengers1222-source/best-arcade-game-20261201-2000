# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/plengers1222-source/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/plengers1222-source/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

## Overview

**ORBFALL** is a fast-paced, one-screen canvas arcade game where you pilot a collector pod at the bottom of the screen. Catch falling energy orbs (worth 10 pts) and valuable gold orbs (worth 50 pts), chain your catches to build up a combo multiplier of up to x5, dodge hazardous spiky mines that cost a life on impact, and grab rare hearts to earn extra lives. Waves progressively escalate in speed and spawn rate, rewarding bonus points upon completion. The clean HUD displays your score at the top, wave number top-left, and remaining lives top-right, with game over screens showing your final score.

## How to Play

- **Running the game:** Serve the `game/` directory using any static server (or run `node serve.ts` and open `http://localhost:8080`).
- **Movement:** Steer the collector pod using the arrow keys or your mouse.
- **Controls:** Press **Enter** or click to start and restart the game.
- **Audio:** Press **M** to toggle mute.

## How It Is Built

ORBFALL is crafted entirely with vanilla JavaScript ES modules located under `game/src/`:
- `main.js`: Game loop and state management.
- `player.js`: Collector pod movement and controls.
- `entities.js`: Falling field objects (orbs, mines, hearts).
- `audio.js`: Synthesized WebAudio sound effects.

The project contains zero external libraries or network dependencies. The root `main.ts` script handles bundling assets by copying `game/` and `screenshots/` out and building the dossier using `vendor/makefun-game.ts`.

## Screenshots

The repository includes gameplay captures under `screenshots/`:
- `1-play.png` (Cover image)
- `2-title.png`
- `3-action.png`
- `4-gameover.png`

<sub>Entered on [make.fun](https://make.fun/?ref=d5ttfqve)</sub>
