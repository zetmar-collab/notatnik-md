const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');
test('download names preserve Polish letters and normalize extensions', () => {
  assert.equal(C.filename('Zażółć.markdown', 'txt'), 'Zażółć.txt');
  assert.equal(C.filename('plan.txt', 'md'), 'plan.md');
});
test('download names cannot introduce paths or control characters', () => {
  assert.equal(C.filename('a/b\\c\u0000.md', 'md'), 'a-b-c-.md');
  assert.equal(C.filename('', 'md'), 'Bez tytułu.md');
});
test('word count handles empty text, newlines and Polish text', () => {
  assert.deepEqual(C.stats(''), { words: 0, characters: 0, lines: 1 });
  assert.deepEqual(C.stats('Zażółć gęślą\njaźń'), { words: 3, characters: 17, lines: 2 });
});
test('character count treats emoji as one code point', () => assert.equal(C.stats('a🙂').characters, 2));
test('literal search does not interpret regular expressions', () => {
  assert.deepEqual(C.matches('a.*b a.*b', '.*'), [1,6]);
  assert.deepEqual(C.matches('aaaa', 'aa'), [0,2]);
  assert.deepEqual(C.matches('abc', ''), []);
});
test('search respects exact case and does not change text positions', () => {
  assert.deepEqual(C.matches('Ala ala Ala', 'Ala'), [0,8]);
  assert.deepEqual(C.matches('İa test', 'test'), [3]);
});
test('invalid saved documents are rejected without overwriting storage', () => {
  assert.equal(C.validDoc({ id:'1', name:'x.md', text:'tekst', type:'md', updated:1 }), true);
  assert.equal(C.validDoc({ id:'1', name:'x.md', text:42, type:'md', updated:1 }), false);
  assert.equal(C.validDoc({ id:'1', name:'x.md', text:'x', type:'html', updated:1 }), false);
});
test('file type identifies TXT regardless of extension case', () => {
  assert.equal(C.typeFor('PLIK.TXT'), 'txt');
  assert.equal(C.typeFor('notatka.markdown'), 'md');
});
test('offline asset list exists and stays inside app scope', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  const list = Function('return ' + sw.match(/const ASSETS = (\[[^;]+\]);/)[1])();
  for (const asset of list) {
    assert.ok(asset.startsWith('./'));
    assert.ok(fs.existsSync(path.join(__dirname, '..', asset)));
  }
});
