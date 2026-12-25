<p align="center"><a href="https://yinon-mitin.github.io/water-bar/demo/"><img src="media/banner.en.png" alt="WaterBar: a progress bar filled with living water"></a></p>

<p align="center"><a href="https://yinon-mitin.github.io/water-bar/demo/"><b>Live demo</b></a> · <a href="README.ru.md">Русский</a> · <a href="docs/development.md">For developers</a></p>

<p align="center"><img src="media/demo.en.webp" width="840" alt="a progress bar filled with living water"></p>

WaterBar turns a dull progress bar into a small piece of water. It is made for Quickshell and Omarchy
plugins, and also works in any Qt Quick app or web page.

## What the water does

- **Rolls.** The faster the download, the stronger the swells. They echo off the end of the bar.
- **Flows on.** The edge is a low round drop, and each swell carries it further.
- **Turns to mist.** While the size is unknown, water fills the whole bar. Once it is known, the extra water evaporates.
- **Remembers.** The surface keeps the shape of the speed, like a small graph.
- **Calms down.** On pause a last wave runs from edge to edge, then the water only breathes.
- **Fills up.** At the end it rises to the top, and a glint runs along it.

It stays smooth for a file that is done in a blink, for one that takes hours, and on a bad network.

## Put it into your plugin

```bash
git clone https://github.com/yinon-mitin/water-bar
water-bar/bin/water-bar add path/to/your/plugin
```

```qml
WaterBar {
  width: parent.width
  stage: "loading"     // searching, unknown, loading, paused, done
  progress: 0.42
  speed: 1250000
  color: "#205ea6"
}
```

That is all: the water smooths your numbers itself. Everything else is in the [developer guide](docs/development.md).

**With Claude Code:** link the bundled skill once, then just ask for the water bar in any plugin.

```bash
ln -s "$PWD/water-bar/skills/water-bar" ~/.claude/skills/water-bar
```

## Used in

- [Catch](https://github.com/yinon-mitin/catch), a download manager for Omarchy

## License

[MIT](LICENSE)
