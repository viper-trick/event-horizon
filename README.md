# Event Horizon

A real-time black hole in the browser: orbit it, throw stars into the disk, take a guided tour, or dive to the horizon.
Live: https://event-horizon.vipertk.com

Static HTML/CSS/JS served by nginx, no build step, no trackers, no external requests.

**Container port: 8080.**

    docker build -t event-horizon . && docker run --rm -p 127.0.0.1:18081:8080 event-horizon

## How it works

Every pixel follows a light ray backwards along a Schwarzschild null geodesic (non-spinning hole, horizon radius = 1).

| File in `site/js` | Role |
|---|---|
| `main.js` | state, main loop, dive, tour, controls, share links |
| `physics.js` | camera, ray picking, real sizes and times of the five black holes (`HOLES`) |
| `shaders.js`, `gl.js` | graphics-card renderer (WebGL2): GLSL sources, glow, adaptive resolution, 4K photo |
| `kernel.js`, `worker.js`, `cpu.js` | processor fallback without WebGL2 (try it with `?renderer=cpu`); no jets or orbiting bodies |
| `i18n.js` | all text in English and Hebrew |
| `audio.js` | optional soft drone |

To change text edit `i18n.js`; to add a black hole add a line to `HOLES` and its `h_`/`f_` texts. Commit, push and redeploy in Dokploy.

The gas texture, jets, stars and colours are artistic; the light paths, redshift, Doppler shift and clocks are computed.

Fonts: Assistant and Karantina, SIL Open Font License (`site/fonts/OFL-*.txt`).
