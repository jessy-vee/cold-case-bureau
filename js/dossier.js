// The corkboard: Polaroids, physical stats, and string between people.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, loadPortrait, openOverlay, dealPolaroids, hash } = CCB;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  const portraitSlug = (person) => (person.id === 'victim' ? 'victim' : `suspect-${person.id}`);

  function polaroid(caseId, person, caption) {
    const img = el('img', { alt: `Photo of ${person.name}`, width: '450', height: '540' });
    loadPortrait(img, caseId, portraitSlug(person), person.look);
    return el('figure.polaroid', {}, el('div.polaroid-photo', {}, img), el('figcaption', {}, caption));
  }

  // One string per pair of people: the newest link the player has earned.
  function currentLinks(file, found) {
    const pairs = new Map();
    for (const link of file.links ?? []) {
      if ((link.requires ?? []).every((id) => found.includes(id))) pairs.set([link.from, link.to].sort().join('|'), link);
    }
    return [...pairs.values()];
  }

  // ctx = { found, openStatement(docId) }
  function openDossier(file, ctx) {
    const box = document.getElementById('overlay');
    const people = [{ ...file.victim, id: 'victim' }, ...file.suspects];
    const cards = new Map(people.map((person) => {
      const tilt = ((hash(person.id) % 50) - 25) / 10;
      return [person.id, el('article.card', { style: `--tilt:${tilt}deg`, class: person.id === 'victim' ? 'is-victim' : '' },
        el('span.push-pin'),
        polaroid(file.id, person, person.name),
        el('div.stat-card', {}, el('span.clip'),
          el('p.stat-role', {}, person.detail),
          el('dl', {}, (person.stats ?? []).map((s) => el('div', {}, el('dt', {}, s.label), el('dd', {}, s.value)))),
          person.statement ? el('button.btn.on-paper', { type: 'button', onclick: () => { box.close(); ctx.openStatement(person.statement); } }, 'Read statement') : null))];
    }));
    const strings = svg('svg', { class: 'strings', 'aria-hidden': 'true' });
    const labels = el('div.string-labels');
    const board = el('div.cork', {}, strings, [...cards.values()], labels);
    const panel = el('div.dossier', {},
      el('header.lb-bar', {}, el('h2', {}, 'Suspects'), el('button.btn.btn-primary', { type: 'button', onclick: () => box.close() }, 'Back to the desk')),
      el('div.cork-scroll', {}, board));
    const links = currentLinks(file, ctx.found);

    function drawStrings() {
      const base = board.getBoundingClientRect();
      strings.setAttribute('viewBox', `0 0 ${board.clientWidth} ${board.clientHeight}`);
      strings.replaceChildren(); labels.replaceChildren();
      const paths = []; const placed = [];
      links.forEach((link) => {
        const at = (id) => { const r = cards.get(id).querySelector('.push-pin').getBoundingClientRect(); return [r.left + r.width / 2 - base.left, r.top + r.height / 2 - base.top]; };
        const [x1, y1] = at(link.from); const [x2, y2] = at(link.to);
        // Same row: loop the string over the top. Otherwise let it hang.
        const level = Math.abs(y2 - y1) < 70;
        const sag = level ? -64 : 12 + Math.hypot(x2 - x1, y2 - y1) * 0.06;
        const cx = (x1 + x2) / 2; const cy = (y1 + y2) / 2 + sag;
        const d = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
        const proven = Boolean(link.requires);
        strings.append(svg('path', { d, class: 'string-shadow', transform: 'translate(3 7)' }));
        const path = svg('path', { d, class: proven ? 'string is-proven' : 'string' });
        strings.append(path); paths.push(path);

        // The label sits in the bare cork just above the lower of the two cards.
        const goal = level ? Math.min(y1, y2) - 34 : Math.max(y1, y2) - 44;
        let t = 0.5;
        if (!level) for (let k = 0, best = Infinity; k <= 40; k += 1) { const y = (1 - k / 40) ** 2 * y1 + 2 * (1 - k / 40) * (k / 40) * cy + (k / 40) ** 2 * y2; if (Math.abs(y - goal) < best) { best = Math.abs(y - goal); t = k / 40; } }
        const label = el('p.string-label', { class: proven ? 'is-proven' : '' }, link.label);
        labels.append(label);
        const half = label.offsetWidth / 2;
        const keep = (x) => Math.min(board.clientWidth - half - 8, Math.max(half + 8, x));
        let x = keep((1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2);
        // Move sideways off any label already there, and up a row if that is no use.
        let y = goal;
        const hit = () => placed.find((p) => Math.abs(p.y - y) < 34 && Math.abs(p.x - x) < p.half + half + 6);
        for (let k = 0, clash = hit(); clash && k < 6; k += 1, clash = hit()) {
          if (k % 2) y -= 36; else x = keep(clash.x + (clash.x < board.clientWidth / 2 ? 1 : -1) * (clash.half + half + 10));
        }
        placed.push({ x, y, half });
        label.style.left = `${x}px`; label.style.top = `${y}px`;
      });
      return paths;
    }

    box.className = 'overlay overlay-dossier';
    box.setAttribute('aria-label', 'Suspects');
    box.replaceChildren(panel);
    box.showModal();
    const paths = drawStrings();
    let first = true; // The observer fires once on start: skip it, or it cuts the opening animation.
    const guard = new ResizeObserver(() => { if (first) { first = false; return; } drawStrings(); });
    guard.observe(board);
    // A late "close" from the panel before this one must not empty this one.
    const tidy = () => { if (box.open) return; box.removeEventListener('close', tidy); guard.disconnect(); panel.remove(); };
    box.addEventListener('close', tidy);
    openOverlay(panel);
    dealPolaroids([...cards.values()], paths);
  }

  Object.assign(CCB, { openDossier, polaroid, portraitSlug });
})();
