// The same moments drawn by the shader (left) and by the canvas (right). Run by tests/parity.sh.
import QtQuick
import QtQuick.Window
import ".."
import "cases.js" as Cases
Window {
  id: win
  visible: true; width: 960; height: Cases.CASES.length * 30 + 10; color: "#fffcf0"; title: "WaterBar parity"
  // How far each download is let run, to catch every stage: mist, glint, pause, foam.
  readonly property var moments: [2.6, 2.2, 3.2, 19, 6, 3, 9, 4]
  Item {
    id: sheet
    width: 960; height: win.moments.length * 30 + 10
    Rectangle { anchors.fill: parent; color: win.color }
    Repeater {
      model: Cases.CASES.length * 2
      WaterBar {
        readonly property int which: Math.floor(index / 2)
        x: 10 + index % 2 * 480; y: 10 + which * 30; width: 460; height: 20
        running: false; software: index % 2 === 1
        Component.onCompleted: { var next = Cases.play(Cases.CASES[which]); for (var k = 0; k < win.moments[which] * 60; k++) { var r = next(1 / 60); stage = r.stage; progress = r.progress; speed = r.speed; advance(1 / 60) } }
      }
    }
  }
  Timer { interval: 700; running: true; onTriggered: sheet.grabToImage(function (shot) { shot.saveToFile(Qt.application.arguments[Qt.application.arguments.length - 1]); console.log("SAVED"); Qt.quit() }) }
}
