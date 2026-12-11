const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Notatnik installed beside Pracownia has its own identity on GitHub Pages', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const href = html.match(/rel="manifest" href="([^"]+)"/)[1];
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', href), 'utf8'));
  const legacy = JSON.parse(fs.readFileSync(path.join(__dirname, '../manifest.webmanifest'), 'utf8'));
  assert.deepEqual(manifest, legacy, 'older page versions must also receive the corrected identity');
  const manifestUrl = new URL(href, 'https://zetmar-collab.github.io/notatnik-md/').href;
  const start = new URL(manifest.start_url, manifestUrl);
  // The manifest spec resolves id against the start URL ORIGIN, not its directory.
  const id = new URL(manifest.id, start.origin + '/');
  assert.equal(id.href, 'https://zetmar-collab.github.io/notatnik-md/');
  assert.notEqual(id.href, 'https://zetmar-collab.github.io/');
  assert.notEqual(id.href, 'https://zetmar-collab.github.io/pracownia-promptow/');
  assert.equal(start.pathname, '/notatnik-md/');
  assert.equal(new URL(manifest.scope, manifestUrl).pathname, '/notatnik-md/');
});
