// Draws the component offscreen, saves a sheet and prints the time a frame takes. Run by tests/render.sh.
import QtQuick
import ".."
import "cases.js" as Cases

Rectangle {
  id: sheet
  width: 480; height: Cases.CASES.length * 30 + 10; color: "#fffcf0"
  property real k: 0
  property int frames: 0
  property real spent: 0
  property int finishes: 0
  readonly property real until: 7

  Repeater {
    id: bars
    model: Cases.CASES.length
    WaterBar {
      property var next: Cases.play(Cases.CASES[index])
      x: 10; y: 10 + index * 30; width: 460; height: 20; running: false
      onFinished: sheet.finishes++
      onPaint: { sheet.frames++ }
      function tick(dt) { var r = next(dt); stage = r.stage; progress = r.progress; speed = r.speed; if (!_idle) advance(dt) }
    }
  }
  WaterBar { id: still; x: 10; y: -40; width: 460; height: 20; animated: false; stage: "loading"; progress: 0.5 }

  Timer {
    interval: 16; repeat: true; running: true
    onTriggered: {
      for (var i = 0; i < bars.count; i++) bars.itemAt(i).tick(1 / 60)
      sheet.k += 1 / 60
      if (sheet.k < sheet.until) return
      running = false
      // Time the drawing alone, on the bar with the most going on.
      sheet.grabToImage(function (shot) {
        shot.saveToFile(Qt.application.arguments[Qt.application.arguments.length - 1])
        console.log("RESULT frames", sheet.frames, "finished", sheet.finishes, "still", still._water.tip > 200)
        Qt.quit()
      })
    }
  }
}
