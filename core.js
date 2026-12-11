(function (root) {
  'use strict';
  const MAX_BYTES = 2 * 1024 * 1024;
  function filename(name, type) {
    const clean = String(name || 'Bez tytułu').replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').trim().replace(/[. ]+$/, '') || 'Bez tytułu';
    const base = clean.replace(/\.(md|markdown|txt)$/i, '');
    return base.slice(0, 110) + '.' + (type === 'txt' ? 'txt' : 'md');
  }
  function typeFor(name) { return /\.txt$/i.test(name) ? 'txt' : 'md'; }
  function countLabel(n, forms) { return `${n.toLocaleString('pl')} ${forms[n === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2]}`; }
  function stats(text) {
    return { words: (text.trim().match(/\S+/gu) || []).length, characters: Array.from(text).length, lines: text.split('\n').length };
  }
  function matches(text, query) {
    if (!query) return [];
    const result = [];
    let at = 0;
    while ((at = text.indexOf(query, at)) !== -1) { result.push(at); at += query.length; }
    return result;
  }
  function validDoc(doc) { return doc && typeof doc.id === 'string' && typeof doc.name === 'string' && typeof doc.text === 'string' && ['md', 'txt'].includes(doc.type) && typeof doc.updated === 'number'; }
  const api = { MAX_BYTES, filename, typeFor, countLabel, stats, matches, validDoc };
  if (typeof module !== 'undefined') module.exports = api;
  else root.EditorCore = api;
})(globalThis);
