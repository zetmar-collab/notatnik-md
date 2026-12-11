const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function setup() {
  const handlers = {}, elements = {};
  for (const id of ['install','installDialog','installNow','installInfo','installSteps','close']) elements[id] = { hidden:false, disabled:false, textContent:'' };
  const dialog = elements.installDialog;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  dialog.querySelector = () => elements.close;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../install.js'), 'utf8'), {
    document: { getElementById: id => elements[id] },
    window: { addEventListener: (name, fn) => { handlers[name] = fn; } },
    navigator: {}, matchMedia: () => ({ matches: false, addEventListener() {} })
  });
  function offer(prompt, outcome = 'dismissed') {
    let prevented = false;
    handlers.beforeinstallprompt({ preventDefault() { prevented = true; }, prompt, userChoice: Promise.resolve({ outcome }) });
    assert.equal(prevented, true);
  }
  return { elements, handlers, offer };
}

test('installer arriving after opening help becomes available without reloading', async () => {
  const { elements: e, offer } = setup();
  assert.match(e.install.textContent, /Jak zainstalować/);
  await e.install.onclick();
  assert.equal(e.installDialog.open, true);
  let calls = 0;
  offer(async () => { calls++; });
  assert.equal(e.installNow.hidden, false);
  await e.installNow.onclick();
  assert.equal(calls, 1);
  assert.match(e.installInfo.textContent, /anulowana/);
  await e.install.onclick();
  assert.equal(calls, 1, 'a consumed browser prompt must never be reused');
});

test('rejected installer restores usable help and buttons', async () => {
  const { elements: e, offer } = setup();
  offer(async () => { throw Error('unavailable'); });
  await e.install.onclick();
  assert.equal(e.install.disabled, false);
  assert.equal(e.installDialog.open, true);
  assert.match(e.installInfo.textContent, /Nie udało/);
  assert.equal(e.installNow.hidden, true);
});

test('accepted prompt is not reported as a completed installation', async () => {
  const { elements: e, offer, handlers } = setup();
  offer(async () => {}, 'accepted');
  await e.install.onclick();
  assert.doesNotMatch(e.install.textContent, /zainstalowana/);
  handlers.appinstalled();
  assert.match(e.install.textContent, /zainstalowana/);
  assert.equal(e.installSteps.hidden, true);
});
