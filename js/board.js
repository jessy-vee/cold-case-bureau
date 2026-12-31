// The case board: the drawer of files shown when the game opens.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    AVAILABLE_CASES, TOTAL_CASES, credibility, finalScore, loadCase, getSave, resetCase, ask, el, stampMark, playIntro,
  } = CCB;

  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    document.getElementById('install-btn')?.removeAttribute('hidden');
  });

  function folder(file) {
    const progress = getSave().cases[file.id];
    const solved = progress?.status === 'solved';
    const started = Boolean(progress);
    let status = 'Not started';
    if (solved) {
      const score = finalScore(file, progress);
      status = `Solved. ${score.rank}, ${score.total} of 100.`;
    } else if (started) {
      status = `Open. ${progress.found.length} of ${file.findings.length} findings. Credibility ${credibility(progress)}.`;
    }

    return el('article.folder', {},
      el('p.folder-tab', {}, `Case ${file.number}`),
      solved ? stampMark('verified', 'Solved', file.id) : null,
      el('h2', {}, file.title),
      el('p.folder-meta', {}, `${file.location}. Opened ${file.openedOn}, reopened ${file.reopenedOn}.`),
      el('p.folder-summary', {}, file.summary),
      el('p.folder-status', {}, status),
      el('div.folder-actions.gap-2', {},
        el('a.btn.btn-primary', { href: `#${file.id}` }, solved ? 'Review the file' : started ? 'Continue' : 'Open the file'),
      started ? el('button.btn', { type: 'button', onclick: () => playIntro(file) }, 'Watch the intro') : null,
        started ? el('button.btn', {
          type: 'button',
          onclick: async () => {
            const answer = await ask({
              title: 'Start this case again?',
              body: [el('p', {}, 'Your findings, stamps and notes for this case will be erased. Export a save first if you want to keep them.')],
              buttons: [{ label: 'Keep my progress', value: 'no', primary: true }, { label: 'Erase and restart', value: 'yes' }],
            });
            if (answer === 'yes') resetCase(file.id);
          },
        }, 'Start again') : null));
  }

  async function renderBoard(root) {
    const files = await Promise.all(AVAILABLE_CASES.map(loadCase));
    const empty = Array.from({ length: TOTAL_CASES }, (_, i) => `case${String(i + 1).padStart(2, '0')}`)
      .filter((id) => !AVAILABLE_CASES.includes(id));

    root.replaceChildren(el('div.board', {},
      el('div.board-files', {}, files.map(folder)),
      el('aside.drawer', { 'aria-label': 'Files not available yet' },
        empty.map((id) => el('p.drawer-tab', {}, el('span', {}, `Case ${id.slice(4)}`), el('span', {}, 'Not filed yet'))),
        el('p.drawer-tab', {}, el('span', {}, 'Endless cases'), el('span', {}, 'Not built yet'))),
      el('footer.board-foot.gap-2', {},
        el('button.btn', { id: 'install-btn', type: 'button', hidden: !installPrompt, onclick: () => installPrompt?.prompt() }, 'Install as an app'),)));
  }

  Object.assign(CCB, {
    renderBoard,
  });
})();
