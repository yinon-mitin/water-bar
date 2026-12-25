// The demo is the site's front page: GitHub Pages serves the repository's root.
const assert = require('assert'), fs = require('fs'), path = require('path'), test = require('node:test');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('the front page is the demo, and every script it loads is there', () => {
  const src = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(src, ['water.js', 'tests/cases.js']);
  for (const s of src) assert(fs.existsSync(path.join(root, s)), s);
});

test('the old address leads to the front page', () => assert.match(read('demo/index.html'), /http-equiv="refresh" content="0; ?url=\.\.\/"/));

test('nothing links to the old address', () => {
  for (const f of ['README.md', 'README.ru.md', 'docs/development.md', 'skills/water-bar/SKILL.md']) assert.doesNotMatch(read(f), /demo\//, f);
});
