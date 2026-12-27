# Event Horizon

A real-time black hole in the browser. Orbit it, throw stars, clocks and light at it, fall through the horizon, ride the gas,
watch a star torn apart, fly through a wormhole, or see your own photo bent by gravity.
Live: https://event-horizon.vipertk.com · what the second edition added: [CHANGES.md](CHANGES.md)

Static HTML/CSS/JS served by nginx, no build step, no third-party trackers; the only outside script is the site's own contact bubble, which also counts visits.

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
| `main.js` | state, main loop, journeys, tour, quiz, logbook, controls, share links |
| `toys.js` | what can be thrown, and free motion of objects and light around a hole |
| `capture.js` | photos, postcards, posters, videos |
| `extras.js` | gas colours, ways of seeing, skies, moods, the show, the quiz answers |
| `journeys.js` | the scripted journeys: camera moves, read-outs, timing |
| `physics.js`, `relativity.js` | camera, ray picking, real sizes and times of the eight black holes (`HOLES`); spin, falling observer |
| `shaders.js`, `gl.js` | graphics-card renderer (WebGL2): GLSL sources, glow, adaptive resolution, 4K photo |
| `kernel.js`, `worker.js`, `cpu.js` | processor fallback without WebGL2 (try it with `?renderer=cpu`): only the plain hole, "The edge" and the tour |
| `i18n.js` | all text in English and Hebrew |
| `audio.js` | optional soft music, one mood per place |

`site/sw.js` keeps a copy of the page for use without a connection. It always asks the network first. A new file must be added to
its `FILES` list.

Links: `#go=<journey>` starts a journey (`fall`, `pair`, `worm`, `ride`, `tear`, `birth`, `ring`, `dive`, `end`, `tour`), `#go=show` the show.
Other links hold an exact view.

A visitor's photo or camera picture stays in their browser; nothing is uploaded.

To change text edit `i18n.js`; to add a black hole add a line to `HOLES` and its `h_`/`f_` texts. Commit, push and redeploy in Dokploy.

The gas texture, jets, stars and colours are artistic; the light paths, redshift, Doppler shift and clocks are computed
(see the note on two holes above). Also artistic: the explosion in "Birth" and the brightness of the torn star. Thrown probes and
light follow exact orbits of a hole without spin, also when the hole on screen spins.

Code: MIT, see `LICENSE`.
Fonts: Assistant and Karantina, SIL Open Font License (`site/fonts/OFL-*.txt`).
