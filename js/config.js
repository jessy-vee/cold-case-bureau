// Game-wide settings. No story text here: that lives in /cases/*.json.
(() => {
  const CCB = (window.CCB ??= {});
  Object.assign(CCB, {
    TOTAL_CASES: 10,
    AVAILABLE_CASES: ['case01', 'case02', 'case03'], // Add an id once its /cases/<id>.json exists. Also add the file to sw.js.
    STORAGE_KEY: 'ccb.save',
    BACKUP_KEY: 'ccb.save.backup',
    SAVE_APP: 'cold-case-bureau',
    SAVE_VERSION: 2, // 2: the rebuilt game. Progress from version 1 does not fit it and starts fresh.
    TRUST: 5, // Five refusals, bad approvals or wrong flags and the day is lost.
    PATIENCE: 3, // Wrong papers put in front of one person before they walk out.
    JOB_BEATS: 2, // Visitors (or evening hours) an order takes.
    PAY: { visitor: 12, day: 30, home: 25, hour: 25, nudge: 10 },
  });
})();
