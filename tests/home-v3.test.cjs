const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'home-v3/index.html'), 'utf8');
const v2 = fs.readFileSync(path.join(root, 'home-v2/index.html'), 'utf8');
const hrefs = source => [...source.matchAll(/<a class="tile" href="([^"]+)"/g)].map(m => m[1]);
const fileFor = url => path.join(root, url.replace(/#.*$/, ''));

test('V3 lists the V2 projects in order, without the company card yet', () => {
  const v2Links = [...v2.matchAll(/data-kind="Featured project"[^>]*>\s*<a href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(hrefs(html), v2Links);
  assert.doesNotMatch(html, /retraclabs\.io|Retrac Labs/);
});

test('every tile has a visible name, opens safely and its media exists', () => {
  const tiles = [...html.matchAll(/<a class="tile"([\s\S]*?)<\/a>/g)].map(m => m[1]);
  assert.equal(tiles.length, 5);
  for (const tile of tiles) {
    assert.match(tile, /target="_blank" rel="noopener noreferrer"/);
    assert.match(tile, /<span class="name">[^<]+<\/span>/);
    const media = tile.match(/<(?:img|video) src="([^"]+)"/)[1];
    assert.ok(fs.existsSync(fileFor(media)), media);
  }
});

test('the backdrop reuses the V1 shader and videos respect reduced motion', () => {
  assert.match(html, /<canvas id="bgcanvas"><\/canvas>/);
  assert.ok(html.indexOf('src="/motion.js"') < html.indexOf('src="/background.js"'));
  assert.doesNotMatch(html, /\sautoplay[\s>=]/, 'home.js starts videos only when motion is allowed');
  const home = fs.readFileSync(path.join(root, 'home-v3/home.js'), 'utf8');
  assert.match(home, /motion\.matches \|\| document\.hidden\) video\.pause\(\)/);
});
