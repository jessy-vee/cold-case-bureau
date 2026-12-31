// Game-wide settings. No story text here: that lives in /cases/*.json.
(() => {
  const CCB = (window.CCB ??= {});

  const TOTAL_CASES = 10;

  // Add an id here once its /cases/<id>.json exists. Also add the file to sw.js.
  const AVAILABLE_CASES = ['case01'];

  const STORAGE_KEY = 'ccb.save';
  const BACKUP_KEY = 'ccb.save.backup';
  const SAVE_APP = 'cold-case-bureau';
  const SAVE_VERSION = 1;

  const PENALTY = { miss: 4, hint: 6, referral: 15, stamp: 5 };

  const RANKS = [
    { min: 90, label: 'Commendation' },
    { min: 70, label: 'Solid work' },
    { min: 45, label: 'Case made' },
    { min: 0, label: 'Barely held up' },
  ];

  Object.assign(CCB, {
    TOTAL_CASES, AVAILABLE_CASES, STORAGE_KEY, BACKUP_KEY, SAVE_APP, SAVE_VERSION, PENALTY, RANKS,
  });
})();
