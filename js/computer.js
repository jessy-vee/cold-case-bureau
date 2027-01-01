// The office computer: type anything you have read and see what the town knows.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, createSheet, has, isOpen, allLines, sourceOf, playSound, prefs, nap } = CCB;
  const clean = (t) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(the|a|mr|mrs|ms|sgt)\b/g, ' ').replace(/\s+/g, ' ').trim();

  // Everything the player has read or heard so far, as one text. The screen only offers words that are in it.
  const readText = (file, s) => [...Object.values(allLines(file, s)), ...file.docs.filter((d) => s.docs.includes(d.id)).map((d) => `${d.title} ${d.ref ?? ''}`), ...Object.entries(file.people).filter(([id]) => has(file, s, `met:${id}`)).map(([, p]) => p.name), ...(file.tips ?? []).filter((t) => s.seen.includes(`tip:${t.id}`)).map((t) => [t.name, ...t.lines.map((l) => l.text)].join(' '))].join(' \n ');
  function offered(file, s) { const all = clean(readText(file, s)); return file.web.filter((w) => !s.web.includes(w.id) && isOpen(file, s, w.needs) && (w.tip ? s.seen.includes(`tip:${w.tip}`) : all.includes(clean(w.term)))); }

  // host: { file, state(), update(fn), addDocs(ids), openPaper(id) }
  function createComputer(root, host) {
    const { file } = host; const words = file.computer; const sheet = createSheet(root, 'computer', words.title);
    const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': 'Search', maxlength: '40' });
    const out = el('div.crt-out', { 'aria-live': 'polite' }); const chips = el('div.crt-chips');
    const form = el('form.crt-form', { onsubmit: (e) => { e.preventDefault(); run(input.value); } }, el('span', {}, '>'), input, el('button', { type: 'submit' }, 'SEARCH'));
    fill(sheet.body, el('div.crt', {}, el('p.crt-hint', {}, words.hint), form, chips, out));
    let turn = 0;

    function drawChips() { const s = host.state(); const list = offered(file, s).slice(0, 12); fill(chips, list.length ? el('small', {}, 'You have read these words:') : null, list.map((w) => el('button', { type: 'button', onclick: () => { input.value = w.term; run(w.term); } }, w.term))); }
    async function run(text) {
      const q = clean(text); if (q.length < 2) return; input.blur(); const mine = turn += 1; playSound('boot');
      const s = host.state();
      const names = (w) => [w.term, w.title.split(':').at(-1), ...(w.also ?? [])].map(clean);
      const hits = file.web.filter((w) => names(w).some((n) => n === q || (q.length > 2 && (` ${n} `.includes(` ${q} `) || ` ${q} `.includes(` ${n} `)))) && isOpen(file, s, w.needs) && (!w.tip || s.seen.includes(`tip:${w.tip}`)));
      fill(out, el('p.crt-wait', {}, `Looking for "${text.trim()}"`)); if (prefs.motion) await nap(620); if (mine !== turn) return;
      const own = Object.entries(allLines(file, s)).filter(([ref, t]) => !ref.startsWith('web-') && clean(t).includes(q)).slice(0, 6);
      const cards = [];
      for (const w of hits) {
        if (w.day > s.day) { cards.push(el('article', {}, el('h4', {}, w.title), el('p.crt-wait', {}, w.wait))); continue; }
        const fresh = !host.state().web.includes(w.id);
        if (fresh) { host.update((c) => c.web.push(w.id)); if (w.docs) host.addDocs(w.docs); }
        cards.push(el(`article${fresh ? '.is-new' : ''}`, {}, el('h4', {}, w.title), el('small', {}, w.src), w.lines.map((l) => el('p', {}, l.text)), (w.docs ?? []).map((d) => el('button', { type: 'button', onclick: () => { sheet.close(); host.openPaper(d); } }, `Printed. Open "${file.docs.find((x) => x.id === d).title}"`))));
      }
      if (cards.length) playSound('good'); else playSound('bad');
      fill(out, cards.length ? cards : el('p.crt-wait', {}, words.none[q.length % words.none.length]), own.length ? [el('h5', {}, words.file), own.map(([ref, t]) => el('p.crt-own', {}, el('b', {}, sourceOf(file, ref)), t))] : null);
      drawChips(); host.onFound?.();
    }
    function open(done) { fill(out); input.value = ''; drawChips(); sheet.open(done); playSound('boot'); if (window.matchMedia('(pointer: fine)').matches) input.focus(); }
    return { open, close: sheet.close, get shown() { return sheet.shown; } };
  }
  Object.assign(CCB, { createComputer, offeredSearches: offered });
})();
