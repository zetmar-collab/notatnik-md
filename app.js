/* Local documents only. No document text is sent to a server. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.EditorCore;
  const KEY = 'notatnik-md-library-v1';
  const START = '# Miejsce na Twój pomysł\n\nKażda dobra historia zaczyna się od **pierwszego zdania**. Zapisz myśl, uporządkuj plan albo po prostu zacznij pisać.\n\n## Dzisiaj chcę…\n\n- [ ] Zapisać dobry pomysł\n- [ ] Przygotować plan na jutro\n- [ ] Zrobić miejsce na coś nowego\n\n> Nie musisz mieć gotowej odpowiedzi. Czasem wystarczy dobra notatka.\n\n## Wszystko pod ręką\n\nUżyj przycisków nad tekstem albo pisz w Markdown. Podgląd po prawej zmienia się na żywo.\n\n| Skrót | Działanie |\n| --- | --- |\n| Ctrl + B | Pogrubienie |\n| Ctrl + S | Pobierz plik |\n| Ctrl + O | Otwórz plik |\n\nSzkice zostają **na tym urządzeniu**. Pobierz plik, aby zachować własną kopię.\n';
  const editor = $('editor');
  let docs = [], active, persistent = true, previewTimer, deferredInstall, toastTimer, revision = '', remoteConflict = false;
  const makeDoc = (name = 'Bez tytułu.md', text = '', type = C.typeFor(name)) => ({ id: crypto.randomUUID(), name: C.filename(name, type), text, type, updated: Date.now() });
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (stored) {
      if (!Array.isArray(stored.docs) || !stored.docs.every(C.validDoc)) throw Error('Niepoprawna biblioteka');
      docs = stored.docs; active = stored.active; revision = stored.revision || '';
    }
  } catch (error) {
    persistent = false;
    toast('Nie można odczytać szkiców. Pobieraj pliki, aby zachować zmiany.', true);
  }
  if (!docs.length) { const doc = makeDoc('Powitanie.md', START); docs.push(doc); active = doc.id; }
  if (!docs.some(d => d.id === active)) active = docs[0].id;
  function current() { return docs.find(d => d.id === active); }
  function toast(message, lasting = false) { clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false; if (!lasting) toastTimer = setTimeout(() => $('toast').hidden = true, 4500); }
  function persist() {
    if (remoteConflict) { $('saveStatus').textContent = 'Zmiana w innym oknie. Pobierz swoje pliki.'; return false; }
    if (!persistent) { $('saveStatus').textContent = 'Brak zapisu szkicu. Pobierz plik.'; return false; }
    try {
      const disk = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (disk && disk.revision !== revision) { conflict(); return false; }
      const nextRevision = crypto.randomUUID();
      localStorage.setItem(KEY, JSON.stringify({ docs, active, revision: nextRevision }));
      revision = nextRevision;
      $('saveStatus').textContent = 'Zapisano na urządzeniu';
      return true;
    } catch (error) {
      $('saveStatus').textContent = 'Nie zapisano szkicu. Pobierz plik.';
      toast('Pamięć przeglądarki jest niedostępna lub pełna. Pobierz plik, aby zachować tekst.', true);
      return false;
    }
  }
  function conflict() {
    remoteConflict = true;
    $('saveStatus').textContent = 'Zmiana w innym oknie. Pobierz swoje pliki.';
    toast('Biblioteka zmieniła się w innym oknie. Ten szkic pozostaje tutaj. Pobierz swoje pliki przed odświeżeniem.', true);
  }
  window.addEventListener('storage', e => { if (e.key === KEY) conflict(); });
  function drawList() {
    const list = $('documents'); list.replaceChildren();
    const query = $('docSearch').value.toLocaleLowerCase('pl');
    const filtered = docs.filter(d => d.name.toLocaleLowerCase('pl').includes(query)).sort((a, b) => b.updated - a.updated);
    $('docCount').textContent = docs.length;
    for (const doc of filtered) {
      const button = document.createElement('button'); button.className = doc.id === active ? 'active' : '';
      button.setAttribute('aria-current', doc.id === active ? 'true' : 'false');
      const title = document.createElement('span'); title.className = 'doc-name'; title.textContent = doc.name;
      const meta = document.createElement('span'); meta.className = 'doc-meta'; meta.textContent = `${doc.type.toUpperCase()} · ${new Date(doc.updated).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })}`;
      button.append(title, meta); button.onclick = () => selectDoc(doc.id); list.append(button);
    }
    if (!filtered.length) { const p = document.createElement('p'); p.textContent = 'Nie znaleziono dokumentu.'; p.className = 'small'; list.append(p); }
  }
  function selectDoc(id) { active = id; loadDoc(); persist(); closeSidebar(); }
  function loadDoc() {
    const doc = current(); editor.value = doc.text; $('filename').value = doc.name; $('filetype').value = doc.type;
    $('extension').textContent = '.' + doc.type;
    document.title = `${doc.name} · Notatnik MD`;
    document.querySelectorAll('[data-format]').forEach(b => b.disabled = doc.type === 'txt');
    drawList(); render(); updateStats(); countMatches();
  }
  // Strict allowlist: document HTML cannot introduce scripts, styles, forms or remote media.
  const SANITIZE = {
    ALLOWED_TAGS: ['p','br','hr','h1','h2','h3','h4','h5','h6','strong','em','del','s','ul','ol','li','blockquote','pre','code','a','table','thead','tbody','tr','th','td','input'],
    ALLOWED_ATTR: ['href','title','type','checked','disabled','start','align'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false
  };
  marked.use({ gfm: true, renderer: { image(token) { return `<em>Obraz: ${String(token.text || 'bez opisu').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</em>`; } } });
  function render() {
    clearTimeout(previewTimer);
    const doc = current(), preview = $('preview');
    if (doc.type === 'txt') { const pre = document.createElement('pre'); pre.className = 'plain'; pre.textContent = doc.text; preview.replaceChildren(pre); }
    else {
      preview.innerHTML = DOMPurify.sanitize(marked.parse(doc.text.replace(/^\uFEFF/, '')), SANITIZE);
      preview.querySelectorAll('a').forEach(a => {
        const href = a.getAttribute('href') || '';
        if (!/^(https?:\/\/|mailto:|#)/i.test(href)) a.removeAttribute('href');
        else if (!href.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      });
      preview.querySelectorAll('input').forEach(input => { if (input.type !== 'checkbox') input.remove(); else input.disabled = true; });
    }
  }
  function updateStats() { const s = C.stats(editor.value); $('stats').textContent = `${C.countLabel(s.words, ['słowo','słowa','słów'])} · ${C.countLabel(s.characters, ['znak','znaki','znaków'])} · ${C.countLabel(s.lines, ['wiersz','wiersze','wierszy'])}`; }
  function changed() {
    const doc = current(); doc.text = editor.value; doc.updated = Date.now();
    persist(); updateStats(); countMatches(); clearTimeout(previewTimer); previewTimer = setTimeout(render, 150);
  }
  editor.addEventListener('input', changed);
  $('filename').addEventListener('change', () => {
    const doc = current(); const name = $('filename').value;
    if (/\.(md|markdown|txt)$/i.test(name)) doc.type = C.typeFor(name);
    doc.name = C.filename(name, doc.type); doc.updated = Date.now(); persist();
    // Keep the editor's undo history intact on rename.
    $('filename').value = doc.name; $('filetype').value = doc.type; $('extension').textContent = '.' + doc.type;
    document.querySelectorAll('[data-format]').forEach(b => b.disabled = doc.type === 'txt');
    document.title = `${doc.name} · Notatnik MD`; drawList(); render();
  });
  $('filetype').onchange = () => { const doc = current(); doc.type = $('filetype').value; doc.name = C.filename(doc.name, doc.type); $('filename').value = doc.name; $('filename').dispatchEvent(new Event('change')); };
  $('newDoc').onclick = () => { const doc = makeDoc(); docs.push(doc); active = doc.id; loadDoc(); persist(); closeSidebar(); editor.focus(); };
  $('docSearch').oninput = drawList;
  $('openFile').onclick = () => $('fileInput').click();
  $('fileInput').onchange = async () => {
    const files = Array.from($('fileInput').files); $('fileInput').value = '';
    let imported = 0;
    for (const file of files) {
      if (!/\.(md|markdown|txt)$/i.test(file.name)) { toast(`Plik ${file.name}: wybierz MD lub TXT.`); continue; }
      if (file.size > C.MAX_BYTES) { toast(`Plik ${file.name} przekracza limit 2 MB.`); continue; }
      try {
        const buffer = await file.arrayBuffer();
        const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer).replace(/\r\n?/g, '\n');
        const doc = makeDoc(file.name, text); docs.push(doc); active = doc.id; imported++;
      } catch (error) { toast(`Nie można otworzyć ${file.name}. Zapisz go w kodowaniu UTF-8.`); }
    }
    if (imported) { loadDoc(); persist(); closeSidebar(); }
  };
  function download(type = current().type) {
    const doc = current(), blob = new Blob([doc.text], { type: type === 'txt' ? 'text/plain;charset=utf-8' : 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = C.filename(doc.name, type); a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast('Plik przekazany do pobrania. Sprawdź pobrane pliki.');
  }
  $('download').onclick = () => download(); $('exportMd').onclick = () => download('md'); $('exportTxt').onclick = () => download('txt');
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(editor.value); toast('Skopiowano tekst źródłowy.'); } catch (_) { editor.focus(); editor.select(); toast('Zaznaczono tekst. Użyj Kopiuj lub Ctrl+C.'); } };
  $('duplicate').onclick = () => { const source = current(); const doc = makeDoc(source.name.replace(/\.(md|txt)$/i, ' — kopia.$1'), source.text, source.type); docs.push(doc); active = doc.id; loadDoc(); persist(); };
  $('deleteDoc').onclick = () => { $('deleteName').textContent = current().name; $('deleteDialog').showModal(); };
  $('confirmDelete').onclick = () => { docs = docs.filter(d => d.id !== active); if (!docs.length) docs.push(makeDoc()); active = docs[0].id; loadDoc(); persist(); $('deleteDialog').close(); };
  $('more').onclick = () => { $('moreMenu').hidden = !$('moreMenu').hidden; $('more').setAttribute('aria-expanded', String(!$('moreMenu').hidden)); };
  document.addEventListener('click', e => { if (!e.target.closest('#more') && !e.target.closest('#moreMenu')) { $('moreMenu').hidden = true; $('more').setAttribute('aria-expanded', 'false'); } });
  $('moreMenu').addEventListener('click', () => { $('moreMenu').hidden = true; $('more').setAttribute('aria-expanded', 'false'); });
  function insert(text, start, end, selectStart, selectEnd) {
    editor.focus(); editor.setSelectionRange(start, end);
    // Browser editing command preserves native Undo, including typed text.
    if (!document.execCommand('insertText', false, text)) { editor.setRangeText(text, start, end, 'end'); changed(); }
    editor.setSelectionRange(selectStart ?? start + text.length, selectEnd ?? selectStart ?? start + text.length);
  }
  function format(kind) {
    if (current().type === 'txt') return;
    const start = editor.selectionStart, end = editor.selectionEnd, selected = editor.value.slice(start, end);
    const wrappers = { bold: ['**','**','pogrubiony tekst'], italic: ['*','*','kursywa'], strike: ['~~','~~','przekreślony tekst'], code: ['`','`','kod'], link: ['[','](https://example.com)','opis linku'] };
    if (wrappers[kind]) { const [before, after, fallback] = wrappers[kind], text = selected || fallback; insert(before + text + after, start, end, start + before.length, start + before.length + text.length); }
    else {
      const lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
      const prefix = { heading: '# ', list: '- ', task: '- [ ] ', quote: '> ' }[kind];
      const text = editor.value.slice(lineStart, end).split('\n').map(line => prefix + line).join('\n');
      insert(text, lineStart, end);
    }
  }
  document.querySelectorAll('[data-format]').forEach(button => { button.addEventListener('mousedown', e => e.preventDefault()); button.onclick = () => format(button.dataset.format); });
  function setView(view) { $('workspace').dataset.view = view; document.querySelectorAll('[data-view]').forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.view === view)); }); }
  document.querySelectorAll('button[data-view]').forEach(b => b.onclick = () => setView(b.dataset.view));
  if (matchMedia('(max-width:700px)').matches) setView('edit');
  function countMatches() { const n = C.matches(editor.value, $('findText').value).length; $('matchCount').textContent = `${n} wyników`; }
  function findNext() {
    const positions = C.matches(editor.value, $('findText').value); if (!positions.length) { toast('Brak wyników. Wyszukiwanie rozróżnia wielkość liter.'); return; }
    const at = positions.find(i => i >= editor.selectionEnd) ?? positions[0];
    if ($('workspace').dataset.view === 'preview') setView('edit');
    editor.focus(); editor.setSelectionRange(at, at + $('findText').value.length);
    // Scroll a textarea's selected match into view on long documents.
    const precedingLines = editor.value.slice(0, at).split('\n').length - 1;
    editor.scrollTop = Math.max(0, precedingLines * parseFloat(getComputedStyle(editor).lineHeight) - editor.clientHeight / 2);
  }
  function openFind() { $('findBar').hidden = false; $('findText').focus(); countMatches(); }
  $('findToggle').onclick = () => { if ($('findBar').hidden) openFind(); else $('findBar').hidden = true; };
  $('findText').oninput = countMatches; $('findNext').onclick = findNext;
  $('findText').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); findNext(); } };
  $('findClose').onclick = () => { $('findBar').hidden = true; editor.focus(); };
  $('replaceOne').onclick = () => {
    const query = $('findText').value; if (!query) return;
    if (editor.value.slice(editor.selectionStart, editor.selectionEnd) !== query) findNext();
    if (editor.value.slice(editor.selectionStart, editor.selectionEnd) === query) insert($('replaceText').value, editor.selectionStart, editor.selectionEnd);
  };
  $('replaceAll').onclick = () => { const query = $('findText').value; if (!query) return; const count = C.matches(editor.value, query).length; if (!count) return; insert(editor.value.split(query).join($('replaceText').value), 0, editor.value.length); toast(`Zamieniono wystąpienia: ${count}.`); };
  const mobileQuery = matchMedia('(max-width:700px)');
  function closeSidebar() { document.body.classList.remove('sidebar-open'); $('sidebar').inert = mobileQuery.matches; $('scrim').hidden = true; $('menu').setAttribute('aria-expanded', 'false'); }
  $('menu').onclick = () => { document.body.classList.add('sidebar-open'); $('sidebar').inert = false; $('scrim').hidden = false; $('menu').setAttribute('aria-expanded', 'true'); }; $('scrim').onclick = closeSidebar;
  mobileQuery.addEventListener('change', closeSidebar); closeSidebar();
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSidebar(); $('moreMenu').hidden = true; $('more').setAttribute('aria-expanded', 'false'); }
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.altKey || e.shiftKey) return;
    const key = e.key.toLowerCase();
    if (key === 's') { e.preventDefault(); download(); }
    if (key === 'o') { e.preventDefault(); $('fileInput').click(); }
    if (key === 'f') { e.preventDefault(); openFind(); }
    if (e.target === editor && ['b','i'].includes(key)) { e.preventDefault(); format(key === 'b' ? 'bold' : 'italic'); }
  });
  $('help').onclick = () => $('helpDialog').showModal();
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).close());
  let theme = 'light'; try { theme = localStorage.getItem('notatnik-theme') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'); } catch (_) {}
  document.body.classList.toggle('dark', theme === 'dark');
  $('theme').onclick = () => { const dark = document.body.classList.toggle('dark'); try { localStorage.setItem('notatnik-theme', dark ? 'dark' : 'light'); } catch (_) {} };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  $('install').onclick = async () => {
    if (deferredInstall) { try { await deferredInstall.prompt(); const choice = await deferredInstall.userChoice; if (choice.outcome === 'accepted') toast('Zaakceptowano instalację.'); deferredInstall = null; } catch (_) { deferredInstall = null; installationHelp(); } }
    else installationHelp();
  };
  function installationHelp() {
    const apple = /iPad|iPhone|iPod/.test(navigator.userAgent);
    $('installInfo').textContent = matchMedia('(display-mode:standalone)').matches ? 'Aplikacja jest już otwarta w osobnym oknie.' : apple ? 'W Safari wybierz Udostępnij, a następnie „Do ekranu początkowego”.' : 'W Chrome lub Edge otwórz menu przeglądarki i znajdź opcję instalacji strony jako aplikacji. Na komputerze sprawdź też ikonę instalacji po prawej stronie paska adresu. Dostępność opcji zależy od przeglądarki.';
    $('installDialog').showModal();
  }
  window.addEventListener('appinstalled', () => { deferredInstall = null; $('install').textContent = '✓ Aplikacja zainstalowana'; });
  window.addEventListener('beforeunload', e => { if (remoteConflict || !persistent || $('saveStatus').textContent.startsWith('Nie zapisano')) { e.preventDefault(); e.returnValue = ''; } });
  function connection(ready = false) { $('connection').textContent = navigator.onLine ? (ready ? '● Gotowy do pracy offline' : '● Praca na urządzeniu') : '● Tryb offline'; }
  window.addEventListener('online', () => connection(!!navigator.serviceWorker?.controller)); window.addEventListener('offline', () => connection());
  loadDoc(); persist(); connection();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => connection(true)).catch(() => { $('connection').textContent = 'Offline niedostępne. Odśwież online.'; });
})();
