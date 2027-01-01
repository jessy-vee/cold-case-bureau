// Display and sound choices. These belong to the device, not to the save.
(() => {
  const CCB = (window.CCB ??= {});
  const KEY = 'ccb.prefs';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefs = { motion: !calm, sound: true, babble: true, ambience: true, voice: true, buzz: true };
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const key of Object.keys(prefs)) if (typeof stored[key] === 'boolean') prefs[key] = stored[key];
  } catch { /* Defaults are fine. */ }
  const listeners = new Set();
  function applyPrefs() {
    document.body.dataset.motion = prefs.motion ? 'on' : 'off';
    listeners.forEach((fn) => fn(prefs));
  }
  function setPref(key, value) {
    prefs[key] = value;
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* Lasts until the page closes. */ }
    applyPrefs();
  }
  const shake = (pattern) => { if (prefs.buzz && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern); };
  Object.assign(CCB, { prefs, setPref, applyPrefs, shake, onPrefs: (fn) => { listeners.add(fn); } });
})();
