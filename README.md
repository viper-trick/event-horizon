# Event Horizon

A real-time black hole in the browser. Orbit it, spin it, throw stars into the disk, fall through the horizon, fly through a
wormhole, watch two black holes collide, or see your own photo bent by gravity.
Live: https://event-horizon.vipertk.com

Static HTML/CSS/JS served by nginx, no build step, no trackers, no external requests.

**Container port: 8080.**

    docker build -t event-horizon . && docker run --rm -p 127.0.0.1:18081:8080 event-horizon

## How it works

Every pixel follows a light ray backwards from the camera. There are four scenes, each its own shader:

| Scene | What is traced |
|---|---|
| `hole` | hole without spin: Schwarzschild light paths (fast, also on the processor fallback) |
| `kerr` | spinning hole, and everything inside the horizon: Hamiltonian ray tracing in Kerr-Schild coordinates |
| `worm` | a wormhole with a short, wide tunnel, and a different sky on each side |
| `pair` | two holes spiralling together. **Approximation:** the pull of both holes is added up; it is not a solution of the full equations |

| File in `site/js` | Role |
|---|---|
| `main.js` | state, main loop, journeys, tour, controls, picture and camera, video, share links |
| `journeys.js` | the scripted journeys: camera moves, read-outs, timing |
| `physics.js`, `relativity.js` | camera, ray picking, real sizes and times of the five black holes (`HOLES`); spin, falling observer |
| `shaders.js`, `gl.js` | graphics-card renderer (WebGL2): GLSL sources, glow, adaptive resolution, 4K photo |
| `kernel.js`, `worker.js`, `cpu.js` | processor fallback without WebGL2 (try it with `?renderer=cpu`): only the plain hole, "The edge" and the tour |
| `i18n.js` | all text in English and Hebrew |
| `audio.js` | optional soft music |

A visitor's photo or camera picture stays in their browser; nothing is uploaded.

To change text edit `i18n.js`; to add a black hole add a line to `HOLES` and its `h_`/`f_` texts. Commit, push and redeploy in Dokploy.

The gas texture, jets, stars and colours are artistic; the light paths, redshift, Doppler shift and clocks are computed
(see the note on two holes above).

Code: MIT, see `LICENSE`.
Fonts: Assistant and Karantina, SIL Open Font License (`site/fonts/OFL-*.txt`).
