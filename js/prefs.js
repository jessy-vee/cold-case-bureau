// Display and sound choices. These belong to the device, not to the save, so
// a phone can stay on the clean view while the PC keeps the full desk.
(() => {
  const CCB = (window.CCB ??= {});
  const KEY = 'ccb.prefs';
  const small = window.matchMedia('(max-width: 899px)').matches;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const prefs = { desk: !small, motion: !calm, sound: true, ambience: true, voice: true };
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const key of Object.keys(prefs)) if (typeof stored[key] === 'boolean') prefs[key] = stored[key];
  } catch { /* Defaults are fine. */ }

  const listeners = new Set();
  function applyPrefs() {
    document.body.dataset.view = prefs.desk ? 'desk' : 'clean';
    document.body.dataset.motion = prefs.motion ? 'on' : 'off';
    listeners.forEach((fn) => fn(prefs));
  }
  function setPref(key, value) {
    prefs[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* Lasts until the page closes. */ }
    applyPrefs();
  }
  Object.assign(CCB, { prefs, setPref, applyPrefs, onPrefs: (fn) => { listeners.add(fn); } });
})();
