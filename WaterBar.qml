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
Item {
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

  // The graphics card draws the water; without one (software rendering) a canvas does.
  property bool software: GraphicsInfo.api === GraphicsInfo.Software
  function _draw() {
    if (software) { if (canvas.item) canvas.item.requestPaint() }
    else if (width > 0 && height > 0) shader.take(Water.uniforms(_water, width, height))
  }

  function _report() { return { stage: stage, progress: progress, speed: speed } }
  function _changed() {
    if (animated) { _idle = false; _resting = false }
    else { Water.settle(_water, width, _report()); _draw() }
  }
  // Forget everything and begin again, e.g. when a row is reused for another download.
  function restart() { _water = Water.create(); _changed(); _draw() }
  function advance(seconds) {
    Water.step(_water, seconds, width, _report())
    _resting = Water.resting(_water, _report())
    if (Water.idle(_water, _report())) { _idle = true; finished() }
    _draw()
  }

  implicitWidth: 240
  implicitHeight: 20

  onStageChanged: { _changed(); if (!animated && stage === "done") finished() }
  onProgressChanged: _changed()
  onAnimatedChanged: _changed()
  onWidthChanged: { _changed(); _draw() }
  onHeightChanged: _draw()
  onColorChanged: _draw()
  onTrackChanged: _draw()
  onFoamChanged: _draw()
  onSoftwareChanged: _draw()
  Component.onCompleted: { _changed(); _draw() }

  FrameAnimation {
    running: bar._moving && !bar._resting
    onTriggered: bar.advance(frameTime)
  }
  Timer {
    interval: 50; repeat: true
    running: bar._moving && bar._resting
    onTriggered: bar.advance(interval / 1000)
  }

  ShaderEffect {
    id: shader
    anchors.fill: parent
    visible: !bar.software
    fragmentShader: Qt.resolvedUrl("water.frag.qsb")

    property color color: bar.color
    property color track: bar.track
    property color foam: bar.foam
    property vector4d box
    property vector4d state_
    property vector4d front
    property vector4d more
    property vector4d phase
    property vector4d extra
    property matrix4x4 hills0
    property matrix4x4 hills1
    property matrix4x4 swells0
    property matrix4x4 swells1

    function four(a) { return Qt.vector4d(a[0], a[1], a[2], a[3]) }
    // Every four numbers become one column.
    function sixteen(a) { return Qt.matrix4x4(a[0], a[4], a[8], a[12], a[1], a[5], a[9], a[13], a[2], a[6], a[10], a[14], a[3], a[7], a[11], a[15]) }
    function take(u) {
      box = four(u.box); state_ = four(u.state); front = four(u.front); more = four(u.more); phase = four(u.phase); extra = four(u.extra)
      hills0 = sixteen(u.hills0); hills1 = sixteen(u.hills1); swells0 = sixteen(u.swells0); swells1 = sixteen(u.swells1)
    }
  }

  Loader {
    id: canvas
    anchors.fill: parent
    active: bar.software
    sourceComponent: Canvas {
      onPaint: {
        var c = getContext("2d")
        if (!c) return
        c.clearRect(0, 0, width, height)
        Water.paint(c, bar._water, width, height, { color: bar.color, track: bar.track, foam: bar.foam })
      }
    }
    onLoaded: item.requestPaint()
  }
}
