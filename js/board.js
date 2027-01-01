// The title screen and the shelf of cases.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, getCase, resetCase, ask, loadCase, AVAILABLE_CASES, TOTAL_CASES, picture, face, toast } = CCB;

  async function renderBoard(root) {
    const files = await Promise.all(AVAILABLE_CASES.map(loadCase));
    const fresh = async (file) => { if (await ask({ title: 'Start this case again?', body: [el('p', {}, 'Everything you found in it is lost.')], buttons: [{ label: 'Keep it', value: false, primary: true }, { label: 'Start again', value: true }] })) { resetCase(file.id); toast('The case is back on the shelf.'); renderBoard(root); } };
    fill(root, el('div.title', {},
      el('div.title-room', { 'aria-hidden': 'true' }, el('picture', {}, el('source', { media: '(orientation: portrait)', srcset: 'assets/office/p-eve.webp' }), el('img', { src: 'assets/office/l-eve.webp', alt: '', draggable: false })), el('i.title-rain'), el('i.title-glow')),
      el('header', {}, el('h1', {}, 'COLD CASE', el('br'), 'BUREAU'), el('p', {}, 'Your office. Your team. One box off the shelf.')),
      el('div.shelves', {}, files.map((file) => {
        const c = getCase(file.id); const begun = c.introSeen; const won = c.status === 'solved';
        return el('article.casefile', {}, el('div.casefile-tab', {}, `${file.number}  ${file.kind ?? ''}`), el('div.casefile-in', {}, el('div.casefile-art', {}, picture(file.id, file.cover ?? 'slip', ''), el('figure.polaroid', {}, face(file.victim.look, { bg: '#56685f' }), el('figcaption', {}, file.victim.name.split(' ')[0]))),
          el('div.casefile-text', {}, el('small', {}, file.location), el('h2', {}, file.title), el('p', {}, file.summary),
            el('div.shelf-acts', {}, el('a.btn.is-hot', { href: `#${file.id}` }, won ? 'Open the solved file' : begun ? `Continue, ${file.days[c.day - 1].brief.title}` : 'Take the case'), begun ? el('button.btn', { type: 'button', onclick: () => fresh(file) }, 'Start again') : null))), won ? el('b.solved', {}, 'SOLVED') : null);
      })),
      el('p.locked', {}, `${TOTAL_CASES - AVAILABLE_CASES.length} more boxes are still sealed.`)));
  }
  Object.assign(CCB, { renderBoard });
})();
