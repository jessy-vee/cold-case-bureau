// Only used by the private online copy of the game on claude.ai, where one
// link is played on several devices. Keeps the save in the player's own private
// storage there, so progress follows them. Everywhere else this does nothing.
(() => {
  const CCB = (window.CCB ??= {});
  const { getSave, normaliseSave, replaceSave, onChange, toast } = CCB;
  const online = typeof window.claude?.use === 'function';
  const patience = (ms) => new Promise((resolve) => { setTimeout(resolve, ms, null); });

  let doc = null; // set once the stored save has really been read
  let stored = ''; // the last save known to be online
  let writing = false; let timer = 0;

  // Takes the online save if it is newer than this device's.
  async function pull(place, quiet) {
    const snap = await place.get();
    if (!snap.exists) return !snap.metadata?.fromCache;
    const text = snap.data().save;
    if (text !== stored) {
      stored = text;
      const save = normaliseSave(JSON.parse(text));
      if (save.updatedAt > getSave().updatedAt) {
        replaceSave(save);
        if (!quiet) toast('Progress from your other device is loaded.');
      }
    }
    return !snap.metadata?.fromCache;
  }

  async function push() {
    clearTimeout(timer);
    if (!doc || writing) return;
    const save = getSave(); const text = JSON.stringify(save);
    if (text === stored || !Object.keys(save.cases).length) return;
    writing = true;
    try { await doc.set({ save: text }); stored = text; } catch (error) { console.warn('Online save failed, will try again:', error); }
    writing = false;
    if (JSON.stringify(getSave()) !== text) later();
  }
  function later() { clearTimeout(timer); timer = setTimeout(push, 1200); }

  async function connect() {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = await user?.id();
    if (!db || !id) return;
    const place = db.collection(`data/users/${id}`).doc('save');
    if (!await pull(place, true)) { setTimeout(() => connect().catch(() => {}), 15000); return; }
    doc = place;
    onChange(later);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) push(); else if (!writing) pull(place, false).catch(() => {});
    });
    later();
  }

  // Resolves when the game may start: at once, or after a short wait for the online save.
  const cloudReady = online ? Promise.race([connect().catch((error) => console.warn('Online save is unavailable:', error)), patience(4000)]) : Promise.resolve();

  // Browsers' own downloads are blocked there. Resolves with true when it dealt with the export.
  async function cloudExport(filename, data) {
    if (!online) return false;
    const downloads = await window.claude.use('downloads');
    if (!downloads) { toast('This view cannot save files.', { tone: 'bad' }); return true; }
    try { await downloads.save({ filename, data }); toast('Save exported', { tone: 'good' }); } catch (error) {
      if (error.code !== 'declined') toast('This view cannot save files. Try the link in a browser.', { tone: 'bad' });
    }
    return true;
  }

  Object.assign(CCB, { cloudReady, cloudExport, online });
})();
