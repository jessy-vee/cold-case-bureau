// The title screen and the shelf of cases.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, getCase, resetCase, ask, loadCase, AVAILABLE_CASES, TOTAL_CASES, picture, face, toast } = CCB;

  async function renderBoard(root) {
    const files = await Promise.all(AVAILABLE_CASES.map(loadCase));
    const fresh = async (file) => { if (await ask({ title: 'Start this case again?', body: [el('p', {}, 'Everything you found in it is lost.')], buttons: [{ label: 'Keep it', value: false, primary: true }, { label: 'Start again', value: true }] })) { resetCase(file.id); toast('The case is back on the shelf.'); renderBoard(root); } };
    fill(root, el('div.title', {},
      el('header', {}, el('h1', {}, 'COLD CASE', el('br'), 'BUREAU'), el('p', {}, 'Window 3. Your team. Five days.')),
      files.map((file) => {
        const c = getCase(file.id); const begun = c.introSeen; const won = c.status === 'solved';
        return el('article.shelf', {}, el('div.shelf-art', {}, picture(file.id, file.cover ?? 'slip', ''), el('div.shelf-faces', {}, Object.entries(file.people).map(([id, p]) => face(`${file.id}/person-${id}`, p.look, { bg: null })))),
          el('div.shelf-text', {}, el('small', {}, `Case ${file.number}. ${file.location}`), el('h2', {}, file.title), el('p', {}, file.summary),
            el('div.shelf-acts', {}, el('a.btn.is-hot', { href: `#${file.id}` }, won ? 'Open the solved file' : begun ? `Continue, ${file.days[c.day - 1].brief.title}` : 'Take the case'), begun ? el('button.btn', { type: 'button', onclick: () => fresh(file) }, 'Start again') : null)));
      }),
      el('p.locked', {}, `Cases ${AVAILABLE_CASES.length + 1} to ${TOTAL_CASES} are still sealed.`)));
  }
  Object.assign(CCB, { renderBoard });
})();
