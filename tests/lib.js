// Shared by the tests, which node runs side by side, one process a file.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), test = require('node:test');
const load = (...files) => { const box = vm.createContext({ Math, Number, isFinite }); for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), box, { filename: f }); return box; };
const W = load('../water.js', 'cases.js'), WIDTH = 460, HEIGHT = 20;
const LOOK = { color: { r: .1, g: .4, b: .7 }, track: { r: 0, g: 0, b: 0, a: .2 }, foam: { r: 1, g: 1, b: 1 } };

// Heights in px on a fixed grid, both layers.
function heights(m) {
  const f = W.frame(m), out = [];
  for (let x = 0; x <= WIDTH; x += 5) { const hill = W.relief(m, f, x); out.push(HEIGHT * W.level(m, f, x, false, hill), HEIGHT * W.level(m, f, x, true, hill)); }
  return out;
}
function run(c, fps, each) {
  const m = W.create(), next = W.play(c);
  for (let k = 0; k < 300; k += 1 / fps) { const r = next(1 / fps); W.step(m, 1 / fps, WIDTH, r); each && each(m, r, k); if (r.over) break; }
  return m;
}
const hold = (m, seconds, r, w = WIDTH) => { for (let k = 0; k < seconds * 60; k++) W.step(m, 1 / 60, w, r); };

// Plays every download at one frame rate and fails if the water moves or changes speed abruptly.
const smooth = fps => { for (const c of W.CASES) test(`${c.id} at ${fps} fps: no jumps`, () => {
  const s = 60 / fps; let before, speed, tip, tipSpeed;
  run(c, fps, (m, r, k) => {
    const now = heights(m), at = `${c.id} @${k.toFixed(2)}s`;
    assert(now.every(Number.isFinite) && Number.isFinite(m.tip), at);
    if (before) {
      const v = now.map((y, i) => y - before[i]), lo = Math.min(tip, m.tip) - 34, hi = Math.max(tip, m.tip) + 34;
      v.forEach((d, i) => { // the round edge is nearly upright, so it is judged by its own motion below
        const x = (i >> 1) * 5; if (m.turn > 0 && m.p < .999 && x > lo && x < hi) return;
        assert(Math.abs(d) < 2 * s, `${at}: surface moved ${d.toFixed(2)} px at x=${x}`);
        if (speed) assert(Math.abs(d - speed[i]) < .8 * Math.max(1, s * s * 1.2), `${at}: surface jerked ${(d - speed[i]).toFixed(2)} px at x=${x}`);
      });
      speed = v;
      if (m.turn >= 1) {
        const t = m.tip - tip; assert(Math.abs(t) < 2.6 * s, `${at}: edge moved ${t.toFixed(2)} px`);
        if (tipSpeed !== undefined) assert(Math.abs(t - tipSpeed) < .3 * Math.max(1, s * s), `${at}: edge jerked ${(t - tipSpeed).toFixed(2)} px`);
        tipSpeed = t;
      }
    }
    before = now; tip = m.tip;
  });
}); };

module.exports = { W, WIDTH, HEIGHT, LOOK, heights, run, hold, smooth };
