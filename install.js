/* Loaded before the editor: installation remains available if editor setup fails. */
(() => {
  'use strict';
  const button = document.getElementById('install');
  const dialog = document.getElementById('installDialog');
  const action = document.getElementById('installNow');
  const info = document.getElementById('installInfo');
  const steps = document.getElementById('installSteps');
  const standalone = matchMedia('(display-mode: standalone)');
  let pending = null, busy = false, installed = standalone.matches || navigator.standalone === true;

  function update(message) {
    button.textContent = installed ? '✓ Aplikacja zainstalowana' : pending ? '↓ Zainstaluj aplikację' : '↓ Jak zainstalować aplikację';
    button.disabled = busy;
    action.hidden = installed || !pending;
    action.disabled = busy;
    steps.hidden = installed;
    info.textContent = message || (installed ? 'Notatnik MD jest już zainstalowany.' : pending ? 'Instalator jest gotowy. Kliknij „Otwórz instalator” i potwierdź w oknie przeglądarki.' : 'Przeglądarka nie udostępniła przyciskowi instalatora. Możesz zainstalować aplikację z jej menu według instrukcji poniżej.');
  }
  function help(message) { update(message); if (!dialog.open) dialog.showModal(); }
  async function install() {
    if (busy) return;
    if (installed || !pending) { help(); return; }
    const request = pending;
    pending = null; busy = true; update('Oczekiwanie na wybór w oknie przeglądarki…');
    try {
      // prompt() must run directly in the click handler, before any await.
      await request.prompt();
      const choice = await request.userChoice;
      if (choice.outcome === 'accepted') {
        if (dialog.open) dialog.close();
        update('Instalacja została zaakceptowana. Poczekaj na jej zakończenie w przeglądarce.');
      } else help('Instalacja została anulowana. Możesz ponowić ją z menu przeglądarki.');
    } catch (_) { help('Nie udało się otworzyć instalatora. Użyj menu przeglądarki według instrukcji poniżej.'); }
    finally { busy = false; button.disabled = false; action.disabled = false; }
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); pending = event; update();
  });
  window.addEventListener('appinstalled', () => {
    installed = true; pending = null; busy = false; update();
    if (dialog.open) dialog.close();
  });
  standalone.addEventListener('change', () => {
    if (standalone.matches) { installed = true; pending = null; update(); }
  });
  button.onclick = install; action.onclick = install;
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  update();
})();
