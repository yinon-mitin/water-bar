---
name: water-bar
description: Put the WaterBar animation (living water in a progress bar - swells, foam, echoes, mist, calm on pause) into a Quickshell or Omarchy plugin, any QML app or a web page, or update and change it. Use when asked for the water / wave progress bar, "поставь WaterBar", "анимация воды", "прогресс-бар с волной", "как в Catch", or for a better looking progress bar in one of the user's plugins.
---

# WaterBar

The repository is the folder two levels above this file (resolve the symlink first:
`readlink -f` on this SKILL.md). `docs/development.md` there has the full property list.

## Put it into a plugin

1. `bin/water-bar add <plugin source folder>` copies `WaterBar.qml`, `water.js` and `water.frag.qsb`. Work in the
   plugin's source clone, not in an installed copy that is itself pulled from git.
2. Replace the old bar:

   ```qml
   WaterBar {
     width: parent.width; height: 20
     stage: "loading"      // searching | unknown | loading | paused | done
     progress: 0.42        // 0..1
     speed: bytesPerSecond // any unit
     color: root.accent
     track: Qt.alpha(root.dim, 0.22)
     animated: Style.duration(1) > 0   // Omarchy: follow the animations switch
     running: root.opened              // no frames while the panel is closed
   }
   ```
3. Map the plugin's states to stages in one small pure function and test it. Waiting in a queue is `paused`.
4. If finished or paused rows hide their bar, keep it: show it while paused, and hold a finished one until
   `onFinished`, or nobody sees those stages.
5. Remove any `Behavior` or smoothing on `progress`: the water smooths reports itself.
6. A delegate must outlive role updates. If the list is rebuilt on every refresh, the water starts anew each time.
7. Look at it in the running shell, not only offscreen: restart the shell after changing QML.

## Change the animation

Edit `water.js` in the repository, never a plugin's copy. Then:

1. Write the expectation into `tests/water.test.js` first; run `tests/all.sh`.
   The motion is in `water.js`. The drawing exists twice: `paint()` for the web and software rendering,
   `shaders/water.frag` for the graphics card. Change both, then `bin/build-shader` and `tests/parity.sh`.
2. Look at `demo/index.html` (quick, slow, paused, stalled and corrected downloads side by side).
3. Raise `VERSION` in `water.js`, commit, `bin/water-bar update`, and release the plugins that changed.

What makes it look right, learned the hard way:

- Everything drawn has a place and a speed of its own. Never derive a position from a share of the bar's
  width or from the time since a stage began: it jumps when either changes.
- New things are born out of sight and leave by melting. Nothing is cut off.
- Amplitudes grow and fade; stages blend, they do not switch.
- Use only canvas calls that QML's Context2D has too (no `roundRect`, `filter` or `Path2D`).
