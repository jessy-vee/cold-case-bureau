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

  const LISTS = ['docs', 'spots', 'exhibits', 'flags', 'heard', 'hold', 'decided', 'reacts', 'visited', 'cards', 'nudged', 'read', 'seen', 'queue', 'uv', 'later', 'web'];
  const NUMBERS = { day: 1, qi: 0, ti: 0, beat: 0, trust: 5, money: 20, hours: 0, seed: 1, unread: 0, refused: 0, retries: 0, believed: 0 };

  function blankCase() {
    return {
      status: 'open', // open | solved
      introSeen: false,
      phase: 'brief', // brief | day | evening | night | over
      ...NUMBERS,
      ...Object.fromEntries(LISTS.map((k) => [k, []])),
      stamps: {}, // claim or theory id -> yes | no | hold
      jobs: {}, // job id -> { left }
      feed: [], // the phone: { from, text, img, me }
      calls: [], // waiting to ring: { from, lines }
      morning: '', // this morning, as text, for starting the day again
      result: null, // how it ended
    };
  }

  function normaliseCase(raw) {
    const base = blankCase();
    if (!isObject(raw)) return base;
    const out = { ...base, status: raw.status === 'solved' ? 'solved' : 'open', introSeen: raw.introSeen === true };
    if (['brief', 'day', 'evening', 'night', 'over'].includes(raw.phase)) out.phase = raw.phase;
    for (const k of Object.keys(NUMBERS)) if (Number.isFinite(raw[k])) out[k] = Math.floor(raw[k]);
    out.day = Math.min(5, Math.max(1, out.day));
    for (const k of LISTS) out[k] = k === 'queue' && Array.isArray(raw.queue) ? raw.queue.filter((x) => typeof x === 'string') : strings(raw[k]);
    out.stamps = stringMap(raw.stamps);
    if (isObject(raw.jobs)) out.jobs = Object.fromEntries(Object.entries(raw.jobs).filter(([, v]) => isObject(v) && Number.isFinite(v.left)).map(([k, v]) => [k, { left: v.left }]));
    const text = (v) => (typeof v === 'string' ? v : '');
    if (Array.isArray(raw.feed)) out.feed = raw.feed.filter(isObject).slice(-120).map((m) => ({ from: text(m.from), text: text(m.text), img: text(m.img), me: m.me === true }));
    if (Array.isArray(raw.calls)) out.calls = raw.calls.filter(isObject).map((c) => ({ from: text(c.from), lines: strings(c.lines) }));
    out.morning = text(raw.morning);
    if (isObject(raw.result)) out.result = { kind: text(raw.result.kind), person: text(raw.result.person), pieces: strings(raw.result.pieces), airtight: raw.result.airtight === true };
    return out;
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
      cases: raw.version < 2 ? {} : Object.fromEntries(Object.entries(cases)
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
