// The detective's desk: file list, two desks side by side, and the compare tray.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    PENALTY, comparePair, credibility, finalScore, isUnlocked, judgeCharge, listItems, nextHint, splitRef, unlockedDocs, renderDocument, getCase, updateCase, ask, el, fill, hideToast, toast, playSound, swapPage, stampMark, slamStamp, openLightbox, openDossier, playIntro, loadPortrait, portraitSlug, stopPlayback,
  } = CCB;

  const PAGES = [
    { id: '@briefing', title: 'Briefing' },
    { id: '@dossier', title: 'Suspects' },
    { id: '@findings', title: 'Findings' },
    { id: '@notes', title: 'Notebook' },
    { id: '@charge', title: 'Charge sheet' },
  ];
  const SIDES = { left: 'Left desk', right: 'Right desk' };

  // Lives as long as one case is open. Progress itself is in state.js.
  let ui = null;

  function openWorkstation(root, file) {
    const progress = getCase(file.id);
    const lines = new Map();
    for (const doc of file.documents) for (const item of listItems(doc)) lines.set(`${doc.id}.${item.id}`, { doc, text: item.text });

    ui = {
      file, lines, pins: ['', ''], active: 'left', views: {},
      rail: el('nav.rail', { 'aria-label': 'Case file' }),
      desks: { left: el('section.desk', { 'aria-label': SIDES.left }), right: el('section.desk', { 'aria-label': SIDES.right }) },
      tray: el('section.tray', { 'aria-label': 'Compare two lines' }),
      nav: el('div.phone-nav', { role: 'group', 'aria-label': 'Show' }),
      show: 'left',
    };
    for (const side of Object.keys(SIDES)) {
      ui.desks[side].addEventListener('pointerdown', () => setActive(side));
      ui.desks[side].addEventListener('focusin', () => setActive(side));
    }
    ui.root = el('div.station', {}, ui.rail, ui.desks.left, ui.desks.right, ui.tray, ui.nav);
    root.replaceChildren(ui.root);

    const desks = {
      left: canOpen(progress.desks.left) ? progress.desks.left : '@briefing',
      right: canOpen(progress.desks.right) ? progress.desks.right : file.documents[0].id,
    };
    updateCase(file.id, (c) => { c.desks = desks; }, { quiet: true });
    drawDesk('left');
    drawDesk('right');
    drawRail();
    drawTray();
    drawNav();
    drawStatus();
  }

  function closeWorkstation() {
    ui = null;
    stopPlayback();
    document.getElementById('case-status').textContent = '';
  }

  const progressNow = () => getCase(ui.file.id);
  const findDoc = (id) => ui.file.documents.find((d) => d.id === id);

  function canOpen(id) {
    if (PAGES.some((p) => p.id === id)) return true;
    const doc = findDoc(id);
    return Boolean(doc) && isUnlocked(doc, progressNow().found);
  }

  function drawStatus() {
    const p = progressNow();
    document.getElementById('case-status').textContent = p.status === 'solved' ? 'Solved' : `Credibility ${credibility(p)}`;
  }

  function setActive(side) {
    if (ui.active === side) return;
    ui.active = side;
    drawRail();
    for (const s of Object.keys(SIDES)) ui.desks[s].classList.toggle('is-active', s === side);
  }

  function show(view) {
    ui.show = view;
    if (view !== 'files') setActive(view);
    drawNav();
  }

  function place(id, side = ui.active, from = null) {
    if (id === '@dossier') { showDossier(); return; }
    updateCase(ui.file.id, (c) => { c.desks[side] = id; }, { quiet: true });
    playSound('paper');
    drawDesk(side, { slide: true, from });
    drawRail();
    show(side);
  }

  /* ---------- File list ---------- */

  function drawRail() {
    const { file } = ui;
    const p = progressNow();
    const open = unlockedDocs(file, p.found);
    const sealed = file.documents.length - open.length;
    const groups = [...new Set(open.map((d) => d.group))];

    const entry = (id, title, extra) => el('li', {}, el('button.rail-item', {
      type: 'button',
      'aria-current': Object.values(p.desks).includes(id) ? 'true' : null,
      onclick: (event) => place(id, ui.active, event.currentTarget.getBoundingClientRect()),
    }, el('span', {}, title), extra));

    const docExtra = (doc) => {
      if (!p.read.includes(doc.id)) return el('span.tag.tag-new', {}, 'New');
      if (p.stamps[doc.id]) return el(`span.tag.tag-${p.stamps[doc.id]}`, {}, p.stamps[doc.id] === 'verified' ? 'Verified' : 'Disputed');
      return doc.stamp ? el('span.tag', {}, 'Stamp') : null;
    };

    const scroll = ui.rail.scrollTop;
    const focused = [...ui.rail.querySelectorAll('button')].indexOf(document.activeElement);
    fill(ui.rail,
      el('div.side-picker', { role: 'group', 'aria-label': 'Open files on' }, Object.entries(SIDES).map(([side, label]) => el('button', {
        type: 'button', 'aria-pressed': String(ui.active === side), onclick: () => setActive(side),
      }, label))),
      el('ul.rail-pages', {}, PAGES.map((page) => entry(page.id, page.title, page.id === '@findings' && p.found.length ? el('span.tag', {}, `${p.found.length} of ${file.findings.length}`) : null))),
      groups.map((g) => [el('h3', {}, g), el('ul', {}, open.filter((d) => d.group === g).map((d) => entry(d.id, d.title, docExtra(d))))]),
      sealed ? el('p.sealed', {}, `${sealed} ${sealed === 1 ? 'exhibit is' : 'exhibits are'} still sealed. New findings get you the warrants.`) : null,
    );
    ui.rail.scrollTop = scroll;
    if (focused >= 0) ui.rail.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
  }

  function drawNav() {
    ui.root.dataset.show = ui.show;
    ui.nav.replaceChildren(...[['files', 'Files'], ...Object.entries(SIDES)].map(([id, label]) => el('button', {
      type: 'button', 'aria-pressed': String(ui.show === id), onclick: () => show(id),
    }, label)));
  }

  /* ---------- Desks ---------- */

  function drawDesk(side, { keepScroll = false, slide = false, from = null } = {}) {
    const id = progressNow().desks[side];
    const desk = ui.desks[side];
    const old = desk.querySelector('.desk-scroll');
    const top = keepScroll && old ? old.scrollTop : 0;
    const oldSheet = slide ? old?.querySelector('.page') : null;
    const leaving = oldSheet && { node: oldSheet, box: oldSheet.getBoundingClientRect() };
    const doc = findDoc(id);
    if (doc && !progressNow().read.includes(id)) updateCase(ui.file.id, (c) => { c.read.push(id); }, { quiet: true });

    const scroller = el('div.desk-scroll', { tabindex: '-1' }, el('div.page', {}, doc ? documentPage(doc, side) : pages[id]()));
    fill(desk, scroller, doc?.stamp ? stampRail(doc) : null);
    desk.classList.toggle('is-active', ui.active === side);
    scroller.scrollTop = top;
    if (slide) swapPage(desk, leaving, scroller.querySelector('.page'), side, from);
  }

  function redrawWhere(id) {
    const { desks } = progressNow();
    for (const side of Object.keys(SIDES)) if (desks[side] === id) drawDesk(side, { keepScroll: true });
  }

  function documentPage(doc, side) {
    const key = `${side}:${doc.id}`;
    ui.views[key] ??= {};
    const page = renderDocument(doc, {
      caseId: ui.file.id, pins: ui.pins, pick: pickLine, view: ui.views[key], redraw: () => drawDesk(side),
      uvSeen: (photo) => progressNow().uvSeen.includes(`${doc.id}/${photo.id}`),
      examine: (photo) => examine(doc, photo),
    });
    const stamp = progressNow().stamps[doc.id];
    if (stamp) page.append(stampMark(stamp, stamp, doc.id));
    return page;
  }

  function stampRail(doc) {
    const p = progressNow();
    const solved = p.status === 'solved';
    return el('div.stamp-rail', { role: 'group', 'aria-label': `Stamp ${doc.title}` },
      ['verified', 'disputed'].map((kind) => el(`button.stamper.stamper-${kind}`, {
        type: 'button', disabled: solved, 'aria-pressed': String(p.stamps[doc.id] === kind),
        onclick: () => {
          const remove = progressNow().stamps[doc.id] === kind;
          updateCase(ui.file.id, (c) => { if (remove) delete c.stamps[doc.id]; else c.stamps[doc.id] = kind; });
          redrawWhere(doc.id);
          drawRail();
          if (remove) return;
          const side = ui.active;
          const scroller = ui.desks[side].querySelector('.desk-scroll');
          const mark = scroller.querySelector('.stamp-mark');
          scroller.scrollTop = 0;
          if (mark) slamStamp(mark, kind, ui.root);
        },
      }, el('img', { src: `assets/ui/stamp-${kind}.webp`, alt: '', draggable: 'false' }), el('span', {}, kind))));
  }

  function examine(doc, photo) {
    const key = `${doc.id}/${photo.id}`;
    playSound('paper');
    openLightbox(doc, photo, {
      caseId: ui.file.id,
      pins: () => ui.pins,
      pick: pickLine,
      onUv: () => {
        if (progressNow().uvSeen.includes(key)) return;
        updateCase(ui.file.id, (c) => { c.uvSeen.push(key); });
        redrawWhere(doc.id);
      },
    });
  }

  function showDossier() {
    playSound('paper');
    openDossier(ui.file, { found: progressNow().found, openStatement: (id) => place(id) });
  }

  /* ---------- Compare tray ---------- */

  function pickLine(ref) {
    const at = ui.pins.indexOf(ref);
    if (at >= 0) ui.pins[at] = '';
    else ui.pins[ui.pins[0] ? 1 : 0] = ref;
    playSound('mark');
    hideToast();
    drawPins();
  }

  function drawPins() {
    ui.root.querySelectorAll('[data-ref]').forEach((node) => {
      const at = ui.pins.indexOf(node.dataset.ref);
      node.setAttribute('aria-pressed', String(at >= 0));
      node.dataset.pin = at >= 0 ? String(at + 1) : '';
    });
    drawTray();
  }

  function drawTray() {
    const slot = (i) => {
      const ref = ui.pins[i];
      const found = ref && ui.lines.get(ref);
      return el(`button.pin.pin-${i + 1}`, {
        type: 'button', disabled: !ref,
        'aria-label': found ? `Remove line ${i + 1}: ${found.text}` : `Line ${i + 1} is empty`,
        onclick: () => { ui.pins[i] = ''; drawPins(); },
      }, found
        ? [el('span.pin-source', {}, found.doc.title), el('span.pin-text', {}, found.text)]
        : el('span.pin-empty', {}, i === 0 ? 'Tap a line in any document' : 'Then tap the line it clashes with, or matches'));
    };
    const ready = ui.pins.every(Boolean);
    ui.tray.replaceChildren(slot(0), el('button.btn.btn-primary.compare', { type: 'button', disabled: !ready, onclick: compare }, 'Compare'), slot(1));
  }

  async function compare() {
    const { file } = ui;
    const [a, b] = ui.pins;
    const outcome = comparePair(file, progressNow(), a, b);

    if (outcome.kind === 'found') {
      updateCase(file.id, (c) => { c.found.push(outcome.finding.id); });
      ui.pins = ['', ''];
      playSound('stamp');
      drawPins();
      drawRail();
      redrawWhere('@findings');
      redrawWhere('@charge');
      await ask({
        title: outcome.finding.title,
        kind: 'dialog-found',
        body: [
          el('p', {}, outcome.finding.text),
          outcome.unlocked.length ? el('div.new-docs', {}, el('h3', {}, 'New in the file'), el('ul', {}, outcome.unlocked.map((d) => el('li', {}, d.title)))) : null,
        ].filter(Boolean),
        buttons: [{ label: 'Add to findings', value: 'ok', primary: true }],
      });
      return;
    }
    if (outcome.kind === 'remark') toast(outcome.text, { ms: 7000 });
    else if (outcome.kind === 'known') toast(`You already have this one: ${outcome.finding.title}.`);
    else if (outcome.kind === 'repeat') toast('You already tried those two. They prove nothing together.');
    else if (progressNow().status === 'solved') toast('Those two prove nothing together.');
    else {
      updateCase(file.id, (c) => { c.tried.push(outcome.key); });
      drawStatus();
      toast(`Those two prove nothing together. Credibility down ${PENALTY.miss}.`, { tone: 'bad' });
    }
  }

  /* ---------- Desk pages that are not evidence ---------- */

  const pages = {
    '@briefing': () => {
      const { file } = ui;
      return el('article.sheet.paper', {},
        el('header.letterhead.mb-4', {}, el('p.agency', {}, `Case ${file.number}`), el('h2', {}, file.title), el('p.ref', {}, file.briefing.from)),
        el('ul.beats.mb-4', {}, file.intro.beats.map((b) => el('li.typed-text', {}, b.text))),
      el('button.btn.on-paper.mb-4', { type: 'button', onclick: () => playIntro(file) }, 'Play the intro again'),
        el('h3', {}, 'Victim'), el('p.typed-text.mb-4', {}, `${file.victim.name}. ${file.victim.detail}.`),
        el('h3', {}, 'Persons of interest'),
        el('ul.people.mb-4', {}, file.suspects.map((s) => el('li', {}, el('b', {}, s.name), el('span', {}, s.detail)))),
        el('div.howto', {},
          el('h3', {}, 'Working a case'),
          el('ol', {},
            el('li', {}, 'Put a document on each desk and read them against each other.'),
            el('li', {}, 'Tap two lines that cannot both be true, or that prove something side by side. Then press Compare. A wrong pair costs credibility.'),
            el('li', {}, 'Findings unseal new evidence. Stamp each marked document verified or disputed.'),
            el('li', {}, 'When you can prove it, fill in the charge sheet.'))));
    },

    '@findings': () => {
      const { file } = ui;
      const p = progressNow();
      const found = file.findings.filter((f) => p.found.includes(f.id));
      const hint = nextHint(file, p.found);
      const bought = hint && p.hinted.includes(hint.id);
      return el('article.sheet.paper', {},
        el('header.letterhead.mb-4', {}, el('p.agency', {}, `Case ${file.number}`), el('h2', {}, 'Findings'), el('p.ref', {}, `${found.length} of ${file.findings.length} found`)),
        found.length ? null : el('p.typed-text.mb-4', {}, 'Nothing yet. Pick two lines that disagree, or that match when they should not, and press Compare.'),
        found.map((f) => el('section.finding.mb-4', {}, el('h3', {}, f.title), el('p.typed-text', {}, f.text))),
        hint && p.status !== 'solved' ? el('div.howto', {},
          el('h3', {}, 'Stuck?'),
          bought ? el('p', {}, hint.hint) : el('button.btn.on-paper', {
            type: 'button',
            onclick: () => {
              updateCase(file.id, (c) => { c.hinted.push(hint.id); });
              drawStatus();
              redrawWhere('@findings');
            },
          }, `Get a hint, costs ${PENALTY.hint} credibility`)) : null);
    },

    '@notes': () => el('article.sheet.paper.notes', {},
      el('h2', {}, 'Notebook'),
      el('textarea', {
        'aria-label': 'Case notes', placeholder: 'Times, names, hunches. Saved as you type.',
        oninput: (event) => { const { value } = event.target; updateCase(ui.file.id, (c) => { c.notes = value; }); },
      }, progressNow().notes)),

    '@charge': () => {
      const { file } = ui;
      const p = progressNow();
      const solved = p.status === 'solved';
      const found = file.findings.filter((f) => p.found.includes(f.id));
      const complete = (c) => Boolean(c.suspect) && file.charge.slots.every((s) => c.slots[s.id]);
      const send = el('button.btn.btn-primary.on-paper', { type: 'button', disabled: solved || !complete(p.charge), onclick: fileCharge }, 'File the charge');
      const set = (mutate) => {
        updateCase(file.id, (c) => mutate(c.charge));
        send.disabled = !complete(progressNow().charge);
      };
      const unstamped = file.documents.filter((d) => d.stamp && isUnlocked(d, p.found) && !p.stamps[d.id]).length;

      return el('article.sheet.paper', {},
        el('header.letterhead.mb-4', {}, el('p.agency', {}, `Case ${file.number}`), el('h2', {}, 'Charge sheet'), el('p.ref', {}, `In the death of ${file.victim.name}`)),
        el('fieldset.mb-4', { disabled: solved }, el('legend', {}, 'Accused'),
          file.suspects.map((s) => el('label.suspect', {},
            el('input', { type: 'radio', name: 'suspect', value: s.id, checked: p.charge.suspect === s.id, onchange: () => set((c) => { c.suspect = s.id; }) }),
            thumb(s), el('span', {}, el('b', {}, s.name), el('span', {}, s.detail))))),
        el('fieldset.mb-4', { disabled: solved }, el('legend', {}, 'Proof'),
          found.length ? null : el('p.typed-text', {}, 'You need findings before you can prove anything.'),
          file.charge.slots.map((slot) => el('label.proof', {},
            el('b', {}, slot.label), el('span', {}, slot.prompt),
            el('select', { onchange: (e) => { const { value } = e.target; set((c) => { c.slots[slot.id] = value; }); } },
              el('option', { value: '' }, 'Choose a finding'),
              found.map((f) => el('option', { value: f.id, selected: p.charge.slots[slot.id] === f.id }, f.title)))))),
        solved ? el('p.typed-text', {}, 'Filed. This case is closed.') : [
          unstamped ? el('p.doc-note.mb-4', {}, `${unstamped} ${unstamped === 1 ? 'document has' : 'documents have'} no stamp yet. Missing and wrong stamps lower your final score.`) : null,
          el('p.doc-note.mb-4', {}, `A charge that fails costs ${PENALTY.referral} credibility.`),
          send,
        ]);
    },
  };

  function thumb(person) {
    const img = el('img.thumb', { alt: '', width: '48', height: '58' });
    loadPortrait(img, ui.file.id, portraitSlug(person), person.look);
    return img;
  }

  async function fileCharge() {
    const { file } = ui;
    const { result, ending } = judgeCharge(file, progressNow().charge);
    const solved = result === 'solved';
    updateCase(file.id, (c) => { if (solved) c.status = 'solved'; else c.referrals += 1; });
    playSound('stamp');
    drawStatus();
    drawRail();
    drawDesk('left', { keepScroll: true });
    drawDesk('right', { keepScroll: true });

    const score = finalScore(file, progressNow());
    const answer = await ask({
      title: ending.title,
      kind: solved ? 'dialog-solved' : 'dialog-failed',
      body: [
        ending.paragraphs.map((t) => el('p', {}, t)),
        solved ? el('dl.compare-saves', {},
          el('dt', {}, 'Credibility'), el('dd', {}, String(score.base)),
          el('dt', {}, 'Stamps'), el('dd', {}, `${score.correct} of ${score.stampable} right`),
          el('dt', {}, 'Final score'), el('dd', {}, `${score.total}. ${score.rank}.`)) : null,
      ].flat().filter(Boolean),
      buttons: solved
        ? [{ label: 'Stay with the file', value: 'stay' }, { label: 'Back to the case board', value: 'board', primary: true }]
        : [{ label: 'Reopen the file', value: 'stay', primary: true }],
    });
    if (answer === 'board') location.hash = '';
  }

  Object.assign(CCB, {
    openWorkstation, closeWorkstation,
  });
})();
