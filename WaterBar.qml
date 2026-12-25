import QtQuick
import "water.js" as Water

// A progress bar filled with living water.
//
//   WaterBar {
//     width: parent.width
//     stage: "loading"          // searching | unknown | loading | paused | done
//     progress: 0.42            // 0..1, read while loading and paused
//     speed: 1250000            // any unit
//     color: theme.accent
//   }
//
// Feed it reports as they come; the water smooths them itself. Made for heights
// of 12 px and up. It asks for frames only while it is visible and something moves.
Canvas {
  id: bar

  property string stage: "searching"
  property real progress: 0
  property real speed: 0

  property color color: "#205ea6"
  property color track: Qt.rgba(0.5, 0.5, 0.5, 0.22)
  property color foam: "white"

  // Off: a still picture that only changes with the reports.
  property bool animated: true
  // Off: hold the frames, e.g. while the panel around it is closed.
  property bool running: true
  // The finish has played to its end; a host that hides finished rows can wait for this.
  signal finished()

  property var _water: Water.create()
  property bool _idle: false
  property bool _resting: false
  readonly property bool _moving: animated && running && visible && !_idle && width > 0

  function _report() { return { stage: stage, progress: progress, speed: speed } }
  function _changed() {
    if (animated) { _idle = false; _resting = false }
    else { Water.settle(_water, width, _report()); requestPaint() }
  }
  // Forget everything and begin again, e.g. when a row is reused for another download.
  function restart() { _water = Water.create(); _changed(); requestPaint() }
  function advance(seconds) {
    Water.step(_water, seconds, width, _report())
    _resting = Water.resting(_water, _report())
    if (Water.idle(_water, _report())) { _idle = true; finished() }
    requestPaint()
  }

  implicitWidth: 240
  implicitHeight: 20

  onStageChanged: { _changed(); if (!animated && stage === "done") finished() }
  onProgressChanged: _changed()
  onAnimatedChanged: _changed()
  onWidthChanged: { _changed(); requestPaint() }
  onHeightChanged: requestPaint()
  onColorChanged: requestPaint()
  onTrackChanged: requestPaint()
  onFoamChanged: requestPaint()
  Component.onCompleted: _changed()

  FrameAnimation {
    running: bar._moving && !bar._resting
    onTriggered: bar.advance(frameTime)
  }
  Timer {
    interval: 50; repeat: true
    running: bar._moving && bar._resting
    onTriggered: bar.advance(interval / 1000)
  }

  onPaint: {
    var c = getContext("2d")
    if (!c) return
    c.clearRect(0, 0, width, height)
    Water.paint(c, _water, width, height, { color: color, track: track, foam: foam })
  }
}
