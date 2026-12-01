const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const updater = read('live-update.js');

test('version.yml and the page meta agree, starting at 3.1', () => {
  const published = /^version:\s*"([^"]+)"$/m.exec(read('version.yml'))[1];
  const meta = /<meta name="retrac-version" content="([^"]+)">/.exec(html)[1];
  assert.equal(meta, published);
  assert.match(published, /^\d+(\.\d+){0,3}$/);
});

test('the updater loads before every other script, and only once', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map(m => m[0]);
  assert.equal(scripts[0], '<script src="/live-update.js" data-live-update>');
  assert.equal(scripts.filter(tag => tag.includes('data-live-update')).length, 1);
  assert.ok(html.indexOf('src="/live-update.js"') < html.indexOf('rel="stylesheet"'));
});

test('a normal page load has no loading screen; the updater builds its own', () => {
  assert.doesNotMatch(html, /data-update-splash|live-splash/);
  assert.match(updater, /setAttribute\('data-update-splash', ''\)/);
  assert.match(updater, /\.live-splash__fill/);
  assert.match(updater, /linear-gradient\(90deg, #f5c542, #ffe79d\)/, 'the bar is the favicon yellow');
  assert.doesNotMatch(updater, /171, 143, 255|#6442c9|#ab8fff/);
});

test('Check for Updates sits in the footer above the copyright, after the updater and toasts', () => {
  assert.match(html, /<footer class="site-footer">[\s\S]*id="check-updates"[\s\S]*<p>&copy;[\s\S]*<\/footer>/);
  assert.match(html, /<button class="update-check" id="check-updates" type="button" hidden>/);
  assert.ok(html.indexOf('src="/toasts.js"') < html.indexOf('src="/updates.js"'));
  assert.ok(html.indexOf('src="/updates.js"') > html.indexOf('id="check-updates"'));
});

test('page scripts can run twice in one page: no top-level let, const or class', () => {
  const scripts = [...html.matchAll(/<script src="\/([^"]+)"/g)].map(m => m[1]);
  for (const file of scripts) {
    assert.doesNotMatch(read(file), /^(let|const|class)\s/m, file);
  }
  // The live update re-runs scripts with indirect eval; a top-level var must survive that.
  const context = vm.createContext({ URLSearchParams, window: { location: { search: '' } },
    matchMedia: () => ({ matches: false }), document: { documentElement: { setAttribute() {} } } });
  vm.runInContext(read('motion.js'), context);
  vm.runInContext('(0, eval)(source)', Object.assign(context, { source: read('motion.js') }));
  assert.equal(vm.runInContext('motionSettings.matches', context), false);
});

test('set-version rewrites version.yml and the meta together', () => {
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'retrac-version-'));
  fs.mkdirSync(path.join(tmp, 'scripts'));
  fs.copyFileSync(path.join(root, 'scripts/set-version.cjs'), path.join(tmp, 'scripts/set-version.cjs'));
  fs.writeFileSync(path.join(tmp, 'version.yml'), 'version: "3.1"\n');
  fs.writeFileSync(path.join(tmp, 'index.html'), '<meta name="retrac-version" content="3.1">');
  require('node:child_process').execFileSync(process.execPath, [path.join(tmp, 'scripts/set-version.cjs'), '3.2'], { stdio: 'ignore' });
  assert.equal(fs.readFileSync(path.join(tmp, 'version.yml'), 'utf8'), 'version: "3.2"\n');
  assert.equal(fs.readFileSync(path.join(tmp, 'index.html'), 'utf8'), '<meta name="retrac-version" content="3.2">');
  fs.rmSync(tmp, { recursive: true, force: true });
});
