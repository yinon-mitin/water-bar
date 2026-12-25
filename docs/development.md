# Developer guide

## Properties

| Property | Default | Meaning |
|---|---|---|
| `stage` | `"searching"` | `searching`, `unknown` (size not known), `loading`, `paused`, `done` |
| `progress` | `0` | 0 to 1, read while loading and paused |
| `speed` | `0` | any unit; only its ratio to the best recent speed matters |
| `color`, `track`, `foam` | blue, grey, white | the water, the empty bar, crests and glint |
| `animated` | `true` | `false` shows a still picture that follows the reports |
| `running` | `true` | `false` holds the frames, for example while the panel is closed |

`finished()` is emitted when the finish has played out, and `restart()` begins again for another download.
The default height is 20 px; it is made for 12 px and up. The edge moves with the swells and catches up
with reports smoothly, so it can be several percent off the exact progress, most of all in downloads of a few
seconds. Show the number next to it if it matters.

## Copies in plugins

Each plugin carries its own copy, so it installs without this repository.

- `bin/water-bar add DIR` copies `WaterBar.qml`, `water.js` and `water.frag.qsb`.
- `bin/water-bar update` brings all copies up to date and leaves alone any that was edited by hand.
- `bin/water-bar status` lists them.

## Web page

`water.js` has no dependencies. See [demo/index.html](../demo/index.html): `create()`, then `step()` and
`paint()` every frame.

## Cost

`water.js` moves the water and a small shader draws it. Four bars at 60 frames a second took about 9% of one core
on the laptop it was made on, against 50% when drawn on a canvas. Without a graphics card a canvas draws nearly the same
picture. Frames stop when the bar is hidden, held or finished, and drop to 20 a second on a long pause.

## Changing it

| Path | What it is |
|---|---|
| `water.js` | the motion, and the drawing for the web and software rendering |
| `shaders/water.frag` | the drawing for the graphics card |
| `WaterBar.qml` | the component |
| `demo/`, `tests/cases.js` | the demo page and its eight downloads, which the tests play too |
| `media/src/` | makes the README pictures: `media/src/render.sh` |

- `tests/all.sh` runs every check. The main tests play eight downloads at 30, 60 and 144 frames a second and fail if
  the water moves or changes speed too abruptly.
- After a change to `shaders/water.frag` run `bin/build-shader` (needs `qt6-shadertools`) and `tests/parity.sh`,
  which compares the shader with the canvas.
- For a release raise `VERSION` in `water.js`, commit, tag, and run `bin/water-bar update`.
