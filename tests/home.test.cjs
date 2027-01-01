const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const home = fs.readFileSync(path.join(root, 'home.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'home.css'), 'utf8');
const v2 = fs.readFileSync(path.join(root, 'legacy/v2/index.html'), 'utf8');
const hrefs = source => [...source.matchAll(/<a class="tile" href="([^"]+)"/g)].map(m => m[1]);

test('the homepage lists the V2 projects in order, without the Rickroll or company cards', () => {
  const v2Links = [...v2.matchAll(/data-kind="Featured project"[^>]*>\s*<a href="([^"]+)"/g)].map(m => m[1]);
  // Digital Tug of War and Navigator are new in V3, so they aren't in the V2 list.
  assert.deepEqual(hrefs(html).filter(href => !/tugofwar\.|navigator\./.test(href)), v2Links.filter(href => !href.includes('surprise.')));
  assert.doesNotMatch(html, /surprise\.retrac\.space|Rickroll|retraclabs\.io|Retrac Labs/);
  assert.match(html, /<p class="tagline">cool stuff i've made<\/p>/);
});

test('every tile has a visible name, opens safely and its image exists', () => {
  const tiles = [...html.matchAll(/<a class="tile"([\s\S]*?)<\/a>/g)].map(m => m[1]);
  assert.equal(tiles.length, 6);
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

test('the logo gets the V1 pixel wave on hover, and cards stay plain images', () => {
  assert.match(html, /<h1 class="title"><span class="title-wave" id="title-wave">retrac<span class="dim">\.space<\/span><canvas aria-hidden="true"><\/canvas><\/span><\/h1>/);
  assert.match(home, /const radius = fs \* 0\.72;/);
  assert.match(home, /if \(!wave\.ready \|\| motion\.matches \|\| event\.pointerType === "touch"\) return;/);
  // The HTML title only turns transparent once the canvas copy is drawn.
  assert.match(css, /\.title-wave\.wave-ready, \.title-wave\.wave-ready \.dim \{ color: transparent; \}/);
  assert.doesNotMatch(home, /\.tile|pixel-ready/);
  assert.doesNotMatch(css, /pixel-ready|\.frame canvas/);
});

test('Inter is the page font, Space Grotesk stays on the logo, and the footer credits the MIT License', () => {
  assert.match(html, /family=Inter:wght@[^"&]+&amp;family=Space\+Grotesk:wght@700|family=Inter:wght@[^"&]+&family=Space\+Grotesk:wght@700/);
  assert.match(css, /body \{[^}]*font-family: "Inter"/);
  assert.match(css, /\.title \{[^}]*font-family: "Space Grotesk"/);
  assert.match(html, /<footer class="site-footer">[\s\S]*?<\/button>\s*<p>&copy; Carter Welch, 2026 &mdash; <span id="copyright-year">\d{4}<\/span> under the <a href="https:\/\/github\.com\/retracdev\/space\/blob\/main\/LICENSE"[^>]*>MIT License<\/a><\/p>/);
});

test('the MIT License link opens an animated popup that explains what the license covers', () => {
  const license = fs.readFileSync(path.join(root, 'license.js'), 'utf8');
  assert.match(html, /<a href="https:\/\/github\.com\/retracdev\/space\/blob\/main\/LICENSE" id="license-link"[^>]*aria-haspopup="dialog">MIT License<\/a>/);
  assert.match(html, /<dialog class="license" id="license-dialog" aria-labelledby="license-title">/);
  assert.match(html, /branding, logos, and images are not covered by the MIT License and may not be reused without permission\./);
  assert.match(html, /source code on <a href="https:\/\/github\.com\/retracdev\/space"[^>]*>GitHub<\/a>\./);
  assert.ok(html.indexOf('src="/license.js"') > html.indexOf('id="license-dialog"'));
  assert.match(license, /event\.metaKey \|\| event\.ctrlKey/, 'modified clicks still follow the link');
  assert.match(license, /popup\.open\(link\)/, 'the card grows out of the link');
  const popup = fs.readFileSync(path.join(root, 'popup.js'), 'utf8');
  assert.match(popup, /if \(!motion\.matches\) dialog\.classList\.add\("is-opening"\)/);
  assert.ok(html.indexOf('src="/popup.js"') < html.indexOf('src="/license.js"'));
  assert.match(css, /\.license\.is-opening \{ animation: license-in/);
});

test('Digital Tug of War sits between Reaction Arena and Toptext and links to its site', () => {
  const tile = html.match(/<a class="tile" href="https:\/\/tugofwar\.retrac\.space\/"[\s\S]*?<\/a>/)[0];
  assert.ok(html.indexOf('href="https://reaction.retrac.space/"') < html.indexOf('href="https://tugofwar.retrac.space/"'));
  assert.ok(html.indexOf('href="https://tugofwar.retrac.space/"') < html.indexOf('href="https://toptext.retrac.space/"'));
  assert.match(tile, /<span class="name">Digital Tug of War<\/span>/);
  const image = tile.match(/<img src="([^"]+)"/)[1];
  assert.ok(fs.existsSync(path.join(root, image)), image);
  assert.doesNotMatch(html, /countdown/);
});

test('Navigator is the last card and links to its site', () => {
  assert.equal(hrefs(html).at(-1), 'https://navigator.retrac.space/');
  const tile = html.match(/<a class="tile" href="https:\/\/navigator\.retrac\.space\/"[\s\S]*?<\/a>/)[0];
  assert.match(tile, /src="\/assets\/v3\/navigator\.webp"/);
  assert.match(tile, /<span class="name">Navigator<\/span>/);
});

test('Crowdline sits after Reaction Arena as a coming-soon tile that opens an animated popup', () => {
  const soon = fs.readFileSync(path.join(root, 'soon.js'), 'utf8');
  const tile = html.match(/<button class="tile tile-soon"[\s\S]*?<\/button>/)[0];
  assert.ok(html.indexOf('href="https://reaction.retrac.space/"') < html.indexOf('id="soon-tile"'));
  assert.ok(html.indexOf('id="soon-tile"') < html.indexOf('href="https://tugofwar.retrac.space/"'));
  assert.match(tile, /<span class="name">Crowdline<\/span>/);
  assert.match(tile, /<span class="soon-badge"><svg class="soon-icon[^"]*"[\s\S]*?<\/svg>Coming soon<\/span>/);
  const image = tile.match(/<img src="([^"]+)"/)[1];
  assert.ok(fs.existsSync(path.join(root, image)), image);
  assert.match(html, /<h2 id="soon-title">Coming Soon: Crowdline<\/h2>\s*<p class="soon-tagline"><em>Great minds think alike\. Does yours\?<\/em><\/p>/);
  assert.match(html, /<p><strong>Coming soon\.<\/strong><\/p>\s*<\/div>\s*<\/dialog>/);
  assert.ok(html.indexOf('src="/popup.js"') < html.indexOf('src="/soon.js"'));
  assert.match(soon, /createPopup\(dialog/, 'same animated popup as the license');
  assert.match(css, /\.soon-badge \{[^}]*animation: soon-badge-in/);
});

test('the footer copyright runs from 2026 to the current year', () => {
  const year = { textContent: '' };
  const document = { getElementById: id => (id === 'copyright-year' ? year : null) };
  class FakeDate { getFullYear() { return 2031; } }
  new Function('document', 'Date', fs.readFileSync(path.join(root, 'footer.js'), 'utf8'))(document, FakeDate);
  assert.equal(year.textContent, 2031);
  assert.ok(html.indexOf('src="/footer.js"') > html.indexOf('id="copyright-year"'));
});
