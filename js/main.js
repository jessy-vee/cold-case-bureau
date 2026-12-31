// Start-up, navigation and the top bar.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    AVAILABLE_CASES, renderBoard, loadCase, exportSave, importSave, canStore, getSave, onChange, closeWorkstation, openWorkstation, el, fill, formatTime, toast, getCase, updateCase, playIntro, stopIntro, buildScene, prefs, setPref, applyPrefs, cloudReady, online,
  } = CCB;

  const root = document.getElementById('app');
  const saveStatus = document.getElementById('save-status');

  let visit = 0;
  async function route() {
    visit += 1;
    const mine = visit;
    const id = location.hash.slice(1);
    stopIntro();
    const overlay = document.getElementById('overlay');
    if (overlay.open) overlay.close();
    try {
      if (AVAILABLE_CASES.includes(id)) {
        const file = await loadCase(id);
        if (mine !== visit) return;
        const fresh = !getCase(id).introSeen;
        if (fresh) {
          // The desk is built underneath while the intro plays over it.
          const intro = playIntro(file, () => updateCase(id, (c) => { c.introSeen = true; }, { quiet: true }));
          openWorkstation(root, file);
          await intro;
        } else openWorkstation(root, file);
        document.title = `${file.title} | Cold Case Bureau`;
      } else {
        closeWorkstation();
        document.title = 'Cold Case Bureau';
        await renderBoard(root);
      }
    } catch (error) {
      console.error(error);
      root.replaceChildren(el('div.paper.notice-paper', {},
        el('h1', {}, 'This file would not open'),
        el('p', {}, error.message),
        el('button.btn.on-paper', { type: 'button', onclick: () => location.reload() }, 'Try again')));
    }
  }

  function drawSaveStatus() {
    const { updatedAt } = getSave();
    saveStatus.classList.toggle('is-bad', !canStore());
    if (!canStore()) saveStatus.textContent = 'This browser is not saving. Export before you leave.';
    else saveStatus.textContent = updatedAt ? `Auto-saved ${formatTime(updatedAt)}` : '';
  }

  document.getElementById('home-btn').addEventListener('click', () => {
    if (location.hash) location.hash = '';
    else route();
  });
  document.getElementById('export-btn').addEventListener('click', () => {
    exportSave().catch(() => toast('The save could not be exported.', { tone: 'bad' }));
  });
  const picker = document.getElementById('import-file');
  document.getElementById('import-btn').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const [file] = picker.files;
    picker.value = ''; // Lets the same file be picked twice in a row.
    if (file) await importSave(file);
  });

  let started = false;
  window.addEventListener('hashchange', () => { if (started) route(); });
  onChange((reason) => {
    drawSaveStatus();
    if (reason === 'replaced' && started) route();
  });

  buildScene();
  applyPrefs();
  drawSaveStatus();
  cloudReady.then(() => { started = true; route(); });

  // Room and sound settings.
  const settings = document.getElementById('settings');
  const CHOICES = [
    ['desk', 'Detective desk', 'Off shows a plain, faster view.'],
    ['motion', 'Movement', 'Rain, camera drift, stamps and sliding pages.'],
    ['sound', 'Sound effects', 'Stamps, paper and typewriter.'],
    ['ambience', 'Rain sound', 'Quiet rain while you work.'],
    ['voice', 'Voice in the intro', 'Plays the briefing recordings.'],
  ];
  function drawSettings() {
    fill(settings, CHOICES.map(([key, label, hint]) => el('label.setting', {},
      el('input', { type: 'checkbox', checked: prefs[key], onchange: (event) => setPref(key, event.target.checked) }),
      el('span', {}, el('b', {}, label), el('small', {}, hint)))));
  }
  settings.addEventListener('toggle', (event) => { if (event.newState === 'open') drawSettings(); });

  // Web address only: a double-clicked page has no service worker or install.
  if (location.protocol.startsWith('http') && !online) {
    document.head.append(el('link', { rel: 'manifest', href: 'manifest.json' }));
  }
  if (location.protocol.startsWith('http') && !online && 'serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch((error) => console.warn('Offline mode is unavailable:', error));
  }
})();
