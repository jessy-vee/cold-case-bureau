// Three things in the office that only show what you already have: your notes
// (held, approved, thrown out), the evidence shelf and the board of people.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, createSheet, face, picture, thumb, allLines, sourceOf, playSound, has } = CCB;
  const WORD = { yes: 'APPROVED', no: 'REJECTED', hold: 'ON HOLD' };

  // host: { file, state(), who(id), held(id), reopen(id), bring(id), openSource(ref), court(person) }
  function createRecords(root, host) {
    const { file } = host; const byId = (list, id) => list.find((x) => x.id === id);

    /* ---------- Notes ---------- */
    const notes = createSheet(root, 'notes', 'Your notes'); let tab = 'hold';
    function entries() {
      const s = host.state(); const out = [];
      for (const [id, v] of Object.entries(s.stamps)) {
        if (!['yes', 'no', 'hold'].includes(v)) continue;
        if (id.startsWith('tip:')) { const t = byId(file.tips, id.slice(4)); if (t) out.push({ v, who: t.name, look: t.look, kind: 'Tip', text: t.lines.map((l) => l.text).join(' ') }); continue; }
        const visit = file.visits.find((x) => id.startsWith(`${x.id}.`));
        if (visit) { out.push({ v, who: file.people[visit.person].name, look: file.people[visit.person].look, kind: { yes: 'You believed', no: 'You doubted', hold: 'You were not sure' }[v], text: visit.claims.find((c) => `${visit.id}.${c.id}` === id)?.text ?? '', ref: id }); continue; }
        if (v === 'hold' && !s.hold.includes(id)) continue;
        const t = host.held(id); if (t) out.push({ v, who: host.who(t.who).name, look: host.who(t.who).look, kind: 'Theory', text: t.text, open: v === 'hold' ? id : null });
      }
      return out.reverse();
    }
    function drawNotes() {
      const all = entries();
      fill(notes.extra, el('div.seg', { role: 'tablist' }, [['hold', 'On hold'], ['yes', 'Approved'], ['no', 'Thrown out']].map(([id, label]) => { const n = all.filter((e) => e.v === id).length; return el('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), onclick: () => { tab = id; playSound('paper'); drawNotes(); } }, label, n ? ` ${n}` : ''); })));
      const list = all.filter((e) => e.v === tab);
      const empty = { hold: 'Nothing is waiting for you.', yes: 'You have not approved anything yet.', no: 'You have not thrown anything out yet.' }[tab];
      fill(notes.body, el('div.pages', {}, list.length ? list.map((e) => el('article.note-page', {}, face(e.look, { alt: '' }), el('div', {}, el('small', {}, `${e.who}. ${e.kind}`), el('p', {}, e.text),
        e.open ? el('button.btn.is-hot', { type: 'button', onclick: () => { notes.close(); host.reopen(e.open); } }, 'Decide now') : null), el(`i.mark.${e.v}`, {}, e.ref ? { yes: 'BELIEVED', no: 'DOUBTED', hold: 'ON HOLD' }[e.v] : WORD[e.v]))) : el('p.quiet', {}, empty)));
    }

    /* ---------- Evidence shelf ---------- */
    const shelf = createSheet(root, 'shelf', 'Evidence'); let open = '';
    function drawShelf() {
      const s = host.state(); const items = s.exhibits.map((id) => byId(file.exhibits, id)).filter(Boolean);
      const left = file.exhibits.length - items.length;
      const about = (x) => { const ids = [...new Set([...Object.keys(x.w ?? {}), ...(x.clears ?? [])])].filter((id) => has(file, s, `met:${id}`)); return ids.length === 1 ? ids[0] : null; };
      const art = (x) => { const a = x.art && x.art.startsWith('print:') ? thumb(file.people[x.art.slice(6)].print) : x.art ? picture(file.id, x.art, '') : about(x) ? face(file.people[about(x)].look, { alt: '', bg: '#3f5550' }) : el('i.no-art', { 'aria-hidden': 'true' }, '▤'); return a; };
      const rows = []; const per = shelf.body.clientWidth > 760 ? 5 : shelf.body.clientWidth > 480 ? 3 : 2;
      for (let i = 0; i < Math.max(items.length, per); i += per) rows.push(items.slice(i, i + per));
      const own = allLines(file, s);
      const detail = (x) => { const refs = x.pairs.flatMap(([a, b]) => [a.find((r) => own[r]), b.find((r) => own[r])]).filter(Boolean); return el('article.tagged', {}, el('div.tagged-art', {}, art(x)), el('div', {}, el('b', {}, x.title), el('p', {}, x.text), el('small', {}, 'Comes from'), [...new Set(refs)].slice(0, 2).map((r) => el('button.clip', { type: 'button', onclick: () => { shelf.close(); host.openSource(r); } }, el('b', {}, sourceOf(file, r)), el('span', {}, own[r]))))); };
      fill(shelf.body, el('p.quiet', {}, items.length ? 'Everything you have proven. Tap a bag to read its label. These are what you take to the prosecutor.' : 'The shelf is empty. Put two things from your case file together. When they prove something, it goes in a bag and comes here.'),
        rows.map((row) => [el('div.plank', { style: `--per:${per}` }, row.map((x) => el(`button.bag${x.big ? '.is-big' : ''}`, { type: 'button', 'aria-pressed': String(open === x.id), onclick: () => { open = open === x.id ? '' : x.id; playSound('paper'); const at = shelf.body.scrollTop; drawShelf(); shelf.body.scrollTop = at; } }, el('span.bag-art', {}, art(x)), el('b', {}, x.title)))), row.some((x) => x.id === open) ? detail(byId(file.exhibits, open)) : null]),
        items.length && left ? el('p.quiet', {}, `${items.length} ${items.length === 1 ? 'bag' : 'bags'} so far. There is more out there.`) : null);
    }

    /* ---------- The board ---------- */
    const board = createSheet(root, 'board', 'The board'); let pinned = '';
    const KIND = { motive: 'Why', opportunity: 'Chance', physical: 'Touched it' };
    function drawBoard() {
      const s = host.state(); const known = Object.entries(file.people).filter(([id]) => has(file, s, `met:${id}`));
      const proven = s.exhibits.map((id) => byId(file.exhibits, id)).filter(Boolean); const cleared = new Set(proven.flatMap((x) => x.clears ?? []));
      const pin = (id, p, cls = '') => el(`button.pin${cls}`, { type: 'button', style: `--tilt:${(CCB.hash(id) % 7) - 3}deg`, 'aria-pressed': String(pinned === id), onclick: () => { pinned = pinned === id ? '' : id; playSound('paper'); drawBoard(); } }, el('i.tack'), face(p.look, { alt: '', bg: '#56685f' }), el('b', {}, p.name), cleared.has(id) ? el('em', {}, 'CLEARED') : null);
      let card = null;
      if (pinned) {
        const p = file.people[pinned];
        const on = proven.filter((x) => x.w?.[pinned] || x.clears?.includes(pinned));
        const said = file.visits.filter((v) => v.person === pinned).flatMap((v) => v.claims.filter((c) => s.heard.includes(`${v.id}.${c.id}`)).map((c) => [c.text, s.stamps[`${v.id}.${c.id}`]]));
        card = el('article.dossier', {}, el('div.dossier-head', {}, face(p.look, { alt: '', bg: '#56685f' }), el('div', {}, el('b', {}, p.name), el('small', {}, p.role), (p.stats ?? []).map((t) => el('small', {}, t)))),
          el('h4', {}, 'What you have on them'), on.length ? on.map((x) => el('p.fact', {}, el('i', {}, x.clears?.includes(pinned) ? 'Clears them' : Object.keys(x.w[pinned]).map((k) => KIND[k]).join(', ')), x.title)) : el('p.quiet', {}, 'Nothing proven yet.'),
          said.length ? [el('h4', {}, 'What they told you'), said.map(([t, st]) => el('p.fact.is-said', {}, st ? el(`i.${st}`, {}, { yes: 'Believed', no: 'Doubted', hold: 'Not sure' }[st] ?? '') : null, `"${t}"`))] : null,
          el('div.dossier-acts', {}, host.canBring(pinned) ? el('button.btn', { type: 'button', onclick: () => { host.bring(pinned); board.close(); } }, 'Bring them in') : null, el('button.btn.is-hot', { type: 'button', onclick: () => { board.close(); host.court(pinned); } }, 'Charge them')));
      }
      fill(board.body, el('div.cork', {}, el('div.pin.is-victim', {}, el('i.tack'), face(file.victim.look, { alt: '', bg: '#56685f' }), el('b', {}, file.victim.name), el('small', {}, file.victim.detail)), el('div.pins', {}, known.map(([id, p]) => pin(id, p)))), card);
      if (card) card.scrollIntoView({ block: 'nearest' });
    }

    const openAnd = (sheet, draw) => (done) => { sheet.open(done); draw(); };
    return {
      notes: openAnd(notes, drawNotes), shelf: openAnd(shelf, () => { open = ''; drawShelf(); }), board: openAnd(board, () => { pinned = ''; drawBoard(); }),
      holding: () => entries().filter((e) => e.open).length, closeAll() { notes.close(); shelf.close(); board.close(); },
    };
  }
  Object.assign(CCB, { createRecords });
})();
