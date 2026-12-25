// WaterBar: a progress bar filled with living water. https://github.com/yinon-mitin/water-bar
//
// The whole animation lives in this file and knows nothing about QML or the
// browser: the same code runs in WaterBar.qml, in the demo page and in the tests.
//
//   var m = create()                      one per bar
//   step(m, dt, width, report)            move time on by dt seconds
//   settle(m, width, report)              or: no animation, just the right picture
//   paint(ctx, m, width, height, look)    draw it on a 2D canvas context
//
//   report = { stage, progress, speed }
//     stage     "searching"  nothing is known yet
//               "unknown"    downloading, size not known
//               "loading"    downloading, progress is known
//               "paused"     stopped for now (also: waiting in a queue)
//               "done"       finished
//     progress  0..1, read while loading and paused
//     speed     any unit; only its ratio to the best speed so far matters
//   look = { color: {r, g, b}, track: {r, g, b, a}, foam: {r, g, b} }   0..1 each
//
// Reports come in jumps, a few a second at best. Nothing drawn follows them
// directly: the front, the level and the speed are bodies of their own that
// are pulled towards the last report, so no report can make the water jump.

var VERSION = "1.1.0"
var TAU = Math.PI * 2
var BUCKETS = 100      // the speed trace remembers one level per percent
var RECENT = 60        // and the last six seconds while the size is unknown
var MIST = 46          // droplets that rise when the extra water leaves
var SHED_SECONDS = 2   // how long that takes

function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x }
function lerp(a, b, k) { return a + (b - a) * k }
function ease(x) { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2 }
function bell(d, s) { var q = d / s; return q > 4 || q < -4 ? 0 : Math.exp(-q * q / 2) }
function toward(v, to, dt, tau) { return to + (v - to) * Math.exp(-dt / tau) }
function wave(x, length, period, t) { return Math.sin(TAU * (x / length - t / period)) }
function noise(n) { var x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
function number(x, or) { x = Number(x); return isFinite(x) ? x : or }

function create() {
  return {
    seen: false, width: 0, t: 0,
    wind: 0.4, peak: 0,                       // speed as shown, best speed so far
    p: 0, pv: 0, tip: 0, tipv: 0, front: 0,   // progress as shown, edge of the water, where the water ends on average
    turn: 0, calm: 0, rest: 0, full: 0, age: 0, // 0..1: size became known, paused, filled; seconds at rest and since filled
    swells: [], wait: 0, count: 0, last: false,
    trace: [], recent: [], recentAt: 0
  }
}

function clean(r) {
  var stage = r && r.stage
  if (stage !== "searching" && stage !== "loading" && stage !== "paused" && stage !== "done") stage = "unknown"
  return { stage: stage, progress: clamp(number(r && r.progress, 0)), speed: Math.max(0, number(r && r.speed, 0)) }
}

// Positions are pixels, so a bar that changes width takes its water along.
function fit(m, w) {
  if (m.width > 0 && m.width !== w) {
    var k = w / m.width
    m.tip *= k; m.tipv *= k; m.front *= k
    for (var i = 0; i < m.swells.length; i++) m.swells[i].x *= k
  }
  m.width = w
}

// A puddle is there from the first byte: a huge file must not look like nothing at all.
function shown(p, w) { return w * (p + 0.035 * Math.pow(1 - p, 6)) }

function start(m, w, r) {
  m.seen = true
  if (r.stage === "loading" || (r.stage === "paused" && r.progress > 0)) { m.turn = 1; m.p = r.progress; m.tip = shown(m.p, w) }
  if (r.stage === "paused") m.calm = 1
}

function step(m, dt, w, report) {
  if (!(w > 0)) return
  dt = Math.min(0.05, Math.max(0, number(dt, 0)))
  var r = clean(report), i, q
  fit(m, w)
  if (!m.seen) start(m, w, r)
  var sigma = 0.085 * w, paused = r.stage === "paused", done = r.stage === "done"
  var known = r.stage === "loading" || (paused && r.progress > 0)
  m.t += dt

  // Wind: the speed against the best this download has managed.
  // Downloads often open with a burst, so the best is forgotten within the minute.
  m.peak = Math.max(m.peak * Math.exp(-dt / 20), r.speed)
  m.wind = toward(m.wind, r.stage === "searching" ? 0.4 : paused || done || !m.peak ? 0 : clamp(r.speed / m.peak), dt, 0.7)

  // Progress as shown: a spring pulled to the last report, never faster than about a bar a second.
  var goal = done ? 1 : known ? r.progress : m.p, pull = done ? 7 : 5.5
  m.pv += (pull * pull * (goal - m.p) - 2 * pull * m.pv) * dt
  m.pv = Math.max(-1.1, Math.min(1.1, m.pv))
  m.p = clamp(m.p + m.pv * dt)
  if (known || (done && m.turn > 0)) m.turn = Math.min(1, m.turn + dt / SHED_SECONDS)
  m.calm = clamp(m.calm + (paused ? dt / 1.8 : -dt / 1.2))
  m.rest = m.calm > 0 ? m.rest + dt : 0
  var turn = ease(m.turn), rest = ease(m.calm), rate = lerp(0.7, 1.4, m.wind), draining = m.turn > 0 && m.turn < 1
  m.front = shown(m.p, w)
  var end = lerp(w, m.front, turn)
  if (done && (m.turn === 0 || m.p > 0.985)) { m.full = Math.min(1, m.full + dt / 0.7); m.age += dt }
  else if (!done) { m.full = Math.max(0, m.full - dt / 0.5); m.age = 0 }

  // The level remembers the speed: per percent, or over the last seconds while there are no percents.
  if (known && !paused) {
    var bucket = Math.min(BUCKETS, Math.floor(m.p * BUCKETS))
    while (m.trace.length <= bucket) m.trace.push(m.wind)
    m.trace[bucket] = toward(m.trace[bucket], m.wind, dt, 2)
  }
  if (m.turn < 1) for (m.recentAt += dt; m.recentAt >= 0.1; m.recentAt -= 0.1) { m.recent.push(m.wind); if (m.recent.length > RECENT) m.recent.shift() }

  // Swells are bodies with a place and a speed of their own. A pause lets one
  // last one in if none is on its way; it runs from edge to edge until spent.
  if (paused) {
    if (!m.last) for (i = 0; i < m.swells.length; i++) if (m.swells[i].a > 0.4 && !m.swells[i].met) m.last = true
    m.wait = m.last ? Math.max(m.wait, 0.25) : Math.min(m.wait, 0.1)
  } else m.last = false
  if (!done && (m.wait -= dt * rate) <= 0) { m.wait = 2.5; m.swells.push({ x: -3.2 * sigma, dir: 1, a: 1, id: ++m.count % 1000, met: false }) }
  var hit = 0, kept = [], born = []
  for (i = 0; i < m.swells.length; i++) {
    q = m.swells[i]
    q.x += q.dir * w * rate * dt * lerp(q.dir > 0 ? 0.34 + 0.36 * Math.sin(Math.PI * clamp(q.x / Math.max(end, sigma))) : 0.42, 0.5, rest)
    q.a *= Math.exp(-dt * ((q.dir < 0 ? 0.4 * rate * (1 - rest) : 0) + 0.2 * rest))
    // An echo is the mirror image behind the edge: born out of sight, it rolls in as the swell rolls out.
    if (q.dir > 0 && !q.met && !draining && q.x > end - 3 * sigma) {
      q.met = true
      if (q.x < end - 2 * sigma) born.push({ x: 2 * end - q.x, dir: -1, a: lerp(0.7, 0.88, rest) * q.a, id: q.id, met: false })
    }
    if (q.dir < 0 && !q.met && q.x < 3 * sigma) {
      q.met = true
      if (paused) born.push({ x: -q.x, dir: 1, a: 0.88 * q.a, id: q.id, met: false })
    }
    if (q.dir > 0) hit += q.a * bell(q.x - m.front + 0.1 * w, 1.2 * sigma)
    if (q.a > 0.015 && (q.dir > 0 ? q.x < Math.max(end, draining ? w : 0) + 3.2 * sigma : q.x > -3.2 * sigma)) kept.push(q)
  }
  m.swells = kept.concat(born)

  // The edge all but rests between swells; each swell carries it on, and it slips back a little after.
  hit = Math.min(1, hit) * (1 - rest)
  var room = Math.min(1, m.front / (0.15 * w)) * clamp((w - m.front) / (0.12 * w))
  var aim = m.front + w * room * lerp(-0.016, 0.022, hit), lag = (m.front - m.tip) / (0.07 * w)
  if (turn < 0.5) { m.tipv = dt ? (m.front - m.tip) / dt : 0; m.tip = m.front }
  else {
    var haste = m.tip > aim ? 0.9 : 0.15 + 5 * hit * hit + 14 * Math.max(0, lag - 0.35) + 3 * rest + (done ? 6 : 0) + 6 * (1 - room)
    m.tipv = toward(m.tipv, (aim - m.tip) * Math.min(haste, 9), dt, 0.1)
    m.tip = Math.max(0, Math.min(w, m.tip + m.tipv * dt))
  }
}

// The same picture without the motion, for people who switched animations off.
function settle(m, w, report) {
  if (!(w > 0)) return
  var r = clean(report), known = r.stage === "loading" || (r.stage === "paused" && r.progress > 0)
  m.seen = true; m.width = w; m.swells = []; m.trace = []; m.recent = []
  m.wind = 0.4; m.pv = m.tipv = m.rest = 0; m.age = 0
  m.p = r.stage === "done" ? 1 : known ? r.progress : 0
  m.turn = known ? 1 : 0; m.calm = r.stage === "paused" ? 1 : 0; m.full = r.stage === "done" ? 1 : 0
  m.front = m.tip = shown(m.p, w)
}

// True once nothing will move any more, so the host can stop asking for frames.
function idle(m, report) { return clean(report).stage === "done" && m.full >= 1 && m.age > 2 }

// True while the water only breathes, slowly enough that 20 frames a second look the same as 60.
function resting(m, report) { return clean(report).stage === "paused" && m.calm >= 1 && m.rest > 12 }

function read(list, i) { // smooth reading between the entries of a list
  var top = list.length - 1
  if (top < 0) return 0.45
  var sum = 0
  for (var d = -2; d <= 2; d++) {
    var k = Math.max(0, Math.min(top, i + d)), a = Math.floor(k)
    sum += (3 - Math.abs(d)) * lerp(list[a], list[Math.min(a + 1, top)], k - a)
  }
  return sum / 9
}

// Everything about the surface that does not depend on x, worked out once a frame.
function frame(m) {
  var w = m.width, still = 1 - ease(m.calm), free = ease(clamp((w - m.front) / (0.2 * w)) * 0.5 + 0.5) * 2 - 1
  return {
    w: w, sigma: 0.085 * w, turn: ease(m.turn), calm: 1 - still, still: still, full: ease(m.full),
    scale: Math.max(0.5, Math.min(1.5, w / 460)),
    // Low round edge of a drop. At rest and against the end of the bar it gives way to one level up to a short edge.
    tip: m.tip + 26 * clamp((m.tip - (w - 40)) / 40), even: 1 - still * free, body: Math.max(8, Math.min(0.24 * w, 0.7 * m.front)),
    high: 0.5 * lerp(lerp(0.5, 1.2, m.wind), 1.15, 1 - still) * lerp(1, ease(clamp(m.front / (0.4 * w)) * 0.5 + 0.5) * 2 - 1, ease(m.turn)),
    rock: 0.1 * Math.sin(TAU * m.rest / 2.1) * Math.exp(-m.rest / 1.9),
    pool: Math.max(m.front, 0.085 * w)
  }
}

function edge(f, x, more) { // share of the level that stands at x, 0..1
  if (f.turn <= 0) return 1
  var d = f.tip - x + more, y = 0
  if (d > 0) {
    var u = 1 - clamp(d / (22 + more))
    y = Math.sqrt(1 - u * u) * lerp(lerp(0.62, 1, ease(d / f.body)), 1, f.even)
  }
  return lerp(1, y, f.turn)
}

function relief(m, f, x) {
  var old = f.turn < 1 ? read(m.recent, m.recent.length + m.recentAt * 10 - 2 - (1 - x / f.w) * 45) : 0
  var now = f.turn > 0 ? read(m.trace, x / f.w * BUCKETS) : 0
  return 0.45 * (lerp(old, now, f.turn) - 0.45)
}

function level(m, f, x, deep, hill) { // height of the water at x, 0..1
  var share = edge(f, x, deep ? 3 : 0)
  if (share <= 0) return 0
  var s = f.scale, lead = deep ? 26 * s : 0, y = deep ? 0.47 : 0.32
  if (f.still > 0) y += f.still * (0.06 * (deep ? wave(x, 120 * s, 2.2, m.t) : wave(x, 80 * s, 1.5, m.t)) + hill)
  for (var i = 0; i < m.swells.length; i++) {
    var q = m.swells[i]
    y += f.high * q.a * bell(x + lead - q.x, f.sigma * (q.dir < 0 ? 0.75 : 1))
  }
  // At rest the water rocks from end to end, settles, and then only breathes.
  if (f.calm > 0) y += f.calm * (f.rock * Math.cos(Math.PI * clamp(x / f.pool)) + 0.07 * wave(x + 2 * lead, 190 * s, 4.2, m.t) + 0.045 * wave(-x + 2 * lead, 120 * s, 6.1, m.t))
  if (y < 0.06) y = 0.06
  if (y > 0.8) y = 0.8 + 0.2 * (1 - Math.exp(-(y - 0.8) / 0.2)) // a high crest leans against the top instead of being cut flat
  return Math.min(1, lerp(y, 1.05, f.full) * share)
}

// The same frame for shaders/water.frag, as plain lists of four and sixteen numbers.
function uniforms(m, w, h) {
  fit(m, w)
  var f = frame(m), i, k, s = f.scale, t = m.t
  if (!m.hills || f.turn < 1 || m.hillsAt !== Math.floor(t * 10)) { // the relief changes slowly
    m.hillsAt = Math.floor(t * 10); m.hills = []
    for (i = 0; i < 32; i++) m.hills.push(f.still > 0 ? relief(m, f, i / 31 * w) : 0)
  }
  var list = m.swells
  if (list.length > 8) list = list.slice().sort(function (a, b) { return b.a - a.a }).slice(0, 8)
  var swells = []
  for (i = 0; i < 8; i++) { k = list[i]; if (k) swells.push(k.x, k.dir, k.a, k.id); else swells.push(0, 1, 0, 0) }
  return {
    box: [w, h, Math.min(h / 2, 6), Math.min(1, h / 20)], state: [f.turn, f.calm, f.full, f.high],
    front: [f.tip, f.even, f.body, m.turn], more: [f.rock, f.pool, f.sigma, s],
    phase: [t / 1.5 % 1, t / 2.2 % 1, t / 4.2 % 1, t / 6.1 % 1], extra: [m.age, m.tip, 0, 0],
    hills0: m.hills.slice(0, 16), hills1: m.hills.slice(16), swells0: swells.slice(0, 16), swells1: swells.slice(16)
  }
}

// Heights along the bar: { xs, near, deep }. Coarse on open water, fine at the round edge.
function surface(m) {
  var f = frame(m), xs = [], near = [], deep = [], from = f.tip - 26, to = f.tip + 4
  for (var x = 0; ; ) {
    var hill = f.still > 0 ? relief(m, f, x) : 0
    xs.push(x); near.push(level(m, f, x, false, hill)); deep.push(level(m, f, x, true, hill))
    if (x >= f.w || (f.turn >= 1 && x > to)) break
    var next = x + 4
    if (f.turn > 0 && next > from && x < to) next = x < from ? from : x + 1
    x = Math.min(f.w, next)
  }
  return { f: f, xs: xs, near: near, deep: deep }
}

function rgba(c, a) { return "rgba(" + Math.round(c.r * 255) + "," + Math.round(c.g * 255) + "," + Math.round(c.b * 255) + "," + clamp(a).toFixed(3) + ")" }

function body(c, xs, ys, h, color) {
  c.beginPath(); c.moveTo(0, h)
  for (var i = 0; i < xs.length; i++) c.lineTo(xs[i], h - h * ys[i])
  c.lineTo(xs[xs.length - 1], h); c.closePath()
  c.fillStyle = color; c.fill()
}

function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU, false); c.fill() }

// Uses only what both the browser's and QML's 2D contexts have.
function paint(c, m, w, h, look) {
  if (!(w > 0) || !(h > 0)) return
  fit(m, w)
  var s = surface(m), f = s.f, r = Math.min(h / 2, 6), i, j, x, k, g, base = c.globalAlpha
  var foam = look.foam || { r: 1, g: 1, b: 1 }, fine = Math.min(1, h / 20)
  c.save()
  c.beginPath()
  c.moveTo(r, 0); c.arcTo(w, 0, w, h, r); c.arcTo(w, h, 0, h, r); c.arcTo(0, h, 0, 0, r); c.arcTo(0, 0, w, 0, r)
  c.closePath(); c.clip()
  c.fillStyle = rgba(look.track, look.track.a === undefined ? 1 : look.track.a); c.fillRect(0, 0, w, h)
  c.globalAlpha = base * (1 - 0.5 * f.calm)
  body(c, s.xs, s.deep, h, rgba(look.color, 0.38))
  body(c, s.xs, s.near, h, rgba(look.color, 1))

  // Foam rides on every swell that runs forward.
  for (i = 0; i < m.swells.length; i++) {
    var q = m.swells[i], strong = 0.9 * q.a * (1 - f.full), wide = 2 * f.sigma
    if (q.dir < 0 || strong < 0.03 || q.x < -wide || q.x > w + wide) continue
    g = c.createLinearGradient(q.x - wide, 0, q.x + wide, 0)
    for (j = 0; j <= 12; j++) { x = q.x - wide + j / 6 * wide; g.addColorStop(j / 12, rgba(foam, strong * bell(x - q.x - 4, 0.6 * f.sigma) * edge(f, x, 0))) }
    c.strokeStyle = g; c.lineWidth = 1.8 * fine; c.beginPath()
    for (j = 0, k = false; j < s.xs.length; j++) if (Math.abs(s.xs[j] - q.x) <= wide) { x = h - h * s.near[j] + 0.9 * fine; if (k) c.lineTo(s.xs[j], x); else { c.moveTo(s.xs[j], x); k = true } }
    if (k) c.stroke()
    for (j = 0; j < 13; j++) {
      x = q.x + (noise(j + q.id * 13) - 0.55) * 2.4 * f.sigma
      if (x < 1 || x > w - 1) continue
      k = 0.75 * strong * bell(x - q.x, 0.6 * f.sigma) * Math.pow(edge(f, x, 0), 3)
      if (k < 0.03) continue
      c.fillStyle = rgba(foam, k)
      dot(c, x, h - h * level(m, f, x, false, relief(m, f, x)) + (3 + 3 * noise(j * 5 + q.id)) * fine, 0.8 * fine)
    }
  }

  // The size became known: water beyond the progress settles and leaves as mist.
  if (m.turn > 0 && m.turn < 1) for (i = 0; i < MIST; i++) {
    x = w * (i + noise(i)) / MIST; k = (m.turn - 0.45 * noise(i + 50)) / 0.5
    if (x < m.tip + 6 || k <= 0 || k >= 1) continue
    c.fillStyle = rgba(look.color, 0.75 * Math.sin(Math.PI * k))
    dot(c, x + 5 * Math.sin(k * 5 + i), h * 0.72 - h * 0.75 * k, (0.7 + 0.9 * noise(i + 9)) * fine)
  }

  // Full: a glint runs along once.
  if (m.age > 0.6 && m.age < 1.9) {
    x = w * (-0.2 + 1.5 * (m.age - 0.6) / 1.1); g = c.createLinearGradient(x - 0.2 * w, 0, x + 0.2 * w, 0)
    for (j = 0; j <= 12; j++) g.addColorStop(j / 12, rgba(foam, 0.65 * bell(j / 12 - 0.5, 0.125) * (j % 12 ? 1 : 0)))
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  }
  c.restore()
}
