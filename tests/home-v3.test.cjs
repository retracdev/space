const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'home-v3/index.html'), 'utf8');
const home = fs.readFileSync(path.join(root, 'home-v3/home.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'home-v3/home.css'), 'utf8');
const v2 = fs.readFileSync(path.join(root, 'home-v2/index.html'), 'utf8');
const hrefs = source => [...source.matchAll(/<a class="tile" href="([^"]+)"/g)].map(m => m[1]);

test('V3 lists the V2 projects in order, without the Rickroll or company cards', () => {
  const v2Links = [...v2.matchAll(/data-kind="Featured project"[^>]*>\s*<a href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(hrefs(html), v2Links.filter(href => !href.includes('surprise.')));
  assert.doesNotMatch(html, /surprise\.retrac\.space|Rickroll|retraclabs\.io|Retrac Labs/);
  assert.match(html, /<p class="tagline">cool stuff i've made<\/p>/);
});

test('every tile has a visible name, opens safely and its image exists', () => {
  const tiles = [...html.matchAll(/<a class="tile"([\s\S]*?)<\/a>/g)].map(m => m[1]);
  assert.equal(tiles.length, 4);
  for (const tile of tiles) {
    assert.match(tile, /target="_blank" rel="noopener noreferrer"/);
    assert.match(tile, /<span class="name">[^<]+<\/span>/);
    const image = tile.match(/<img src="([^"]+)"/)[1];
    assert.ok(fs.existsSync(path.join(root, image)), image);
  }
});

test('the backdrop reuses the V1 shader', () => {
  assert.match(html, /<canvas id="bgcanvas"><\/canvas>/);
  assert.ok(html.indexOf('src="/motion.js"') < html.indexOf('src="/background.js"'));
});

test('cards use the V1 pixel ripple, and reduced motion skips the animation', () => {
  assert.match(home, /const MAX_PIXEL = 16;/);
  assert.match(home, /const LEVELS = \[10, 6, 4, 2, 1\];/);
  assert.match(home, /motion\.matches\s*\?\s*target/);
  // The real image stays visible until the canvas has something to show.
  assert.match(css, /\.pixel-ready \.frame img \{ visibility: hidden; \}/);
  assert.match(home, /el\.classList\.add\("pixel-ready"\)/);
});
