// Turns evidence documents into DOM. One renderer per document type.
// ctx = { caseId, pins: [ref, ref], pick(ref), view: {app, thread}, redraw(), examine(photo), uvSeen(photo) }
(() => {
  const CCB = (window.CCB ??= {});
  const {
    el, findImage, loadScene, createPlayer,
  } = CCB;

  // A selectable line. Everything a player can compare is one of these.
  function line(doc, id, ctx, spec, ...children) {
    const ref = `${doc.id}.${id}`;
    const pin = ctx.pins.indexOf(ref) + 1;
    return el(`button.line.${spec}`, {
      type: 'button', 'data-ref': ref, 'data-pin': pin ? String(pin) : '', 'aria-pressed': String(pin > 0), onclick: () => ctx.pick(ref),
    }, ...children);
  }

  const letter = (photo, spot) => String.fromCharCode(65 + photo.hotspots.indexOf(spot));

  function sceneImage(photo, ctx) {
    const img = el('img', { alt: photo.alt, width: '1800', height: '1200' });
    loadScene(ctx.caseId, photo).then((pictures) => { img.src = pictures.normal; });
    return img;
  }

  // assets/<case>/post-<id>. Without the file the post simply has a caption box.
  function postImage(post, ctx) {
    const slot = el('span.post-image', {}, post.image.alt);
    findImage(`${ctx.caseId}/post-${post.id}`).then((hit) => {
      if (hit) slot.replaceChildren(el('img', { src: hit.url, alt: post.image.alt }));
    });
    return slot;
  }

  // A player that lights up each node in `nodes` while it is spoken.
  function recording(rec, lines, nodes) {
    return createPlayer({ ...rec, lines }, (at) => nodes.forEach((n, i) => n.classList.toggle('is-speaking', i === at)));
  }

  const letterhead = (doc) => el('header.letterhead.mb-4', {},
    el('p.agency', {}, doc.agency),
    el('h2', {}, doc.title),
    el('p.ref', {}, doc.ref));

  const fields = (list) => (list ? el('dl.fields.mb-4', {}, list.map((f) => el('div', {}, el('dt', {}, f.label), el('dd', {}, f.value)))) : null);
  const note = (text) => (text ? el('p.doc-note.mt-4', {}, text) : null);

  function table(doc, columns, rows, ctx) {
    return el('div.table', { style: `--cols:${columns.length}`, class: `cols-${columns.length}` },
      el('div.table-head', {}, columns.map((c) => el('span', {}, c))),
      rows.map((r) => line(doc, r.id, ctx, 'row', r.cells.map((c) => el('span', {}, c)))));
  }

  const renderers = {
    report: (doc, ctx) => [
      letterhead(doc), fields(doc.fields),
      doc.sections.map((s) => el('section.mb-4', {},
        el('h3', {}, s.heading),
        s.items.map((i) => line(doc, i.id, ctx, 'typed', i.text)))),
      note(doc.note),
    ],

    statement: (doc, ctx) => {
      const spoken = doc.exchanges.flatMap((x) => x.answers.map((a) => a.text));
      const answers = [];
      const body = doc.exchanges.map((x) => el('div.exchange.mb-4', {},
        el('p.question', {}, x.q),
        x.answers.map((a) => { const node = line(doc, a.id, ctx, 'typed', a.text); answers.push(node); return node; })));
      return [
        letterhead(doc),
        fields([{ label: 'Witness', value: doc.person }]),
        doc.recording ? el('div.tape.mb-4', {}, el('p.tape-label', {}, doc.recording.label), recording(doc.recording, spoken, answers)) : null,
        body, note(doc.note),
      ];
    },

    ledger: (doc, ctx) => [letterhead(doc), table(doc, doc.columns, doc.rows, ctx), note(doc.note)],

    photos: (doc, ctx) => [
      letterhead(doc),
      doc.photos.map((p) => el('figure.photo.mb-4', {},
        el('div.photo-frame', {},
          sceneImage(p, ctx),
          p.hotspots.filter((h) => !h.uv).map((h) => {
            const node = line(doc, h.id, ctx, 'hotspot', el('span', {}, letter(p, h)));
            node.style.left = `${h.x}%`;
            node.style.top = `${h.y}%`;
            node.setAttribute('aria-label', h.text);
            return node;
          })),
        el('button.btn.on-paper.examine', { type: 'button', onclick: () => ctx.examine(p) }, 'Examine photo'),
        el('figcaption', {}, p.caption),
        p.hotspots.filter((h) => !h.uv || ctx.uvSeen(p)).map((h) => line(doc, h.id, ctx, 'typed', el('b', {}, `${letter(p, h)}  `), h.text)))),
      note(doc.note),
    ],

    social: (doc, ctx) => [
      el('header.social-head.mb-4', {},
        el('span.avatar', { 'aria-hidden': 'true' }, doc.profile.name.slice(0, 1)),
        el('div', {}, el('h2', {}, doc.profile.name), el('p.handle', {}, doc.profile.handle), el('p', {}, doc.profile.bio))),
      doc.posts.map((p) => line(doc, p.id, ctx, 'post',
        el('span.when', {}, p.time),
        el('span.post-text', {}, p.text),
        p.image ? postImage(p, ctx) : null,
        el('span.likes', {}, `${p.likes} likes`))),
      el('p.capture-note.mt-4', {}, `${doc.agency}. ${doc.ref}.`),
    ],

    phone: (doc, ctx) => {
      const app = doc.apps.find((a) => a.id === ctx.view.app) ?? doc.apps[0];
      const tabs = el('div.phone-tabs', { role: 'group', 'aria-label': 'Apps on this phone' }, doc.apps.map((a) => el('button', {
        type: 'button', 'aria-pressed': String(a === app), onclick: () => { ctx.view.app = a.id; ctx.redraw(); },
      }, a.label)));
      let screen;
      if (app.kind === 'threads') {
        const thread = app.threads.find((t) => t.id === ctx.view.thread) ?? app.threads[0];
        screen = [
          el('div.contacts', { role: 'group', 'aria-label': 'Conversations' }, app.threads.map((t) => el('button', {
            type: 'button', 'aria-pressed': String(t === thread), onclick: () => { ctx.view.thread = t.id; ctx.redraw(); },
          }, t.with))),
          el('div.bubbles', {}, thread.messages.map((m) => line(doc, m.id, ctx, `bubble.${m.dir}`,
            el('span', {}, m.text), el('span.when', {}, m.time)))),
        ];
      } else if (app.kind === 'calls') {
        screen = el('div.calls', {}, app.calls.map((c) => {
          const nodes = (c.recording?.lines ?? []).map((l) => line(doc, l.id, ctx, 'said', l.text));
          return el('div.call', {},
            line(doc, c.id, ctx, 'call-row', el('b', {}, c.with), el('span.when', {}, c.time), el('span', {}, c.status)),
            c.recording ? [recording(c.recording, c.recording.lines.map((l) => l.text), nodes), nodes] : null);
        }));
      } else {
        screen = table(doc, app.columns, app.rows, ctx);
      }
      return [
        el('div.handset', {},
          el('header.phone-head', {}, el('h2', {}, doc.owner), el('p', {}, `${doc.title}. ${doc.ref}`)),
          tabs, el('div.phone-screen', {}, screen)),
        el('p.capture-note.mt-4', {}, `${doc.agency}. ${doc.note}`),
      ];
    },
  };

  const SHEET = { report: 'paper', statement: 'paper', ledger: 'paper ledger', photos: 'paper', social: 'screen social', phone: 'screen phone' };

  function renderDocument(doc, ctx) {
    return el('article.sheet', { class: SHEET[doc.type] }, renderers[doc.type](doc, ctx));
  }

  Object.assign(CCB, {
    renderDocument,
  });
})();
