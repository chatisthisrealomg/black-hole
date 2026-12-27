# Black holes

A website about black holes, built around a live one. It opens on a render from KERR, a film made in Blender, and turns into a 3D version you can fly around, change and fall into.

**See it:** https://chatisthisrealomg.github.io/black-hole/

- **Home**: a scroll story, then free flight with sliders, photo mode and a fall through the horizon
- **Science, Math, History**: from "what is it" to the Kerr metric, in plain words first, with sources
- **Lab**: five simulations and a Python notebook
- **How it works**: the controls, how it's drawn, and which parts are exact, modeled or artistic

## Run it on your computer

There's nothing to install or build. From this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules from files.

## How the live black hole works

`js/shaders.js` traces a ray of light for every pixel through Kerr spacetime. It uses Hamilton's equations in Kerr–Schild coordinates, which stay well behaved at the horizon. `js/kerr.js` holds the same math in plain JavaScript for the viewer's position and motion, and for the tests.

| File | What it does |
|---|---|
| `js/kerr.js` | Horizons, orbits, the exact shadow edge, viewers who hover or fall |
| `js/shaders.js`, `js/renderer.js` | Light paths, gas, stars, glow, tone curve |
| `js/camera.js`, `js/main.js` | Scroll story, controls, automatic quality |
| `js/fall.js`, `js/photo.js` | The fall, and large photos |
| `js/lab/` | The simulations |
| `notebooks/black-holes.ipynb` | The equations in Python |

## Tests

These need Node. The browser tests also need [Playwright](https://playwright.dev).

```bash
node tests/physics.test.mjs
```

```bash
node tests/lab.test.mjs
```

```bash
node tests/reference.test.mjs
```

```bash
python3 tests/math_examples.py
```

`tests/shadow.mjs` measures the shadow on screen against the exact formula. `tests/behaviour.mjs` checks the controls, the fall, photos and fallbacks.

## Credits

[KaTeX](https://katex.org) (MIT license) sets the equations. Fonts are Nunito Sans and STIX Two (SIL Open Font License). The tone curve follows Troy Sobotka's AgX, using Benjamin Wrensch's approximation. Licenses are in `vendor/`.
