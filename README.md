# Isotope Pantograph

A complete, zero-dependency 2D sci-fi platform adventure built with HTML5 Canvas, CSS, and vanilla JavaScript.

## Play locally

### Option 1: Open directly in your browser
1. Open the project folder.
2. Double-click `index.html` to launch the game in any modern browser.

### Option 2: Run the included local dev server
```bash
npm run dev
```
Then open `http://127.0.0.1:4173`.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move left | `Left Arrow` / `A` | `←` button |
| Move right | `Right Arrow` / `D` | `→` button |
| Jump (variable height) | `Space` / `Up` / `W` | `JUMP` button |
| Pantograph Dash | `Shift` / `J` / `K` | `DASH` button |
| Pause / resume | `Escape` / `P` | Pause button |
| Restart zone | `R` | Restart zone button |
| Mute sound effects | `M` | Sound toggle |
| Toggle fullscreen | `F` | Fullscreen button |

## Gameplay & Mechanics

- **Isotope Cells & Exit Portals:** Collect the required number of glowing isotope cells to unlock each zone's exit portal.
- **Pantograph Dash:** Trigger a high-speed horizontal energy burst (`Shift` / `J` / `K`) to clear wide gaps or evade patrols. Collecting an isotope cell or hitting a flux pad recharges dash immediately.
- **Flux Jump Pads & Moving Platforms:** Navigate oscillating horizontal/vertical platforms and launch off glowing boosters to reach upper routes.
- **Relay Checkpoints:** Activate mid-zone Pantograph relay pylons so shield hits respawn you nearby instead of back at the start.
- **Star Ratings & Scoring:** Earn `+500` clear bonus, `+300` zero-hit shield bonus, and up to `+200` speed bonus per zone. Collect all golden crystals with zero hits to earn a **3-Star (★★★)** zone mastery rating.

## Research zones

1. **Neon Lab — Beginner:** introductory platform route, relay checkpoint, and slower patrol drones.
2. **Cryo Vault — Intermediate:** moving platforms, flux jump pads, and aerial sentinel drones.
3. **Solar Reactor — Advanced:** vertical lifts, twin flux boosters, and denser drone patrols.
4. **Quantum Core — Expert:** final high-speed route, multi-checkpoint gauntlet, and the highest isotope requirement.

## Project structure

- `index.html` — accessible page structure, 7-stat HUD, canvas stage, and touch controls.
- `style.css` — responsive visual system, fullscreen mode, menus, star ratings, and HUD styling.
- `game.js` — physics (coyote time, jump buffer, dash), 4 hand-crafted levels, Web Audio synth SFX/ambient pulse, radar, and persistence.
- `scripts/dev-server.mjs` — zero-dependency Node static dev server (`npm run dev`).
- `scripts/validate.mjs` — syntax, asset, and headless runtime verification suite (`npm test`).

## Verification

Run the automated check suite with Node.js:
```bash
npm run check
```

## Progress storage

Best score, unlocked zones, per-zone star ratings, and audio/shake preferences are saved in browser `localStorage` and can be cleared anytime from **Settings**.
