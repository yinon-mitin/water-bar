const assert = require('assert'), test = require('node:test');
const { W, WIDTH, HEIGHT, LOOK, heights, run, hold } = require('./lib.js');
const spy = () => { // knows only the calls that QML's Context2D also has, and refuses bad numbers
  const c = { globalAlpha: 1, calls: 0 };
  const check = name => (...a) => { c.calls++; for (const v of a) if (typeof v === 'number') assert(Number.isFinite(v), `${name}(${a})`); };
  for (const n of ['save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arcTo', 'arc', 'clip', 'fill', 'stroke', 'fillRect', 'clearRect']) c[n] = check(n);
  c.createLinearGradient = (...a) => { check('gradient')(...a); return { addColorStop: (at, color) => { assert(at >= 0 && at <= 1); assert.match(color, /^rgba\(\d+,\d+,\d+,[\d.]+\)$/); } }; };
  return c;
};

for (const c of W.CASES.filter(c => !c.stop)) test(`${c.id}: full within 2 s of the end`, () => {
  let ended, full; run(c, 60, (m, r, k) => { if (r.stage === 'done') ended ??= k; if (m.full >= 1) full ??= k; });
  assert(full - ended < 2, `${(full - ended).toFixed(2)} s`);
});

test('a long download shows its progress to within 2%', () => {
  run(W.CASES.find(c => c.id === 'long'), 60, (m, r) => assert(Math.abs(m.tip / WIDTH - r.progress) < .02));
});
test('a long download never freezes: the edge keeps moving with the swells', () => {
  const seen = []; run(W.CASES.find(c => c.id === 'long'), 60, (m, r, k) => { if (k > 40) seen.push(m.tip); });
  assert(Math.max(...seen) - Math.min(...seen) > 4);
});
test('a burst at the start does not leave the water dull for minutes', () => {
  const m = W.create(); hold(m, 2, { stage: 'loading', progress: .1, speed: 7 }); hold(m, 45, { stage: 'loading', progress: .1, speed: 1 }); assert(m.wind > .8, `${m.wind}`);
});
test('the first bytes of a huge file are visible', () => { const m = W.create(); hold(m, 10, { stage: 'loading', progress: 0, speed: 1 }); assert(m.tip > 10); });
test('the extra water is gone once the progress is known', () => {
  const m = W.create(); hold(m, 5, { stage: 'unknown', speed: 1 }); assert(heights(m).every(y => y > 0));
  hold(m, 3, { stage: 'loading', progress: .2, speed: 1 });
  assert(heights(m).slice(2 * 30).every(y => y === 0));
});
test('at rest the level is even right up to the edge', () => {
  const m = W.create(); hold(m, 20, { stage: 'loading', progress: .5, speed: 1 }); hold(m, 30, { stage: 'paused', progress: .5 });
  const near = heights(m).filter((_, i) => i % 2 === 0).slice(0, Math.floor((m.tip - 26) / 5));
  assert(Math.max(...near) - Math.min(...near) < .25 * HEIGHT, `${Math.max(...near) - Math.min(...near)}`);
});
test('at rest the water still breathes', () => {
  const m = W.create(); hold(m, 60, { stage: 'paused', progress: .5 }); const a = heights(m); hold(m, 1, { stage: 'paused', progress: .5 }); const b = heights(m);
  assert(Math.max(...a.map((y, i) => Math.abs(y - b[i]))) > .5);
});
test('a finished bar goes idle, others do not', () => {
  const m = W.create(), r = { stage: 'done' }; hold(m, 1, { stage: 'loading', progress: .9, speed: 1 }); assert(!W.idle(m, { stage: 'loading' }));
  hold(m, 1, r); assert(!W.idle(m, r)); hold(m, 4, r); assert(W.idle(m, r)); assert(heights(m).every(y => y === HEIGHT));
});
test('water at rest asks for fewer frames, and then moves little enough for it', () => {
  const m = W.create(), r = { stage: 'paused', progress: .5 }; hold(m, 5, { stage: 'loading', progress: .5, speed: 1 }); assert(!W.resting(m, { stage: 'loading' })); hold(m, 2, r); assert(!W.resting(m, r)); hold(m, 20, r); assert(W.resting(m, r));
  for (let k = 0, a = heights(m); k < 200; k++) { W.step(m, .05, WIDTH, r); const b = heights(m); assert(b.every((y, i) => Math.abs(y - a[i]) < .35)); a = b; }
});
test('a new width takes the water along', () => {
  const m = W.create(); hold(m, 20, { stage: 'loading', progress: .5, speed: 1 }); const share = m.tip / WIDTH;
  W.step(m, 1 / 60, 230, { stage: 'loading', progress: .5, speed: 1 }); assert(Math.abs(m.tip / 230 - share) < .01);
});
test('nonsense from the host does no harm', () => {
  const m = W.create(), c = spy();
  for (const r of [undefined, null, {}, { stage: 'loading', progress: NaN, speed: NaN }, { stage: 'loading', progress: -4, speed: -1 }, { stage: 'loading', progress: 9, speed: Infinity }, { stage: 'x' }, { stage: 'loading', progress: '0.5', speed: '7' }])
    for (const dt of [1 / 60, 0, -1, NaN, 1e9]) for (const w of [WIDTH, 0, -5, NaN, 3]) { W.step(m, dt, w, r); W.paint(c, m, w, HEIGHT, LOOK); W.settle(W.create(), w, r); }
  hold(m, 5, { stage: 'loading', progress: .5, speed: 1 }); assert(Math.abs(m.tip / WIDTH - .5) < .05);
});
test('hours of running do not pile anything up', () => {
  const m = W.create(); for (let k = 0; k < 3 * 3600 * 20; k++) W.step(m, .05, WIDTH, { stage: k % 2000 < 300 ? 'paused' : k < 9000 ? 'unknown' : 'loading', progress: k / 3e5, speed: 5 });
  assert(m.swells.length < 14, `${m.swells.length} swells`); assert(m.trace.length <= 101); assert(m.recent.length <= 60);
});
test('without animation the picture is right at once', () => {
  const m = W.create(); W.settle(m, WIDTH, { stage: 'loading', progress: .5 }); assert(Math.abs(m.tip / WIDTH - .5) < .01); assert.equal(m.swells.length, 0);
  W.settle(m, WIDTH, { stage: 'done' }); assert(heights(m).every(y => y === HEIGHT));
});
test('the shader gets sound numbers in every download', () => {
  const sizes = { box: 4, state: 4, front: 4, more: 4, phase: 4, extra: 4, hills0: 16, hills1: 16, swells0: 16, swells1: 16 };
  for (const c of W.CASES) run(c, 30, m => { const u = W.uniforms(m, WIDTH, HEIGHT); for (const k in sizes) assert(u[k].length === sizes[k] && Array.from(u[k]).every(Number.isFinite), k); });
});
test('painting uses only calls that QML has too, with sound numbers', () => {
  for (const c of W.CASES) { const ctx = spy(); let n = 0; run(c, 30, m => { for (const h of [5, 20, 40]) W.paint(ctx, m, WIDTH, h, LOOK); n += 3; }); assert(ctx.calls / n < 900, `${c.id}: ${ctx.calls / n} calls a frame`); assert.equal(ctx.globalAlpha > 0, true); }
});
