# Tidebreak

**[Play Tidebreak in your browser](https://regardedmra-dev.github.io/Tidebreak/)**

Skate across the ocean, take flight and switch between guns and a blade. Track a rescue on the sea chart, board a carrier or challenge a boss in the Atlas.

Use a desktop browser with WebGL 2, a keyboard and a mouse. Choose **Training Range** for a first battle or **Open World → Set Sail** to explore. Click inside the game to capture the mouse. Esc releases it. Progress is saved in the current browser on this site.

| Input | Action |
| --- | --- |
| WASD and mouse | Move and aim |
| Shift | Dodge or boost |
| Space | Charge and release to jump, then hold to fly |
| Mouse wheel | Switch between guns and melee |
| Left / right click | Fire, launch a salvo or chain blade attacks |
| X or middle mouse | Toggle target lock |
| M · I · 9 | Sea chart, Fleet Command and Atlas |
| G · E | Start a mission and interact |
| 5 | Dive or surface in free travel |
| Esc | Pause, controls and settings |

Music starts after the first interaction. **Download offline** on the title screen combines the game and the music, voices and sound effects into a single HTML file. Offline saves can be separate from the website.

## Development

Install Node.js 22 and Python 3. From the repository root run

```sh
npm ci
npm test
npm run build
npm start
```

Open [localhost on port 8000](http://127.0.0.1:8000/). Edit the game in `src/`. The web build uses relative URLs and keeps the soundtrack in `docs/audio/` so players load recordings on demand.

GitHub Pages serves the root of `gh-pages`. Commit source changes and the rebuilt `docs/` directory on `main`. For each release, publish the contents of `docs/` at the root of `gh-pages`. Updates to `main` alone do not deploy the site. No server or API keys are needed.

## Credits

The game uses Three.js and the Barlow, Rajdhani and Orbitron fonts. See [third-party notices](docs/third-party.txt). The sea recordings are *Sea Gently Lapping Waves Far Away Seagulls* by jonathanslattermusic and *Sea Waves* by kokoreli777. The project includes ten music tracks supplied for Tidebreak.

## V60 pilots and performance controls

Kai and Rin now turn their hips through spinning attacks. Their shoulders and collars follow raised arms and head turns during combat and flight.

In Pilot, use Hull preview to cycle through 100%, 75%, 50% and 25%. Select Uniform or Flight rig to inspect the full model. Previewing damage does not affect saves or deployment. In battle Kai and Rin change with the current hull percentage, including repairs. Turn off Uniform damage in Settings to keep their standard outfits.

Choose the fleet size before deploying. Press 0 to toggle the performance monitor. The particle budget adapts to graphics quality and frame rate. Active hostile projectiles are independent of the cosmetic particle budget.
