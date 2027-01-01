// The player's own phone: what the team reports, orders to give, theories on
// hold, and who everybody is.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, face, picture, jobState, playSound } = CCB;
  const TABS = [['feed', 'Messages'], ['orders', 'Orders'], ['hold', 'On hold'], ['people', 'People']];

  // host: { file, state(), update(fn), order(job), bring(person), nudge(), reopen(id), who(id) }
  function createPhone(host) {
    const { file } = host; let tab = 'feed';
    const body = el('div.phone-body'); const tabs = el('div.phone-tabs', { role: 'tablist' });
    const node = el('section.phone', { 'aria-label': 'Your phone', hidden: true }, el('div.phone-case', {}, el('header', {}, el('b', {}, 'BUREAU PHONE'), el('button.btn', { type: 'button', onclick: close }, 'Put away')), tabs, body));
    node.addEventListener('click', (e) => { if (e.target === node) close(); });

    function feed() {
      const s = host.state();
      fill(body, el('div.feed', {}, s.feed.map((m, i) => {
        const who = host.who(m.from); const same = s.feed[i - 1]?.from === m.from && !m.me;
        return el(`div.text${m.me ? '.me' : ''}${same ? '.same' : ''}`, {}, m.me || same ? null : who.look ? face(who.key, who.look, { width: 40, height: 46, bg: '#3d4a44' }) : el('i.nobody', {}, '?'),
          el('div', {}, m.me || same ? null : el('b', {}, who.name), el('p', {}, m.text), m.img ? picture(file.id, m.img, 'Photo') : null));
      })), el('div.feed-foot', {}, el('button.btn', { type: 'button', onclick: () => { host.nudge(); draw(); } }, `I'm stuck${host.nudgeCost() ? ` ($${host.nudgeCost()})` : ''}`)));
      body.scrollTop = body.scrollHeight;
    }
    function orders() {
      const s = host.state();
      const open = file.jobs.filter((j) => jobState(file, s, j) === 'open'); const busy = Object.entries(s.jobs).filter(([, j]) => j.left > 0);
      const busyWho = new Set(busy.map(([id]) => host.jobOf(id).who));
      const card = (j) => { const who = host.who(j.who); const off = busyWho.has(j.who); return el('button.order', { type: 'button', disabled: off, onclick: () => { host.order(j); draw(); } }, face(who.key, who.look, { width: 40, height: 46, bg: '#3d4a44' }), el('span', {}, el('b', {}, j.label), el('small', {}, off ? `${who.name.split(' ').at(-1)} is busy` : `Send ${who.name}`))); };
      const met = Object.keys(file.people).filter((p) => s.visited.includes(`met:${p}`) && !s.queue.slice(s.qi).some((q) => file.visits.find((v) => v.id === q)?.person === p || q === `again:${p}`) && !(s.jobs[`bring:${p}`]?.left > 0));
      fill(body, el('div.orders', {},
        busy.length ? [el('h4', {}, 'Out on a job'), busy.map(([id, j]) => { const job = host.jobOf(id); return el('div.order.is-busy', {}, el('span', {}, el('b', {}, job.label), el('small', {}, `${host.who(job.who).name}. Back soon.`)), el('i.bar', { style: `--p:${100 - (j.left / CCB.JOB_BEATS) * 100}%` })); })] : null,
        el('h4', {}, 'Give an order'), open.length ? open.map(card) : el('p.quiet', {}, 'Nothing to send anyone for right now. New orders appear when you prove something or find something.'),
        met.length ? [el('h4', {}, 'Bring somebody back in'), el('div.faces', {}, met.map((p) => { const who = file.people[p]; return el('button.who', { type: 'button', disabled: busyWho.has('lomax'), onclick: () => { host.bring(p); draw(); } }, face(`${file.id}/person-${p}`, who.look, { bg: '#3d4a44' }), el('small', {}, who.name)); })), busyWho.has('lomax') ? el('p.quiet', {}, 'Lomax fetches people, and Lomax is out.') : null] : null));
    }
    function hold() {
      const s = host.state();
      fill(body, el('div.orders', {}, el('h4', {}, 'Waiting for your decision'), s.hold.length ? s.hold.map((id) => { const t = host.held(id); return el('button.order', { type: 'button', onclick: () => { close(); host.reopen(id); } }, face(host.who(t.who).key, host.who(t.who).look, { width: 40, height: 46, bg: '#3d4a44' }), el('span', {}, el('b', {}, host.who(t.who).name), el('small', {}, t.text))); }) : el('p.quiet', {}, 'Theories you put on hold wait here until you approve them or throw them out.')));
    }
    function people() {
      const s = host.state();
      const cleared = new Set(s.exhibits.flatMap((id) => file.exhibits.find((x) => x.id === id)?.clears ?? []));
      const card = (key, p, known, note) => el('div.card', {}, known ? face(key, p.look, { bg: '#3d4a44' }) : el('div.face.blank', {}, '?'), el('div', {}, el('b', {}, p.name), el('small', {}, p.role), ...(p.stats ?? []).map((t) => el('small', {}, t)), note ? el('em', {}, note) : null));
      fill(body, el('div.cards', {}, card(`${file.id}/victim`, { ...file.victim, role: file.victim.detail }, true), el('h4', {}, 'Everyone in the file'), Object.entries(file.people).filter(([id]) => s.visited.includes(`met:${id}`) || file.docs.some((d) => d.person === id && s.docs.includes(d.id)) || s.docs.includes('incident') && ['dembrow', 'pruett'].includes(id)).map(([id, p]) => card(`${file.id}/person-${id}`, p, true, cleared.has(id) ? 'Could not have done it' : null)),
        el('h4', {}, 'Your side of the glass'), Object.entries(file.team).map(([id, p]) => card(`${file.id}/person-${id}`, p, true))));
    }
    function draw() {
      fill(tabs, TABS.map(([id, label]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), onclick: () => { tab = id; playSound('switch'); draw(); } }, label, id === 'hold' && host.state().hold.length ? ` ${host.state().hold.length}` : '')));
      ({ feed, orders, hold, people })[tab]();
    }
    function open(at) { if (at) tab = at; node.hidden = false; host.update((s) => { s.unread = 0; }); draw(); }
    function close() { node.hidden = true; host.closed(); }
    return { node, open, close, refresh: () => { if (!node.hidden) draw(); } };
  }
  Object.assign(CCB, { createPhone });
})();
