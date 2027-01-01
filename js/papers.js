// The case file: every paper as something you can read, point at and put next
// to another one. On a wide screen the papers lie on the desk and can be moved.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, face, picture, thumb, createPlayer, stopPlayback, allLines, lineText, sourceOf, playSound } = CCB;
  const wide = window.matchMedia('(min-width: 900px)');
  const ICONS = { report: '▤', tape: '◉', table: '▦', phone: '▯', photo: '▣', prints: '◍', said: '❝', scene: '⌖', proof: '★' };

  // host: { file, state(), update(fn), combine(a, b), onClose() }
  function createDesk(host) {
    const { file } = host;
    const list = el('div.drawer'); const top = el('div.desk-top'); const tray = el('div.tray');
    const node = el('section.desk', { 'aria-label': 'Case file' }, el('header.desk-bar', {}, el('b', {}, 'Filing cabinet'), el('button.btn.desk-close', { type: 'button', onclick: () => close() }, 'Close')), el('div.desk-body', {}, list, top), tray);
    let picked = []; let proof = null; let z = 1; const opened = new Set(['2019 file']); const shut = new Set();

    // Papers made from what the player has done, next to the ones in the case.
    function papers() {
      const s = host.state();
      const out = [];
      if (s.exhibits.length) out.push({ id: '@proof', kind: 'proof', group: 'Proven', title: `On record (${s.exhibits.length})`, ref: 'What you can take to court' });
      if (s.heard.length) out.push({ id: '@said', kind: 'said', group: 'Said to you', title: 'What they told you', ref: 'In your office, word for word' });
      if (s.cards.length) out.push({ id: '@cards', kind: 'prints', group: 'Said to you', title: 'Thumbprints', ref: 'Taken in your office' });
      const tips = file.tips.filter((p) => s.stamps[`tip:${p.id}`] || s.seen.includes(`cracked:${p.id}`));
      if (tips.length) out.push({ id: '@tips', kind: 'said', group: 'Said to you', title: 'Tips', ref: 'People who came in off the street' });
      if (s.web.some((id) => file.web.find((w) => w.id === id)?.lines.length)) out.push({ id: '@web', kind: 'table', group: 'Said to you', title: 'From the computer', ref: 'Printed by you' });
      for (const p of file.places) if (p.views.some((v) => v.spots.some((t) => t.text && s.spots.includes(`${v.id}.${t.id}`)))) out.push({ id: `@place-${p.id}`, kind: 'scene', group: 'Scenes', title: p.name, ref: p.when, place: p });
      for (const d of file.docs) if (s.docs.includes(d.id)) out.push(d);
      return out;
    }

    const isNew = (id) => !id.startsWith('@') && !host.state().read.includes(id);
    function drawList() {
      const groups = new Map();
      for (const d of papers()) { if (!groups.has(d.group)) groups.set(d.group, []); groups.get(d.group).push(d); }
      const order = ['Proven', 'Said to you', 'Lab', 'Found', 'Brought in', 'Records', 'Warrants', 'Her phone', 'Scenes', 'Inside', '2019 file'];
      // Every group is a drawer. Drawers with something new in them slide open by themselves.
      fill(list, [...groups].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([name, docs]) => {
        const fresh = docs.filter((d) => isNew(d.id)).length; const isOpen = shut.has(name) ? false : opened.has(name) || fresh > 0 || groups.size < 3;
        return el(`section.cab${isOpen ? '.is-open' : ''}`, {}, el('button.cab-front', { type: 'button', 'aria-expanded': String(isOpen), onclick: () => { if (isOpen) { shut.add(name); opened.delete(name); } else { shut.delete(name); opened.add(name); } playSound('drawer'); drawList(); } }, el('span', {}, name), el('small', {}, docs.length), fresh ? el('em', {}, `${fresh} NEW`) : null),
          isOpen ? el('div.cab-in', {}, docs.map((d) => el('button.tab', { type: 'button', 'data-id': d.id, 'data-kind': d.kind, onclick: () => openPaper(d.id) }, el('i', { 'aria-hidden': 'true' }, ICONS[d.kind] ?? '▤'), el('span', {}, d.title), isNew(d.id) ? el('em', {}, 'NEW') : null))) : null);
      }));
    }

    /* ---------- Lines ---------- */

    const nodes = new Set();
    function line(ref, content, cls = '') {
      const b = el(`button.line${cls}`, { type: 'button', 'data-ref': ref, onclick: () => pick(ref) }, content);
      nodes.add(b); return b;
    }
    function pick(ref) {
      playSound('mark');
      if (picked.includes(ref)) picked = picked.filter((r) => r !== ref);
      else if (proof) picked = [ref];
      else picked = [...picked, ref].slice(-2);
      paint();
    }
    function paint() {
      for (const n of nodes) { if (!n.isConnected) { nodes.delete(n); continue; } const i = picked.indexOf(n.dataset.ref); n.classList.toggle('is-picked', i >= 0); n.dataset.pin = i >= 0 ? 'AB'[i] : ''; n.setAttribute('aria-pressed', String(i >= 0)); }
      drawTray();
    }
    function slip(ref) {
      const text = allLines(file, host.state())[ref];
      return el('button.slip', { type: 'button', title: 'Take it back', onclick: () => pick(ref) }, el('b', {}, sourceOf(file, ref)), el('span', {}, text ?? ''));
    }
    function drawTray() {
      const empty = (text) => el('div.slip.is-empty', {}, text);
      if (proof) {
        fill(tray, el('p.tray-head', {}, el('b', {}, proof.name), ` says: “${proof.text}”`), picked[0] ? slip(picked[0]) : empty('Tap the line that proves them wrong'),
          el('div.tray-acts', {}, el('button.btn', { type: 'button', onclick: () => finish(null) }, 'Let it go'), el('button.btn.is-hot', { type: 'button', disabled: !picked[0], onclick: () => finish(picked[0]) }, 'Slam it down')));
      } else if (!picked.length) fill(tray, el('p.tray-hint', {}, 'Tap any two lines or pictures that do not fit together. Your team will tell you what they make of it.'));
      else fill(tray, slip(picked[0]), picked[1] ? slip(picked[1]) : empty('And one more'),
        el('button.btn.is-hot', { type: 'button', disabled: picked.length < 2, onclick: () => { const [a, b] = picked; picked = []; paint(); host.combine(a, b); } }, 'Put them together'));
      tray.classList.toggle('is-proof', Boolean(proof));
    }

    /* ---------- One paper ---------- */

    function blocksOf(doc) {
      const s = host.state();
      const out = []; let marks = null;
      const add = (b) => {
        const ref = b.id ? `${doc.id}.${b.id}` : null;
        if (b.t === 'h') out.push(el('h4', {}, b.text));
        else if (b.t === 'note') out.push(el('p.scribble', {}, b.text));
        else if (b.t === 'q') out.push(el('p.question', {}, b.text));
        else if (b.t === 'cols') out.push(el('div.row.head', { style: `--n:${b.cells.length}` }, b.cells.map((c) => el('span', {}, c))));
        else if (b.t === 'row') out.push(line(ref, b.cells.map((c) => el('span', {}, c)), '.row')), out.at(-1).style.setProperty('--n', b.cells.length);
        else if (b.t === 'kv') { const body = [el('small', {}, b.k), el('span', {}, b.v)]; out.push(ref ? line(ref, body, '.kv') : el('div.kv', {}, body)); }
        else if (b.t === 'msg') out.push(line(ref, [el('span', {}, b.text), el('small', {}, b.time)], `.msg.${b.dir}`));
        else if (b.t === 'audio') {
          const own = doc.blocks.filter((x) => b.ids.includes(x.id)); const set = {}; marks = set;
          out.push(createPlayer({ audio: b.audio, label: b.label, length: b.length, cues: b.cues, lines: own.map((x) => x.text) }, (i) => own.forEach((x, n) => set[x.id]?.classList.toggle('is-speaking', n === i))));
        } else if (b.t === 'img') out.push(photo(doc, b));
        else if (b.t === 'print') {
          const who = b.latent ? null : file.people[b.person];
          out.push(line(ref, [thumb((file.people[b.latent ?? b.person]).print, { worn: Boolean(b.latent) }), el('small', {}, who?.name ?? 'From her phone')], `.print${b.latent ? '.is-latent' : ''}`));
        } else { const n = ref ? line(ref, b.text) : el('p', {}, b.text); if (marks && b.t === 'a') marks[b.id] = n; out.push(n); }
      };
      if (doc.id === '@proof') return s.exhibits.map((id) => file.exhibits.find((x) => x.id === id)).filter(Boolean).reverse().map((x) => el('article.proof', {}, el('b', {}, x.title), el('p', {}, x.text)));
      if (doc.id === '@said') return file.visits.filter((v) => v.claims.some((c) => s.heard.includes(`${v.id}.${c.id}`))).flatMap((v) => [el('h4', {}, file.people[v.person].name), ...v.claims.filter((c) => s.heard.includes(`${v.id}.${c.id}`)).flatMap((c) => {
        const ref = `${v.id}.${c.id}`; const st = s.stamps[ref];
        return [el('p.question', {}, c.q), line(ref, [el('span', {}, c.text), st ? el(`i.mini.${st}`, {}, { yes: 'BELIEVED', no: 'DOUBTED', hold: 'ON HOLD' }[st]) : null])];
      })]);
      if (doc.id === '@cards') return [el('div.prints', {}, s.cards.map((id) => line(`card-${id}.pr-${id}`, [thumb(file.people[id].print), el('small', {}, file.people[id].name)], '.print')))];
      if (doc.id === '@tips') return file.tips.filter((p) => s.stamps[`tip:${p.id}`] || s.seen.includes(`cracked:${p.id}`)).flatMap((p) => { const st = s.stamps[`tip:${p.id}`]; const own = allLines(file, s); return [el('h4', {}, p.name, ' ', st ? el(`i.mini.${st}`, {}, { yes: 'TAKEN', no: 'THROWN OUT', hold: 'COMING BACK' }[st]) : null), ...p.lines.map((l) => (own[`tip-${p.id}.${l.id}`] ? line(`tip-${p.id}.${l.id}`, l.text) : el('p.struck', {}, l.text))), p.cracked && own[`tip-${p.id}.${p.cracked.id}`] ? line(`tip-${p.id}.${p.cracked.id}`, p.cracked.text) : null].filter(Boolean); });
      if (doc.id === '@web') return file.web.filter((w) => s.web.includes(w.id) && w.lines.length).flatMap((w) => [el('h4', {}, w.title), ...w.lines.map((l) => line(`web-${w.id}.${l.id}`, l.text))]);
      if (doc.place) return doc.place.views.flatMap((v) => { const seen = v.spots.filter((t) => t.text && s.spots.includes(`${v.id}.${t.id}`)); return seen.length ? [picture(file.id, v.img ?? v.id, v.name), ...seen.map((t) => line(`place-${doc.place.id}.${t.id}`, t.text))] : []; });
      doc.blocks.forEach(add);
      // Print cards sit next to each other, like a card.
      const prints = out.filter((n) => n.classList.contains('print'));
      if (prints.length > 1) { const box = el('div.prints'); prints[0].before?.(box); out.splice(out.indexOf(prints[0]), prints.length, box); box.append(...prints); }
      return out;
    }

    // A photograph. Things in it are found by tapping them, then become lines.
    function photo(doc, b) {
      const lines = el('div.photo-lines'); const frame = el('div.photo', {}, picture(file.id, b.src, b.alt)); const box = el('figure.photo-box', {}, frame, lines);
      const spots = b.spots ?? [];
      if (spots.length) {
        const draw = () => {
          const s = host.state(); const seen = spots.filter((t) => s.spots.includes(`${doc.id}.${t.id}`));
          frame.querySelectorAll('.found').forEach((n) => n.remove());
          for (const t of seen) frame.append(el('i.found', { style: `left:${t.x}%;top:${t.y}%;width:${t.w}%;height:${t.h}%` }));
          fill(lines, seen.map((t) => line(`${doc.id}.${t.id}`, t.text)), seen.length < spots.length ? el('p.look', {}, `Look closely. Tap anything that matters. ${seen.length} of ${spots.length} found.`) : null); paint();
        };
        frame.classList.add('can-look');
        frame.addEventListener('click', (e) => {
          const r = frame.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 100; const y = ((e.clientY - r.top) / r.height) * 100;
          const hit = spots.filter((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h).sort((p, q) => p.w * p.h - q.w * q.h)[0];
          if (!hit) { playSound('switch'); return; }
          const id = `${doc.id}.${hit.id}`;
          if (!host.state().spots.includes(id)) { playSound('good'); host.update((s) => s.spots.push(id)); }
          draw(); pick(id);
        });
        draw();
      }
      return box;
    }

    function openPaper(id) {
      const doc = papers().find((d) => d.id === id); if (!doc) return;
      stopPlayback(); playSound('paper');
      if (!id.startsWith('@') && isNew(id)) host.update((s) => s.read.push(id));
      const old = top.querySelector(`[data-paper="${CSS.escape(id)}"]`); if (old) old.remove();
      const paper = el('article.paper', { 'data-paper': id, 'data-kind': doc.kind },
        el('header.paper-head', {}, el('button.paper-back', { type: 'button', 'aria-label': 'Put it away', onclick: () => { paper.remove(); stopPlayback(); node.classList.toggle('has-paper', Boolean(top.children.length)); } }, wide.matches ? '✕' : '‹'), el('div', {}, el('h3', {}, doc.title), el('small', {}, doc.ref ?? ''))),
        el('div.paper-body', {}, blocksOf(doc)));
      if (wide.matches) {
        const n = top.children.length; paper.style.left = `${20 + (n % 3) * 46}px`; paper.style.top = `${14 + (n % 3) * 34}px`; paper.style.zIndex = z += 1;
        if (n >= 3) top.firstElementChild.remove();
        drag(paper);
      } else fill(top);
      top.append(paper); node.classList.add('has-paper'); drawList(); paint();
    }
    function drag(paper) {
      const head = paper.querySelector('.paper-head');
      paper.addEventListener('pointerdown', () => { paper.style.zIndex = z += 1; });
      head.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const x = e.clientX - paper.offsetLeft; const y = e.clientY - paper.offsetTop; head.setPointerCapture(e.pointerId); paper.classList.add('lifted');
        const move = (m) => { paper.style.left = `${Math.max(-40, Math.min(top.clientWidth - 90, m.clientX - x))}px`; paper.style.top = `${Math.max(0, Math.min(top.clientHeight - 50, m.clientY - y))}px`; };
        const stop = () => { head.removeEventListener('pointermove', move); paper.classList.remove('lifted'); playSound('paper'); };
        head.addEventListener('pointermove', move); head.addEventListener('pointerup', stop, { once: true }); head.addEventListener('pointercancel', stop, { once: true });
      });
    }

    /* ---------- Opening and closing ---------- */

    function open(id) { node.classList.add('open'); drawList(); paint(); if (id) openPaper(id); else if (!wide.matches) { fill(top); node.classList.remove('has-paper'); } }
    function close() { stopPlayback(); if (proof) { finish(null); return; } node.classList.remove('open'); }
    function finish(ref) { const done = proof?.done; proof = null; picked = []; node.classList.remove('open'); paint(); done?.(ref); }
    // Waits for the player to choose the line that beats a claim. Null when they let it go.
    const prove = (name, text) => new Promise((done) => { proof = { name, text, done }; picked = []; open(); });
    const openSource = (ref) => {
      const [id] = ref.split('.');
      open(id.startsWith('place-') ? `@${id}` : id.startsWith('card-') ? '@cards' : id.startsWith('tip-') ? '@tips' : id.startsWith('web-') ? '@web' : file.docs.some((d) => d.id === id) ? id : '@said');
    };
    const refresh = () => {
      drawList();
      // Lists made from play (the record, what people said) grow while they lie open.
      for (const n of top.querySelectorAll('[data-paper^="@"]')) { const doc = papers().find((d) => d.id === n.dataset.paper); if (doc && !n.contains(document.activeElement)) { const body = n.querySelector('.paper-body'); const at = body.scrollTop; fill(body, blocksOf(doc)); body.scrollTop = at; } }
      paint();
    };
    const unread = () => papers().filter((d) => isNew(d.id)).length;
    refresh();
    if (wide.matches) { const first = papers().find((d) => d.id === '@proof') ?? papers().at(-1); if (first) setTimeout(() => { if (node.isConnected && !top.children.length) openPaper(first.id); }, 0); }
    return { node, open, close, prove, openSource, refresh, unread, clip: (ref, onopen) => el('button.clip', { type: 'button', onclick: () => { onopen?.(); openSource(ref); } }, el('b', {}, sourceOf(file, ref)), el('span', {}, allLines(file, host.state())[ref] ?? '')) };
  }
  Object.assign(CCB, { createDesk });
})();
