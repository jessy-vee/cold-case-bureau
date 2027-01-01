// Export and import of the detective save as a .json file.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    getSave, normaliseSave, replaceSave, restoreBackup, ask, el, formatTime, toast, hideToast, cloudExport,
  } = CCB;

  const pad = (n) => String(n).padStart(2, '0');

  function fileName() {
    const d = new Date();
    return `cold-case-save-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
  }

  async function exportSave() {
    const name = fileName();
    const blob = new Blob([JSON.stringify(getSave(), null, 2)], { type: 'application/json' });

    if (await cloudExport(name, blob)) return;

    // Desktop Chrome and Edge: a Save As window that remembers the last folder.
    const desktop = window.matchMedia('(pointer: fine)').matches;
    if (desktop && window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          id: 'ccb-save',
          suggestedName: name,
          types: [{ description: 'Detective save', accept: { 'application/json': ['.json'] } }],
        });
        const stream = await handle.createWritable();
        await stream.write(blob);
        await stream.close();
        toast(`Saved as ${handle.name}`, { tone: 'good' });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
        // Any other failure falls through to a normal download.
      }
    }

    const link = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast(`${name} is in your downloads`, { tone: 'good' });
  }

  function describe(save) {
    const cases = Object.values(save.cases);
    const found = cases.reduce((sum, c) => sum + c.exhibits.length, 0);
    const solved = cases.filter((c) => c.status === 'solved').length;
    const when = save.updatedAt ? formatTime(save.updatedAt) : 'No progress yet';
    return `${when}. ${found} ${found === 1 ? 'exhibit' : 'exhibits'}, ${solved} ${solved === 1 ? 'case' : 'cases'} solved.`;
  }

  async function importSave(file) {
    let next;
    hideToast(); // An old Undo must not be pressed for this new load.
    try {
      let raw;
      try { raw = JSON.parse(await file.text()); } catch { throw new Error('That file could not be read as a save.'); }
      next = normaliseSave(raw);
    } catch (error) {
      toast(error.message, { tone: 'bad' });
      return;
    }

    const current = getSave();
    if (current.updatedAt) {
      const older = next.updatedAt < current.updatedAt;
      const answer = await ask({
        title: older ? 'This save is older than your progress here' : 'Load this save?',
        body: [
          el('dl.compare-saves', {},
            el('dt', {}, 'In the file'), el('dd', {}, describe(next)),
            el('dt', {}, 'On this device'), el('dd', {}, describe(current))),
          el('p', {}, 'Loading the file replaces the progress on this device.'),
        ],
        buttons: [
          { label: 'Keep this device', value: 'keep', primary: older },
          { label: 'Load the file', value: 'load', primary: !older },
        ],
      });
      if (answer !== 'load') return;
    }
    replaceSave(next);
    toast('Save loaded', { tone: 'good', action: { label: 'Undo', run: () => restoreBackup() && toast('Previous progress restored') } });
  }

  Object.assign(CCB, {
    exportSave, importSave,
  });
})();
