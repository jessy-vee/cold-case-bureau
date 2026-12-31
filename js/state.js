// The detective's save. Every change goes through update(), which writes
// localStorage straight away.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    STORAGE_KEY, BACKUP_KEY, SAVE_APP, SAVE_VERSION,
  } = CCB;

  const listeners = new Set();
  let storageWorks = true;

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const strings = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))] : []);
  const stringMap = (v) => (isObject(v)
    ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'string'))
    : {});
  const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

  function blankCase() {
    return {
      status: 'open', // open | solved
      introSeen: false,
      found: [], // finding ids
      tried: [], // wrong pairs, "docA.item|docB.item"
      hinted: [], // finding ids whose hint was bought
      read: [], // document ids
      uvSeen: [], // "docId/photoId" viewed under UV
      stamps: {}, // docId -> verified | disputed
      charge: { suspect: '', slots: {} },
      referrals: 0, // failed charges
      notes: '',
      desks: { left: '@briefing', right: '' },
    };
  }

  function normaliseCase(raw) {
    const base = blankCase();
    if (!isObject(raw)) return base;
    const charge = isObject(raw.charge) ? raw.charge : {};
    const desks = isObject(raw.desks) ? raw.desks : {};
    return {
      status: raw.status === 'solved' ? 'solved' : 'open',
      introSeen: raw.introSeen === true,
      found: strings(raw.found),
      tried: strings(raw.tried),
      hinted: strings(raw.hinted),
      read: strings(raw.read),
      uvSeen: strings(raw.uvSeen),
      stamps: Object.fromEntries(Object.entries(stringMap(raw.stamps)).filter(([, s]) => s === 'verified' || s === 'disputed')),
      charge: { suspect: typeof charge.suspect === 'string' ? charge.suspect : '', slots: stringMap(charge.slots) },
      referrals: count(raw.referrals),
      notes: typeof raw.notes === 'string' ? raw.notes : '',
      desks: {
        left: typeof desks.left === 'string' ? desks.left : base.desks.left,
        right: typeof desks.right === 'string' ? desks.right : base.desks.right,
      },
    };
  }

  // Turns parsed JSON into a valid save, or throws an Error with a readable message.
  function normaliseSave(raw) {
    if (!isObject(raw) || raw.app !== SAVE_APP) throw new Error('That file is not a Cold Case Bureau save.');
    if (!Number.isInteger(raw.version) || raw.version < 1) throw new Error('That save file is damaged.');
    if (raw.version > SAVE_VERSION) throw new Error('That save comes from a newer version of the game. Refresh this page and try again.');
    const cases = isObject(raw.cases) ? raw.cases : {};
    return {
      app: SAVE_APP,
      version: SAVE_VERSION,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
      sound: raw.sound !== false,
      cases: Object.fromEntries(Object.entries(cases)
        .filter(([id]) => /^[a-z0-9-]+$/i.test(id))
        .map(([id, value]) => [id, normaliseCase(value)])),
    };
  }

  const blankSave = () => ({ app: SAVE_APP, version: SAVE_VERSION, updatedAt: '', sound: true, cases: {} });

  function read(key) {
    try {
      const text = localStorage.getItem(key);
      return text ? normaliseSave(JSON.parse(text)) : null;
    } catch {
      return null;
    }
  }

  let save = read(STORAGE_KEY) ?? blankSave();

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
      storageWorks = true;
    } catch {
      storageWorks = false;
    }
  }

  const notify = (reason) => listeners.forEach((fn) => fn(reason));

  const getSave = () => save;
  const canStore = () => storageWorks;
  const onChange = (fn) => { listeners.add(fn); };

  function getCase(id) {
    return save.cases[id] ?? blankCase();
  }

  // `quiet` is for changes that are not progress, such as which page is on the desk.
  function updateCase(id, mutate, { quiet = false } = {}) {
    save.cases[id] ??= blankCase();
    mutate(save.cases[id]);
    if (!quiet) save.updatedAt = new Date().toISOString();
    persist();
    notify('case');
  }

  function resetCase(id) {
    delete save.cases[id];
    save.updatedAt = new Date().toISOString();
    persist();
    notify('replaced');
  }

  function setSoundSetting(on) {
    save.sound = on;
    persist();
  }

  function replaceSave(next) {
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(save)); } catch { /* Undo is best effort. */ }
    save = next;
    persist();
    notify('replaced');
  }

  function restoreBackup() {
    const backup = read(BACKUP_KEY);
    if (!backup) return false;
    replaceSave(backup);
    return true;
  }

  // Another tab saved: take its version so this tab cannot overwrite it with older progress.
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    save = read(STORAGE_KEY) ?? blankSave();
    notify('replaced');
  });

  Object.assign(CCB, {
    blankCase, normaliseSave, getSave, canStore, onChange, getCase, updateCase, resetCase, setSoundSetting, replaceSave, restoreBackup,
  });
})();
