const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('sunset.js');
const html = read('index.html');
const css = read('home.css');

// Runs sunset.js against a fake page whose canvas has no 2D context.
function visit(cookie, { blocked = false } = {}) {
  const classes = new Set(), events = {}, writes = [];
  let popupOptions = null, opened = 0;
  const overlay = { hidden: false, classList: { add() {} }, querySelector: () => ({ getContext: () => null }) };
  const dialog = { showModal() {} };
  const document = {
    documentElement: { classList: { add: c => classes.add(c), remove: c => classes.delete(c) } },
    get cookie() { if (blocked) throw new Error('blocked'); return cookie; },
    set cookie(value) { writes.push(value); },
    createElement: () => ({ getContext: () => null }),
    getElementById: id => ({ sunset: overlay, 'sunset-dialog': dialog, 'sunset-close': {} })[id],
    addEventListener(name, callback) { events[name] = callback; },
  };
  vm.runInNewContext(source, {
    document,
    window: { location: { protocol: 'https:' } },
    motionSettings: { matches: true, addEventListener() {} },
    createPopup(_, options) { popupOptions = options; return { open() { opened++; } }; },
    setTimeout: callback => callback(),
    Math, innerWidth: 1280, innerHeight: 800,
  });
  return { classes, events, writes, overlay, close: () => popupOptions.onClose(), opened: () => opened };
}

test('only the old V2 opt-in cookie covers the homepage before it paints', () => {
  for (const cookie of ['', 'retrac_new_look=0', 'other_retrac_new_look=1', 'retrac_new_look=10']) {
    const page = visit(cookie);
    assert.equal(page.classes.size, 0, cookie);
    assert.equal(page.events.DOMContentLoaded, undefined);
  }
  assert.equal(visit('', { blocked: true }).classes.size, 0);
  assert.ok(visit('a=1; retrac_new_look=1').classes.has('sunset-on'));
});

test('the note opens by itself and closing it clears the cookie and reveals the page', () => {
  const page = visit('retrac_new_look=1');
  page.events.DOMContentLoaded();
  assert.equal(page.opened(), 1);
  assert.deepEqual(page.writes, []);
  page.close();
  assert.match(page.writes[0], /^retrac_new_look=0; Path=\/; Max-Age=0; SameSite=Lax; Secure$/);
  assert.equal(page.overlay.hidden, true);
  assert.equal(page.classes.has('sunset-on'), false);
});

test('the homepage loads the sunset check early and carries the note', () => {
  assert.ok(html.indexOf('src="/motion.js"') < html.indexOf('src="/sunset.js"'));
  assert.ok(html.indexOf('src="/sunset.js"') < html.indexOf('<body>'));
  assert.ok(html.indexOf('id="sunset"') < html.indexOf('<header'), 'the starfield covers everything');
  assert.match(html, /<dialog class="license sunset-note" id="sunset-dialog" aria-labelledby="sunset-title">/);
  assert.match(html, /<h2 id="sunset-title">The v2 home page has been sunset<\/h2>/);
  assert.match(html, /Thanks for testing out the v2 home page\. Ultimately, I've decided to not use a 3D home page/);
  assert.match(html, /<p class="sunset-sign">Retrac<\/p>/);
  assert.ok(html.indexOf('src="/popup.js"') < html.indexOf('</body>'));
  assert.match(css, /\.sunset-on \.sunset \{[^}]*position: fixed;[^}]*background: #000;/);
  assert.match(source, /function pixelOut\(\)/);
});

test('the new-look switch is gone everywhere and old homepage URLs forward to /', () => {
  for (const file of ['index.html', 'legacy/v1/index.html', 'legacy/v2/index.html']) {
    assert.doesNotMatch(read(file), /new-look/, file);
  }
  assert.ok(!fs.existsSync(path.join(root, 'new-look.js')));
  for (const file of ['home-v2/index.html', 'home-v3/index.html']) {
    assert.match(read(file), /window\.location\.replace\("\/" \+ window\.location\.search \+ window\.location\.hash\)/, file);
  }
});

test('the legacy homepages load shared files from the site root', () => {
  for (const file of ['legacy/v1/index.html', 'legacy/v2/index.html']) {
    const page = read(file);
    for (const [, src] of page.matchAll(/(?:src|href)="(\/[^"/][^"]*\.(?:js|css|ico|png))"/g)) {
      assert.ok(fs.existsSync(path.join(root, src)), `${file}: ${src}`);
    }
    assert.match(page, /href="\/legacy\/header-controls\.css"/);
  }
});
