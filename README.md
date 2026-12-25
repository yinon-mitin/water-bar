# WaterBar

A progress bar filled with living water, for Quickshell and Omarchy plugins, any Qt Quick app, or a web page.

![WaterBar in eight different downloads](media/water-bar.png)

- **Swells** roll through the water, stronger when the download is fast, and echo off the end of the bar.
- **The edge** is a low round drop. It rests between swells, and each swell carries it on.
- **Size unknown** fills the whole bar. Once the size is known, the extra water leaves as mist.
- **The level** remembers the speed, so the surface doubles as a speed graph.
- **A pause** calms the water: a last wave runs from edge to edge, then it only breathes.
- **The finish** fills the bar to the top, and a glint runs along it.

It takes reports as they come, a few a second or fewer, and smooths them itself. It works for a file that is
done in a blink and for one that takes hours.

## Use

```bash
git clone https://github.com/yinon-mitin/water-bar
water-bar/bin/water-bar add path/to/your/plugin   # copies three files
```

```qml
WaterBar {
  width: parent.width
  stage: "loading"
  progress: 0.42
  speed: 1250000
  color: "#205ea6"
}
```

| Property | Default | Meaning |
|---|---|---|
| `stage` | `"searching"` | `searching`, `unknown` (size not known), `loading`, `paused`, `done` |
| `progress` | `0` | 0 to 1, read while loading and paused |
| `speed` | `0` | any unit; only its ratio to the best speed so far matters |
| `color`, `track`, `foam` | blue, grey, white | the water, the empty bar, crests and glint |
| `animated` | `true` | `false` shows a still picture that follows the reports |
| `running` | `true` | `false` holds the frames, for example while the panel is closed |

`finished()` is emitted when the finish has played out, and `restart()` begins again for another download.
The default height is 20 px; it is made for 12 px and up. The edge moves with the swells, so it can be a few
percent off the exact progress: show the number next to it if it matters.

`water.js` moves the water and a small shader draws it, so four bars at 60 frames a second take under a tenth of one
laptop core. Without a graphics card a canvas draws the same picture. Frames stop when the bar is hidden, held or finished, and drop to 20 a
second on a long pause.

Each plugin carries its own copy, so it installs without this repository. `bin/water-bar update` brings
all copies up to date and leaves alone any that was edited by hand; `bin/water-bar status` lists them.

### On a web page

`water.js` has no dependencies. See [demo/index.html](demo/index.html): `create()`, then `step()` and `paint()` every frame.

### With Claude Code

```bash
ln -s "$PWD/water-bar/skills/water-bar" ~/.claude/skills/water-bar
```

Then ask for the water bar in any plugin.

## Development

`tests/all.sh` runs everything. The main tests play eight downloads at 30, 60 and 144 frames a second and fail if
the water moves or changes speed too abruptly. Open `demo/index.html` to see the same eight.
After a change to `shaders/water.frag` run `bin/build-shader` (needs `qt6-shadertools`) and `tests/parity.sh`, which
compares the shader with the canvas.

## License

MIT
