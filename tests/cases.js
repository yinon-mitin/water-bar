// Made-up downloads, used by the tests and by the demo page. Sizes in MB, speeds in MB/s.
// every = seconds between reports, as a real downloader does not report every frame.
function wobble(k, base) { return base * (0.75 + 0.2 * Math.sin(k * 0.9) + 0.1 * Math.sin(k * 2.3 + 1)) }
function dice(n) { var x = Math.sin(n * 91.7 + 1.3) * 24634.6345; return x - Math.floor(x) }

var CASES = [
  { id: "tiny", name: "Tiny file", note: "300 KB in 0.2 s: there are no percents at all.", look: 0.9, unknown: 0.2, size: 0.3, speed: function () { return 1.5 } },
  { id: "quick", name: "Quick file", note: "12 MB in a second, a handful of reports.", look: 0.8, unknown: 0.3, size: 12, speed: function () { return 12 } },
  { id: "small", name: "Small video", note: "60 MB in about 5 seconds.", look: 1.5, unknown: 0.8, size: 60, speed: function (k) { return wobble(k, 15) } },
  { id: "medium", name: "Ordinary video", note: "400 MB in half a minute, paused halfway.", look: 2, unknown: 2, size: 400, speed: function (k) { return wobble(k, 17) }, pause: [16, 23] },
  { id: "long", name: "Long download", note: "40 GB, more than an hour, from 37% on.", from: 0.37, size: 40000, speed: function (k) { return wobble(k * 0.6, 11) }, stop: 60 },
  { id: "start", name: "Start of a long one", note: "The same 40 GB from nothing.", look: 2, unknown: 2, size: 40000, speed: function (k) { return wobble(k * 0.6, 11) }, stop: 45 },
  { id: "network", name: "Bad network", note: "A report every 1.5 s, wild speed, no connection from second 12 to 18.", from: 0.1, size: 300, every: 1.5, speed: function (k) { return k > 12 && k < 18 ? 0 : 14 * (0.25 + dice(Math.floor(k / 1.5))) } },
  { id: "growing", name: "Size corrected", note: "The size was understated and grows twice, so progress falls back.", look: 1.2, unknown: 0.8, size: 200, speed: function (k) { return wobble(k, 14) }, sizeAt: function (b) { return b < 60 ? 110 : b < 110 ? 150 : 200 } }
]

// play(case) returns next(dt), which gives the report a bar would hold at that moment.
function play(c) {
  var k = 0, bytes = (c.from || 0) * c.size, next = 0, end = -1, last = null
  var look = c.look || 0, unknown = look + (c.unknown || 0)
  return function (dt) {
    k += dt
    var paused = !!c.pause && k >= c.pause[0] && k < c.pause[1]
    if (k >= look && !paused && end < 0) { bytes = Math.min(c.size, bytes + c.speed(k) * dt); if (bytes >= c.size) end = k }
    var stage = k < look ? "searching" : end >= 0 ? "done" : paused ? "paused" : k < unknown ? "unknown" : "loading"
    if (!last || k >= next || stage !== last.stage) {
      next = k + (c.every || 0.25)
      last = { stage: stage, progress: Math.min(1, bytes / (c.sizeAt ? c.sizeAt(bytes) : c.size)), speed: stage === "unknown" || stage === "loading" ? c.speed(k) : 0 }
    }
    last.over = (end >= 0 && k > end + 3) || (!!c.stop && k > c.stop)
    return last
  }
}
