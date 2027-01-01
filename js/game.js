// A case from the first morning to the last: who comes to your office, what the
// phone does, where you go at night, and how it can end.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    el, fill, toast, ask, getCase, updateCase, createStage, createDesk, createPhone, createOffice, createComputer, createRecords, createPlayer, openCourt, visitPlace, readPair, grounded, nudgeFor, jobState, placeOpen, isOpen, allLines, face, picture, thumb, playSound, startHum, shake, nap, prefs, stopPlayback, TRUST, PATIENCE, JOB_BEATS, PAY, hash,
  } = CCB;
  let live = 0;
  function closeGame() { live += 1; stopPlayback(); }

  function openGame(root, file) {
    live += 1; const mine = live; const alive = () => mine === live;
    const s = () => getCase(file.id);
    const update = (fn, quiet) => { updateCase(file.id, fn, { quiet }); hud(); };
    const byId = (list, id) => list.find((x) => x.id === id);
    const day = () => file.days[s().day - 1];
    const who = (id) => {
      if (id === 'unknown' || (!file.people[id] && !file.team[id])) return { name: id === 'unknown' || !id ? 'Unknown number' : id, role: '', look: null, key: id, voice: file.voice.unknown };
      return { key: id, ...(file.people[id] ?? file.team[id]) };
    };

    /* ---------- Building the screen ---------- */

    const bar = el('div.hud'); const stage = createStage(); const field = el('div.field', { hidden: true }); const over = el('div.over', { hidden: true });
    const dock = el('nav.dock', { 'aria-label': 'Your things' });
    const desk = createDesk({ file, state: s, update, combine });
    const phone = createPhone({ file, state: s, update, who, order, bring, nudge, nudgeCost, jobOf, closed: hud });
    const hub = createOffice({ computer: () => computer.open(hud), phone: () => phone.open(s().unread ? 'feed' : undefined), notes: () => records.notes(hud), cabinet: () => desk.open(), shelf: () => records.shelf(hud), board: () => records.board(hud), door: () => knock?.() });
    const main = el('div.main', {}, el('div.left', {}, stage.node, field), desk.node, hub.node);
    const node = el('div.game', {}, bar, main, dock, phone.node, over);
    const computer = createComputer(node, { file, state: s, update: (fn) => update(fn), addDocs: (ids) => addDocs(ids), openPaper: (id) => desk.open(id), onFound: () => { desk.refresh(); hud(); } });
    const records = createRecords(node, { file, state: s, who, held, reopen, bring, canBring: (p) => phone.canBring(p), openSource: (ref) => desk.openSource(ref), court: (p) => court(p) });
    fill(root, node);

    /* ---------- The office between visits ---------- */

    let knock = null; let door = null; let line = '';
    function drawHub() {
      const c = s(); const eve = c.phase === 'evening';
      hub.show({ time: eve ? 'eve' : 'day', door, line, clock: eve ? 17 + (day().hours - c.hours) * 1.5 : 9 + (c.queue.length ? (c.qi / c.queue.length) * 8 : 0),
        counts: { phone: c.unread, notes: records.holding(), cabinet: desk.unread(), computer: CCB.offeredSearches(file, c).filter((w) => w.docs || w.tip).length }, hot: [...(door ? ['door'] : []), ...(c.unread ? ['phone'] : [])] });
    }
    // You sit at your desk until you open the door. Everything in the room can be used first.
    function sit(at, text) {
      door = at; line = text; stage.node.hidden = true; field.hidden = true; main.classList.add('is-hub'); drawHub(); hud();
      return new Promise((go) => { knock = () => { knock = null; playSound('door'); go(); }; });
    }
    function stand() { door = null; main.classList.remove('is-hub'); hub.hide(); desk.close(); phone.close(); computer.close(); records.closeAll(); stage.node.hidden = false; }

    function hud() {
      if (!alive()) return;
      const c = s();
      const waiting = Math.max(0, c.queue.length - c.qi);
      const state = c.phase === 'day' ? `${waiting} to see` : c.phase === 'evening' ? `${c.hours} ${c.hours === 1 ? 'hour' : 'hours'} left` : '';
      fill(bar, el('div', {}, el('b', {}, day().date.split(' ')[0]), el('small', {}, `Day ${c.day} of ${file.days.length}`)), el('span', {}, state), el('span.cash', {}, `$${c.money}`), el('span.trust', { role: 'img', 'aria-label': `Trust: ${c.trust} of ${TRUST}`, title: 'Trust. Lose it all and you lose the day.' }, Array.from({ length: TRUST }, (_, i) => el('i', { class: i < c.trust ? 'on' : '' }))));
      const papers = desk.unread();
      const b = (label, icon, count, run, cls = '') => el(`button${cls}`, { type: 'button', onclick: run }, el('i', { 'aria-hidden': 'true' }, icon), el('span', {}, label), count ? el('em', {}, count) : null);
      fill(dock, b('Phone', '☎', c.unread, () => phone.open(c.unread ? 'feed' : undefined)), b('Case file', '▤', papers, () => desk.open()), b('Notes', '✎', records.holding(), () => records.notes(hud)), b('Charge', '⚖', 0, () => court(), '.is-charge'));
      node.classList.toggle('is-evening', c.phase !== 'day');
      if (!hub.node.hidden) drawHub();
    }

    /* ---------- The phone ---------- */

    function text(from, body, img) {
      update((c) => { c.feed.push({ from, text: body, img: img ?? '', me: false }); c.feed = c.feed.slice(-120); c.unread += 1; });
      playSound('buzz'); shake([30, 50, 30]);
      dock.firstElementChild?.classList.add('jump'); phone.refresh();
      toast(`${who(from).name}: ${body}`, { ms: 3600 });
    }
    function jobOf(id) { return (id.startsWith('bring:') ? { id, who: file.bring.who, label: `${file.bring.label} ${file.people[id.slice(6)].name}`, docs: [] } : byId(file.jobs, id)); }
    function order(job) {
      update((c) => { c.jobs[job.id] = { left: JOB_BEATS }; c.feed.push({ from: '', text: job.label, img: '', me: true }); });
      playSound('mark');
      update((c) => { c.feed.push({ from: job.who, text: file.replies[job.who] ?? '', img: '', me: false }); }, true);
    }
    function bring(p) { order(jobOf(`bring:${p}`)); }
    function nudgeCost() { return s().nudged.includes(`day${s().day}`) ? PAY.nudge : 0; }
    function nudge() {
      const cost = nudgeCost();
      if (cost > s().money) { text('rusk', file.partner.broke); return; }
      const n = nudgeFor(file, s()); let line = n.text;
      if (n.job) line = file.partner.job.replace('{job}', n.job.label.replace(/^Warrant: /, 'Get a warrant for '));
      if (n.place) line = file.partner.place.replace('{place}', n.place.name);
      update((c) => { c.money -= cost; c.nudged.push(`day${c.day}`); if (n.x) c.nudged.push(n.x); c.feed.push({ from: '', text: file.partner.ask, img: '', me: true }); c.feed.push({ from: file.partner.who, text: line, img: '', me: false }); });
    }

    // A call that has to be answered. Resolves when it is over. Missed calls become voicemail.
    // One conversation at a time: calls wait for a talk to end, and a talk cannot start over a call.
    let talking = false;
    async function call(from, lines) {
      while (talking) { await nap(200); if (!alive()) return; }
      talking = true;
      if (node.querySelector('.gain')) { await nap(1900); if (!alive()) return; } // Let the last find be read first.
      const w = who(from); let timer; let beep;
      const ringing = el('div.ringing', {}, w.look ? face(w.look, { bg: '#1f2f33' }) : el('div.face.blank', {}, '?'), el('b', {}, w.name), el('small', {}, 'is calling'));
      const answer = await new Promise((go) => {
        fill(over, ringing); over.hidden = false; over.className = 'over is-ringing';
        ringing.append(el('div.acts', {}, el('button.btn.is-no', { type: 'button', onclick: () => go(false) }, 'Let it ring'), el('button.btn.is-go', { type: 'button', autofocus: true, onclick: () => go(true) }, 'Answer')));
        const ring = () => { if (!alive()) { clearInterval(beep); return; } playSound('ring'); shake([120, 60, 120]); };
        ring(); beep = setInterval(ring, 2200); timer = setTimeout(() => go(false), 14000);
      });
      clearInterval(beep); clearTimeout(timer);
      if (!alive()) return;
      if (answer) {
        const line = createStage(); fill(over, line.node); over.className = 'over is-call';
        line.scene('phone'); line.enter(w.look ? w : { ...w, look: 'team/shadow' });
        if (!w.look) line.node.classList.add('is-shadow');
        for (const l of lines) { if (/foghorn/i.test(l)) playSound('horn'); await line.say(l); if (!alive()) return; }
        await line.choose([{ label: 'Hang up', value: 1 }]);
      }
      over.hidden = true; fill(over); talking = false;
      update((c) => { for (const l of lines) c.feed.push({ from, text: answer ? l : `Voicemail: ${l}`, img: '', me: false }); if (!answer) c.unread += lines.length; });
    }

    /* ---------- Trust and proof ---------- */

    function trust(n) {
      update((c) => { c.trust = Math.max(0, Math.min(TRUST, c.trust + n)); });
      if (n < 0) { playSound('bad'); shake([80, 40, 80]); node.classList.remove('quake'); void node.offsetWidth; node.classList.add('quake'); }
      bar.querySelector('.trust')?.classList.add(n < 0 ? 'lost' : 'won');
      return s().trust <= 0;
    }
    // Puts an exhibit on the record and says what it opened up.
    function gain(x) {
      if (s().exhibits.includes(x.id)) return;
      const before = openings();
      update((c) => { c.exhibits.push(x.id); c.hold = c.hold.filter((id) => id !== x.id); });
      playSound('slam'); setTimeout(() => playSound('good'), 260); shake([60, 40, 120]);
      const card = el(`div.gain${x.big ? '.is-big' : ''}`, {}, el('small', {}, 'On the record'), el('b', {}, x.title));
      node.querySelectorAll('.gain').forEach((n) => n.remove()); node.append(card); setTimeout(() => card.remove(), 2300);
      announce(before); desk.refresh();
    }
    function openings() { const c = s(); return new Set([...file.jobs.filter((j) => jobState(file, c, j) === 'open').map((j) => `Order: ${j.label}`), ...file.places.filter((p) => placeOpen(file, c, p)).map((p) => `Place: ${p.name}`)]); }
    function announce(before) { const fresh = [...openings()].filter((x) => !before.has(x)); if (fresh.length) setTimeout(() => alive() && toast(`New. ${fresh.join('. ')}`, { tone: 'good', ms: 5200 }), 1500); }
    const addDocs = (ids) => { const before = openings(); update((c) => { for (const d of ids) if (!c.docs.includes(d)) c.docs.push(d); }); desk.refresh(); announce(before); };

    /* ---------- Somebody puts two things together for you ---------- */

    const speaker = (x) => file.voices[x.id] ?? (x.inside ? 'harlan' : hash(x.id) % 2 ? 'lomax' : 'rusk');
    // One theory, on any stage. Returns false if it cost the last of the trust.
    async function theory(on, t, w, { greeted } = {}) {
      if (!greeted) for (const l of t.greet ?? []) await on.say(l);
      if (t.gives) addDocs(t.gives);
      let last; for (const l of t.say) last = await on.say(l);
      if (t.img) on.show(picture(file.id, t.img, ''));
      const clips = t.cites.map((ref) => desk.clip(ref));
      if (clips.length) on.show(...clips);
      if (t.print) on.show(...t.cites.map((ref) => printCard(ref)));
      if (t.speech) { await on.choose([{ label: 'Understood', value: 1 }]); await on.say(t.yes); update((c) => { c.decided.push(t.id); }); return; }
      const v = await on.choose([{ label: 'Reject', value: 'no', kind: 'no' }, { label: 'Hold', value: 'hold', kind: 'hold' }, { label: 'Approve', value: 'yes', kind: 'yes' }]);
      on.mark(last, { yes: 'APPROVED', no: 'REJECTED', hold: 'ON HOLD' }[v], v); await nap(450);
      update((c) => { c.stamps[t.id] = v; c.hold = c.hold.filter((id) => id !== t.id); if (v === 'hold') c.hold.push(t.id); else if (!t.free) c.decided.push(t.id); });
      if (v === 'hold') { await on.say(file.replies.hold); return; }
      if (v === 'yes') {
        on.react('nod'); if (t.yes) await on.say(t.yes);
        if (t.sound) { if (t.x) gain(byId(file.exhibits, t.x)); if (t.trust) trust(1); } else update((c) => { c.calls.push({ from: t.print ? 'ines' : 'sandoval', lines: t.fallout }); });
        return;
      }
      await on.say(t.no ?? file.replies.no);
      if (!t.sound) { playSound('good'); if (s().trust < TRUST) trust(1); await on.say(file.replies.caught, { as: 'note' }); }
    }
    const printCard = (ref) => { const latent = ref.startsWith('latent'); const p = latent ? byId(file.docs, 'latent').blocks.find((b) => b.latent).latent : ref.split('.pr-')[1]; return el(`div.print${latent ? '.is-latent' : ''}`, {}, thumb(file.people[p].print, { worn: latent }), el('small', {}, latent ? 'From her phone' : file.people[p].name)); };

    function toTheory(hit, a, b) {
      if (hit.kind === 'exhibit') return { id: hit.x.id, who: speaker(hit.x), say: [hit.x.text], cites: [a, b], sound: true, x: hit.x.id, free: true };
      if (hit.kind === 'decoy') return { id: hit.decoy.id, who: hit.decoy.who, say: [hit.decoy.say], cites: [a, b], sound: false, no: hit.decoy.no, fallout: hit.decoy.fallout, free: true };
      return { id: `print:${a}|${b}`, who: 'ines', say: [file.prints.say], cites: [a, b], print: true, sound: hit.same, x: hit.same ? (file.prints.x ?? 'x-print') : undefined, no: file.prints.no, yes: file.prints.yes, fallout: file.prints.fallout, free: true };
    }
    async function combine(a, b) {
      if (talking || !over.hidden) { toast('One thing at a time. Somebody is talking to you.'); return; } talking = true; desk.close();
      const hit = readPair(file, s(), a, b); const on = createStage();
      over.className = 'over is-call'; over.hidden = false; fill(over, on.node); on.scene('office');
      const end = async (from, line) => { on.enter(who(from)); if (line) await on.say(line); await on.choose([{ label: 'Back to work', value: 1 }]); };
      if (hit.kind === 'none') await end(['rusk', 'lomax'][hash(a + b) % 2], file.replies.none[hash(b + a) % file.replies.none.length]);
      else if (hit.kind === 'known') await end('lomax', file.replies.known);
      else if (hit.kind === 'remark') await end('lomax', hit.text);
      else { const t = toTheory(hit, a, b); on.enter(who(t.who)); await theory(on, t, who(t.who)); await nap(500); }
      if (!alive()) return;
      over.hidden = true; fill(over); talking = false; desk.refresh(); hud(); checkFall();
    }
    function held(id) { const t = byId(file.theories, id); if (t) return { who: t.who, text: t.say.at(-1) }; if (id.startsWith('print:')) return { who: 'ines', text: file.prints.say }; const x = byId(file.exhibits, id); if (x) return { who: speaker(x), text: x.text }; const d = byId(file.decoys, id); return { who: d.who, text: d.say }; }
    async function reopen(id) {
      if (talking || !over.hidden) return; talking = true;
      let t = byId(file.theories, id); if (t) t = { ...t, greet: [] };
      if (!t) { let a; let b; if (id.startsWith('print:')) [a, b] = id.slice(6).split('|'); else { const src = byId(file.exhibits, id) ?? byId(file.decoys, id); const own = allLines(file, s()); for (const [l, r] of src.pairs) { a = l.find((i) => own[i]); b = r.find((i) => own[i]); if (a && b) break; } } t = toTheory(readPair(file, s(), a, b), a, b); }
      const on = createStage(); over.className = 'over is-call'; over.hidden = false; fill(over, on.node); on.scene('office'); on.enter(who(t.who));
      await theory(on, t, who(t.who)); await nap(500); if (!alive()) return;
      over.hidden = true; fill(over); talking = false; hud(); checkFall();
    }

    /* ---------- At the window ---------- */

    async function interview(v, back) {
      const w = who(v.person); stage.scene('office'); stage.enter(w);
      let patience = PATIENCE; const hearts = () => fill(stage.extra, el('span.hearts', { role: 'img', 'aria-label': `Patience ${patience} of ${PATIENCE}` }, Array.from({ length: PATIENCE }, (_, i) => el('i', { class: i < patience ? 'on' : '' })))); hearts();
      update((c) => { if (!c.visited.includes(`met:${v.person}`)) c.visited.push(`met:${v.person}`); }, true);
      if (v.hands) { addDocs(v.hands); }
      for (const l of back ? [file.again[v.person]] : v.greet) { await stage.say(l); if (!alive()) return; }
      if (v.hands) stage.show(...v.hands.map((d) => el('div.clip', {}, el('b', {}, `Handed over: ${byId(file.docs, d).title}`))));
      if (s().day >= 3 && !s().cards.includes(v.person)) { update((c) => c.cards.push(v.person)); playSound('mark'); stage.show(el('div.print', {}, thumb(file.people[v.person].print), el('small', {}, 'Thumbprint taken'))); }

      const claims = file.visits.filter((x) => x.person === v.person && (back || x === v)).flatMap((x) => x.claims.map((c) => ({ ...c, ref: `${x.id}.${c.id}`, visit: x })));
      for (const c of claims) {
        if (s().heard.includes(c.ref) && s().stamps[c.ref]) continue;
        if (!isOpen(file, s(), c.needs) || (back && !s().decided.includes(c.visit.id))) continue;
        if (patience <= 0) break;
        await stage.say(c.q, { as: 'me' });
        const bubble = await stage.say(c.text); if (!alive()) return;
        update((x) => { if (!x.heard.includes(c.ref)) x.heard.push(c.ref); }, true); desk.refresh();
        if (c.offer) { await offer(c, bubble); continue; }
        const stampOn = (val) => { bubble.querySelector('.mark')?.remove(); stage.mark(bubble, { yes: 'BELIEVED', no: 'DOUBTED', hold: 'ON HOLD' }[val], val); update((x) => { x.stamps[c.ref] = val; }); };
        const a = await stage.choose([{ label: 'Doubt', value: 'no', kind: 'no' }, { label: 'Hold', value: 'hold', kind: 'hold' }, { label: 'Believe', value: 'yes', kind: 'yes' }]);
        stampOn(a);
        if (a === 'no') {
          stage.react('hit'); await stage.say(c.doubt ?? file.replies.pushback); let more = true;
          while (more && patience > 0 && alive()) {
            const go = await stage.choose([{ label: 'Let it go', value: false }, { label: 'Show them proof', value: true }]);
            if (!go) { more = false; break; }
            const ref = await desk.prove(w.name, c.text); if (!alive()) return;
            if (!ref) continue;
            stage.show(el('div.clip.is-slam', {}, el('b', {}, allLines(file, s())[ref]))); playSound('slam'); shake(90); stage.node.classList.remove('jolt'); void stage.node.offsetWidth; stage.node.classList.add('jolt');
            const hit = readPair(file, s(), c.ref, ref);
            if (hit.kind === 'exhibit' || hit.kind === 'known') { await crack(v.person, hit.x); more = false; } else {
              patience -= 1; hearts(); playSound('bad');
              await stage.say(hit.kind === 'remark' ? hit.text : patience ? file.replies.miss[hash(ref) % file.replies.miss.length] : file.replies.out, { as: hit.kind === 'remark' ? 'note' : 'them' });
            }
          }
        }
      }
      // The floor is open: anything already on the record can be put in front of them.
      while (patience > 0 && alive()) {
        const items = s().exhibits.map((id) => byId(file.exhibits, id)).filter((x) => !s().reacts.includes(`${v.person}:${x.id}`));
        const go = await stage.choose([{ label: 'Show them evidence', value: true, off: !items.length }, { label: 'Let them go', value: false }]);
        if (!go) break;
        const x = await pickExhibit(items, w.name); if (!x) continue;
        stage.show(el('div.clip.is-slam', {}, el('b', {}, x.title))); playSound('slam'); shake(60);
        if (file.reacts[v.person]?.[x.id]) await crack(v.person, x);
        else { patience -= 1; hearts(); await stage.say(patience ? file.replies.shrug[hash(x.id + v.person) % file.replies.shrug.length] : file.replies.out); update((c) => c.reacts.push(`${v.person}:${x.id}`), true); }
      }
      if (!alive()) return;
      if (!back && patience > 0) await stage.say(v.leave);
      update((c) => { if (!c.decided.includes(v.id)) c.decided.push(v.id); });
      await stage.leave();
    }
    async function crack(person, x) {
      stage.react('hit'); gain(x);
      const line = file.reacts[person]?.[x.id]; await nap(500);
      await stage.say(line ?? file.replies.cornered[hash(x.id) % file.replies.cornered.length]);
      const before = openings();
      update((c) => { const k = `${person}:${x.id}`; if (!c.reacts.includes(k)) c.reacts.push(k); }); announce(before);
      const gives = (file.reactGives[person]?.[x.id] ?? []).filter((d) => !s().docs.includes(d) && d !== 'atm');
      if (gives.length) { addDocs(gives); stage.show(...gives.map((d) => el('div.clip', {}, el('b', {}, `Handed over: ${byId(file.docs, d).title}`)))); }
      await nap(400);
    }
    async function offer(c, bubble) {
      const a = await stage.choose([{ label: c.offer.no, value: 'no', kind: 'no' }, { label: c.offer.yes, value: 'yes', kind: 'yes' }]);
      stage.mark(bubble, a === 'yes' ? 'TAKEN' : 'REFUSED', a); update((x) => { x.stamps[c.ref] = a; if (a === 'yes') x.money += c.offer.money; });
      await stage.say(a === 'yes' ? c.offer.taken : c.offer.refused);
      if (a === 'yes') trust(-2); else if (s().trust < TRUST) trust(1);
    }
    const pickExhibit = (items, name) => new Promise((go) => {
      const box = el('div.picker', { role: 'dialog', 'aria-label': 'Your record' }, el('header', {}, el('b', {}, `Show ${name}`), el('button.btn', { type: 'button', onclick: () => { box.remove(); go(null); } }, 'Back')), el('div.picks', {}, items.slice().reverse().map((x) => el('button.proof', { type: 'button', onclick: () => { box.remove(); go(x); } }, el('b', {}, x.title), el('p', {}, x.text)))));
      node.append(box);
    });

    /* ---------- The handover, and people with tips ---------- */

    // The officer who had the case first goes through it with you, one witness at a time.
    async function handover() {
      stage.scene('office'); let last = '';
      for (const [i, b] of file.handover.entries()) {
        const w = who(b.who); if (last !== b.who) { if (last) await stage.leave(); stage.enter(w); last = b.who; } else stage.clear();
        if (b.person) { const p = file.people[b.person]; stage.show(el('div.witness', {}, face(p.look, { alt: p.name, bg: '#56685f' }), el('div', {}, el('small', {}, b.title), el('b', {}, p.name), el('span', {}, p.role), (p.stats ?? []).map((t) => el('small', {}, t))))); playSound('paper'); update((c) => { if (!c.visited.includes(`met:${b.person}`)) c.visited.push(`met:${b.person}`); }, true); }
        if (b.img) stage.show(picture(file.id, b.img, b.alt ?? ''));
        for (const l of b.say) { await stage.say(l); if (!alive()) return; }
        for (const id of b.docs ?? []) {
          const d = byId(file.docs, id); addDocs([id]); const audio = d.blocks.find((x) => x.t === 'audio');
          if (audio) { const own = d.blocks.filter((x) => audio.ids.includes(x.id)); stage.show(el('div.tape', {}, el('b', {}, d.title), createPlayer({ audio: audio.audio, label: audio.label, length: audio.length, cues: audio.cues, lines: own.map((x) => x.text) }, () => {}))); update((c) => { if (!c.read.includes(id)) c.read.push(id); }, true); } else stage.show(el('div.clip', {}, el('b', {}, `In your cabinet: ${d.title}`)));
        }
        await stage.choose([{ label: i === file.handover.length - 1 ? 'Ask the sergeant' : b.person ? 'Next witness' : 'Go on', value: 1 }]); stopPlayback(); if (!alive()) return;
      }
      await stage.leave();
    }

    // Somebody off the street with a story. Real, made up, or paid for.
    async function tip(t) {
      const R = file.tipReplies; const w = { name: t.name, role: t.role, look: t.look, voice: t.voice }; const key = `tip:${t.id}`;
      stage.scene('office'); stage.enter(w); update((c) => { if (!c.seen.includes(key)) c.seen.push(key); }, true);
      let patience = PATIENCE; const hearts = () => fill(stage.extra, el('span.hearts', { role: 'img', 'aria-label': `Patience ${patience} of ${PATIENCE}` }, Array.from({ length: PATIENCE }, (_, i) => el('i', { class: i < patience ? 'on' : '' })))); hearts();
      for (const l of t.greet) { await stage.say(l); if (!alive()) return; }
      const asked = new Set(); let open = false;
      for (const l of t.lines) { const bubble = await stage.say(l.text); if (!alive()) return; bubble.classList.add('can-ask'); bubble.setAttribute('role', 'button'); bubble.tabIndex = 0; const go = () => { if (open && !asked.has(l.id)) { bubble.classList.add('is-asked'); stage.pick({ ask: l }); } }; bubble.addEventListener('click', go); bubble.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); }
      await stage.say(R.intro, { as: 'note' });
      const lastDay = Boolean(day().last); let cracked = false; let verdict = '';
      while (!verdict && alive()) {
        open = true;
        const a = await stage.choose([{ label: R.look, value: 'look' }, { label: R.prove, value: 'prove' }, { label: R.refuse, value: 'no', kind: 'no' }, ...(lastDay ? [] : [{ label: R.hold, value: 'hold', kind: 'hold' }]), { label: R.accept, value: 'yes', kind: 'yes' }]);
        open = false; if (!alive()) return;
        if (a?.ask) { asked.add(a.ask.id); await stage.say(a.ask.ask); } else if (a === 'look') await new Promise((go) => { computer.open(go); }); else if (a === 'prove') {
          const ref = await desk.prove(t.name, t.lines.map((l) => l.text).join(' ')); if (!alive()) return; if (!ref) continue;
          stage.show(el('div.clip.is-slam', {}, el('b', {}, allLines(file, s())[ref]))); playSound('slam'); shake(90);
          if (t.breaks?.includes(ref)) { cracked = true; stage.react('hit'); await nap(500); for (const l of t.crack) { await stage.say(l); if (!alive()) return; } update((c) => c.seen.push(`cracked:${t.id}`)); verdict = 'no'; } else { patience -= 1; hearts(); playSound('bad'); if (patience) await stage.say(R.miss[hash(ref) % R.miss.length]); else { await stage.say(R.out); verdict = 'no'; } }
        } else verdict = a;
      }
      if (!alive()) return;
      const bubbles = stage.node.querySelectorAll('.can-ask'); stage.mark(bubbles[bubbles.length - 1], { yes: 'TAKEN', no: 'THROWN OUT', hold: 'TOMORROW' }[verdict], verdict); await nap(400);
      update((c) => { c.stamps[key] = verdict; });
      const pay = (n) => { update((c) => { c.money += n; }); return stage.say(R.fee.replace('{n}', n), { as: 'note' }); };
      if (verdict === 'hold') { update((c) => c.later.push(`tip-${t.id}`)); await stage.say(R.held, { as: 'note' }); } else if (verdict === 'yes') {
        await stage.say(t.yes);
        if (t.kind === 'real') { playSound('good'); if (t.gives) { addDocs(t.gives); stage.show(...t.gives.map((d) => el('div.clip', {}, el('b', {}, `Handed over: ${byId(file.docs, d).title}`)))); } await stage.say(t.right ?? R.real, { as: 'note' }); await pay(PAY.visitor); } else update((c) => c.calls.push({ from: 'lomax', lines: t.fallout, for: t.id }));
      } else {
        if (!cracked && patience) await stage.say(t.no);
        if (t.kind === 'real') update((c) => c.later.push(`missed:${t.id}`)); else { playSound('good'); await stage.say(t.kind === 'paid' && cracked ? R.goodpaid : R.good, { as: 'note' }); await pay(PAY.visitor + (cracked ? 8 : 0)); if (cracked && s().trust < TRUST) trust(1); }
      }
      desk.refresh(); await nap(500); await stage.leave();
    }

    /* ---------- The day ---------- */

    // Time passes: orders move on, messages arrive, calls come in.
    async function beat() {
      const done = []; const before = openings();
      // Papers land in the same save as the job ending, so closing the game mid-call never loses one.
      update((c) => {
        c.beat += 1;
        for (const [id, j] of Object.entries(c.jobs)) {
          if (j.left <= 0) continue;
          j.left -= 1; if (j.left) continue;
          done.push(id);
          if (id.startsWith('bring:')) c.queue.splice(c.phase === 'day' ? c.qi : c.queue.length, 0, `again:${id.slice(6)}`);
          else for (const d of jobOf(id).docs) if (!c.docs.includes(d)) c.docs.push(d);
        }
      });
      if (done.length) { desk.refresh(); announce(before); }
      let rang = false;
      for (const id of done) { if (await finish(id, !rang)) rang = true; if (!alive()) return; }
      const c = s();
      for (const id of [...c.later]) { const t = id.startsWith('t-') ? byId(file.theories, id) : null; if (t && c.phase === 'day' && grounded(file, c, t)) update((x) => { x.later = x.later.filter((i) => i !== id); x.queue.splice(x.qi, 0, id); }); }
      for (const id of c.later.filter((i) => i.startsWith('missed:'))) { const t = byId(file.tips, id.slice(7)); update((x) => { x.later = x.later.filter((i) => i !== id); }); for (const l of t.missed) { text('lomax', l); await nap(250); } }
      if (c.phase === 'day') {
        const at = c.qi; for (const [n, from, body, img] of file.texts[c.day] ?? []) if (n === at) { text(from, body, img); await nap(300); }
        const ring = day().ring; if (ring.after === at && !c.seen.includes(`ring${c.day}`)) { update((x) => x.seen.push(`ring${x.day}`), true); await call(ring.who ?? ring.from, ring.lines); }
      }
      while (alive() && s().calls.length) { const next = s().calls[0]; update((x) => { x.calls.shift(); }, true); await call(next.from, next.lines); if (!alive()) return; if (trust(-1)) { checkFall(); return; } }
    }
    async function finish(id, aloud) {
      const job = jobOf(id);
      if (id.startsWith('bring:')) { const p = id.slice(6); text('lomax', file.bring.done.replace('{name}', file.people[p].name)); return false; }
      if (aloud && ['ines', 'sandoval', 'lomax'].includes(job.who)) { await call(job.who, job.done); return true; }
      for (const l of job.done) { text(job.who, l); await nap(250); }
      return false;
    }

    async function runDay() {
      field.hidden = true;
      if (!s().qi && !s().beat) await beat(); // Messages and calls before the first visitor.
      else if (!s().seen.includes(`start${s().day}`)) await beat();
      update((c) => { if (!c.seen.includes(`start${c.day}`)) c.seen.push(`start${c.day}`); }, true);
      while (alive() && s().qi < s().queue.length) {
        const id = s().queue[s().qi]; hud();
        const t = id.startsWith('t-') ? byId(file.theories, id) : null;
        // Nobody brings up a paper you have not seen. They come back when you have.
        const early = t && !grounded(file, s(), t); const proven = t?.x && s().exhibits.includes(t.x);
        if (id === 'r' || early || proven || (t && s().decided.includes(id))) { if (early) update((c) => { if (!c.later.includes(id)) c.later.push(id); }); if (proven && t.gives) addDocs(t.gives); update((c) => { c.qi += 1; }); continue; }
        const guest = id.startsWith('tip-') ? byId(file.tips, id.slice(4)) : t ? who(t.who) : id === 'handover' ? who(file.handover[0].who) : who(id.startsWith('again:') ? id.slice(6) : byId(file.visits, id).person);
        const known = t || id === 'handover' || s().visited.includes(`met:${guest.key}`);
        if (s().queue[s().qi - 1] !== 'handover') { /* The first officer is already in the room. */ playSound('knock'); await sit({ label: 'Open the door', look: guest.look }, known ? `${guest.name} is at the door.` : 'Somebody is knocking.'); if (!alive()) return; stand(); }
        if (id === 'handover') await handover();
        else if (id.startsWith('tip-')) await tip(guest);
        else if (id.startsWith('again:')) await interview(file.visits.find((v) => v.person === id.slice(6)), true);
        else if (t) { stage.scene('office'); stage.enter(who(t.who)); await theory(stage, t, who(t.who)); if (!alive()) return; await nap(700); await stage.leave(); } else await interview(byId(file.visits, id));
        if (!alive()) return;
        update((c) => { c.qi += 1; c.ti = 0; });
        if (checkFall()) return;
        stage.clear(); await beat(); if (!alive() || checkFall()) return;
      }
      if (!alive()) return;
      update((c) => { c.phase = 'evening'; c.hours = day().hours; }); next();
    }

    let busy = false;
    async function runEvening() {
      const text = s().hours ? file.evening.text : file.evening.done;
      await sit({ label: s().hours || day().last ? 'Go out' : 'Go home', look: null }, text); if (!alive() || s().phase !== 'evening') return;
      outside();
    }
    function outside() {
      stand(); stage.node.hidden = true; field.hidden = false; hud();
      const c = s(); const last = day().last;
      const spots = file.places.filter((p) => placeOpen(file, c, p));
      const count = (p) => { const all = p.views.flatMap((v) => v.spots.filter((t) => t.text).map((t) => `${v.id}.${t.id}`)); return [all.filter((i) => c.spots.includes(i)).length, all.length]; };
      fill(field, el('header', {}, el('button.btn.back', { type: 'button', onclick: () => { if (!busy) runEvening(); } }, 'Back to your desk'), el('h2', {}, last ? file.evening.last : file.evening.title), el('p', {}, c.hours ? file.evening.text : file.evening.done)),
        el('div.places', {}, spots.map((p) => { const [n, all] = count(p); const again = c.visited.includes(p.id); return el('button.place', { type: 'button', disabled: !again && !c.hours, onclick: () => go(p) }, picture(file.id, p.views[0].img ?? p.views[0].id, ''), el('b', {}, p.name), el('small', {}, again ? `${n} of ${all} seen. Go back any time.` : 'Takes an hour')); })),
        el('div.evening-acts', {}, !last && !c.seen.includes(`late${c.day}`) ? el('button.btn', { type: 'button', disabled: c.money < PAY.hour, onclick: () => { if (busy || talking) return; update((x) => { x.money -= PAY.hour; x.hours += 1; x.seen.push(`late${x.day}`); }); outside(); } }, `Stay an hour later ($${PAY.hour})`) : null,
          el('button.btn.is-hot', { type: 'button', onclick: async () => {
            if (busy || talking) return;
            if (last && await ask({ title: file.evening.surelast, body: [el('p', {}, file.evening.surelasttext)], buttons: [{ label: 'Keep working', value: false, primary: true }, { label: 'Let it go', value: true }] }) !== true) return;
            if (!last && c.hours && await ask({ title: 'Go home early?', body: [el('p', {}, `You still have ${c.hours} ${c.hours === 1 ? 'hour' : 'hours'} to look around.`)], buttons: [{ label: 'Stay', value: false, primary: true }, { label: 'Go home', value: true }] }) !== true) return;
            if (last) { lose('late'); return; }
            update((x) => { x.phase = 'night'; }); next();
          } }, last ? file.countdown?.wait ?? 'Wait for six o\'clock' : 'Go home')));
      async function go(p) {
        if (busy || talking) return;
        const first = !s().visited.includes(p.id); const before = openings();
        if (first) update((x) => { x.hours -= 1; x.visited.push(p.id); });
        await visitPlace(node, { file, state: s, update, onFound: () => { desk.refresh(); } }, p, who(p.guide ?? file.guides[p.id] ?? 'lomax'));
        if (!alive()) return; announce(before);
        // Nothing else can start while messages and calls are still coming in.
        busy = true; field.inert = true;
        try { if (first) await beat(); } finally { busy = false; field.inert = false; }
        if (alive() && !checkFall()) runEvening();
      }
    }

    async function runNight() {
      stand(); stage.node.hidden = true; field.hidden = true; const n = day().night; const c = s();
      const stop = startHum(); const lines = el('div.night-lines'); const acts = el('div.night-acts');
      const box = el('div.night', {}, n.img ? picture(file.id, n.img, '') : null, el('h2', {}, n.title), lines, acts); fill(over, box); over.hidden = false; over.className = 'over is-night';
      const lies = file.lies.filter((r) => c.stamps[r] === 'yes' && c.heard.includes(r)).length;
      for (const l of n.lines) { const p = el('p'); lines.append(p); if (/foghorn/i.test(l)) playSound('horn'); let hurry = false; box.onclick = () => { hurry = true; }; for (let i = 1; i <= l.length && !hurry && prefs.motion; i += 1) { p.textContent = l.slice(0, i); if (i % 2) playSound('softKey'); await nap(/[.?!]/.test(l[i - 1]) ? 330 : 26); } p.textContent = l; box.scrollTop = box.scrollHeight; await nap(prefs.motion ? 650 : 0); if (!alive()) { stop(); return; } playSound('heart'); }
      if (n.gives) addDocs(n.gives);
      const slept = new Promise((go) => fill(acts, el('p', {}, lies ? file.evening.lies.replace('{n}', lies) : file.evening.nolies), el('p.next', {}, day().next), el('button.btn.is-hot', { type: 'button', onclick: go }, 'Sleep'), el('button.btn', { type: 'button', onclick: () => { location.hash = ''; } }, 'Stop here for tonight')));
      box.scrollTop = box.scrollHeight; acts.querySelector('.btn').scrollIntoView({ block: 'nearest' });
      await slept; stop(); if (!alive()) return;
      update((x) => { x.day += 1; x.phase = 'brief'; x.qi = 0; x.queue = []; x.money += PAY.day - PAY.home; });
      over.hidden = true; fill(over); next();
    }

    function runBrief() {
      // Everything still out comes back overnight.
      if (!s().queue.length) {
        const late = Object.entries(s().jobs).filter(([, j]) => j.left > 0).map(([id]) => id);
        update((c) => {
          const back = c.later.filter((i) => i.startsWith('tip-')); c.later = c.later.filter((i) => !i.startsWith('tip-')); c.queue = [...day().queue]; c.queue.splice(1, 0, ...back); c.qi = 0; if (c.day === 1 && !c.docs.length) { c.seed = 1 + Math.floor(Math.random() * 1e5); }
          for (const d of file.docs) if (d.day && d.day <= c.day && !c.docs.includes(d.id)) c.docs.push(d.id);
          for (const id of late) { c.jobs[id].left = 0; if (id.startsWith('bring:')) c.queue.splice(1, 0, `again:${id.slice(6)}`); else { const j = jobOf(id); c.docs.push(...j.docs.filter((d) => !c.docs.includes(d))); for (const l of j.done) c.feed.push({ from: j.who, text: l, img: '', me: false }); c.unread += j.done.length; } }
        });
        update((c) => { c.morning = ''; c.morning = JSON.stringify(c); }, true); desk.refresh();
      }
      stand(); stage.node.hidden = true; field.hidden = true; const b = day().brief; const left = file.days.length - s().day;
      fill(over, el('div.brief', {}, el('div.calendar', {}, el('small', {}, day().date.split(' ').slice(1).join(' ')), el('b', {}, b.title), el('em', {}, left ? `${left} ${left === 1 ? 'day' : 'days'} until ${file.countdown?.until ?? 'the shredder'}` : file.countdown?.today ?? 'The shredder comes today')), b.lines.map((l) => el('p', {}, l)),
        el('button.btn.is-hot', { type: 'button', onclick: () => { over.hidden = true; fill(over); update((c) => { c.phase = 'day'; }); playSound('carriage'); next(); } }, 'Sit down'))); over.hidden = false; over.className = 'over is-brief';
    }

    /* ---------- Charging and endings ---------- */

    function court(first) {
      if (talking || (!over.hidden && !over.classList.contains('is-ringing') && s().phase === 'brief')) return;
      openCourt(node, { file, state: s, update, who, onFlag(person, out) { if (out === 'yes') { update((c) => c.flags.push(person)); playSound('slam'); playSound('good'); toast(`${who(person).name} is flagged.`, { tone: 'good' }); if (s().trust < TRUST) trust(1); } else if (trust(-1)) checkFall(); },
        onCharge(out) {
          if (out.result === 'won') { update((c) => { c.status = 'solved'; c.phase = 'over'; c.result = { kind: 'win', person: out.person, pieces: out.pieces, airtight: out.airtight }; }); next(); } else if (out.result === 'wrong') { update((c) => { c.result = { kind: 'wrong', person: out.person, pieces: out.pieces, airtight: false }; c.phase = 'over'; }); next(); } else if (trust(-1)) checkFall();
        } }, first ?? '');
    }
    function checkFall() { if (alive() && s().trust <= 0 && s().phase !== 'over') { lose('fired'); return true; } return s().phase === 'over'; }
    function lose(kind) { update((c) => { c.result = { kind, person: '', pieces: [], airtight: false }; c.phase = 'over'; }); next(); }

    // Back to this morning. Nothing that was learned is lost.
    function retry() {
      const now = s(); let back; try { back = JSON.parse(now.morning); } catch { back = null; }
      if (!back) return;
      update((c) => {
        const keep = ['docs', 'spots', 'exhibits', 'flags', 'heard', 'cards', 'nudged', 'read', 'reacts', 'visited', 'hold', 'web'];
        const merged = Object.fromEntries(keep.map((k) => [k, [...new Set([...(back[k] ?? []), ...c[k]])]]));
        const { feed, morning, stamps } = c; Object.assign(c, back, merged, { feed, morning, stamps, trust: Math.max(3, back.trust), retries: c.retries + 1, phase: 'brief', result: null, calls: [], unread: 0, status: 'open' });
      });
      over.hidden = true; fill(over); openGame(root, file);
    }

    async function runOver() {
      const r = s().result; const e = file.endings; stand(); stage.node.hidden = true; field.hidden = true; desk.close(); phone.close();
      const win = r.kind === 'win'; const stop = startHum();
      const lines = win ? e.win.lines : r.kind === 'wrong' ? [e.wrong.lines[r.person], e.wrong.tail] : e[r.kind].lines;
      const body = el('div.night-lines'); const acts = el('div.night-acts');
      const box = el(`div.night.${win ? 'is-win' : 'is-lost'}`, {}, r.person ? face(file.people[r.person].look, { bg: '#3d4a44' }) : null, el('h2', {}, e[r.kind].title), body, acts); fill(over, box); over.hidden = false; over.className = 'over is-night';
      playSound('boom');
      for (const l of lines) { body.append(el('p.pop', {}, l)); box.scrollTop = box.scrollHeight; await nap(prefs.motion ? 1500 : 0); if (!alive()) { stop(); return; } }
      stop();
      if (win) {
        const c = s(); const full = file.inside.right.every((id) => c.flags.includes(id));
        body.append(el('p.pop', {}, full ? e.inside.both : c.flags.length ? e.inside.one : e.inside.none));
        fill(acts, el('dl.score', {}, [['Convicted with', `${r.pieces.length} ${r.pieces.length === 1 ? 'piece' : 'pieces'} of evidence${r.airtight ? '. Airtight.' : ''}`], ['Day', `${c.day} of ${file.days.length}`], ['On the record', `${c.exhibits.length} of ${file.exhibits.length}`], ['Insiders flagged', `${c.flags.length} of ${file.inside.right.length}`], ['Mornings started again', c.retries]].map(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])),
          !full ? el('button.btn', { type: 'button', onclick: () => { over.hidden = true; fill(over); stage.node.hidden = true; courtAfter(); } }, 'Flag who let it go cold') : null,
          el('button.btn.is-hot', { type: 'button', onclick: () => { location.hash = ''; } }, 'Back to the shelf'));
      } else fill(acts, el('p', {}, e.retry), el('button.btn.is-hot', { type: 'button', onclick: retry }, 'Back to this morning'), el('button.btn', { type: 'button', onclick: () => { location.hash = ''; } }, 'Leave it for now'));
      box.scrollTop = box.scrollHeight;
    }
    function courtAfter() { field.hidden = false; fill(field, el('header', {}, el('h2', {}, 'After hours'), el('p', {}, 'The killer is caught. The file is still yours to read. Somebody in here let this happen. Open CHARGE to flag them.')), el('div.evening-acts', {}, el('button.btn.is-hot', { type: 'button', onclick: () => next() }, 'Finish'))); }

    function next() {
      if (!alive()) return; hud();
      const go = { brief: runBrief, day: runDay, evening: runEvening, night: runNight, over: runOver }[s().phase];
      Promise.resolve(go()).catch((error) => { console.error(error); toast('Something went wrong. Your progress is saved. Refresh the page.', { tone: 'bad', ms: 9000 }); });
    }
    // A save from before the office: the handover has already happened, so its people and papers are known.
    if ((s().day > 1 || s().qi) && !s().visited.some((v) => v.startsWith('met:'))) {
      update((c) => {
        const known = [...file.handover.map((b) => b.person).filter(Boolean), ...file.visits.filter((v) => v.claims.some((l) => c.heard.includes(`${v.id}.${l.id}`))).map((v) => v.person)];
        c.visited.push(...new Set(known.map((p) => `met:${p}`)));
        for (const d of file.handover.flatMap((b) => b.docs ?? [])) if (!c.docs.includes(d)) c.docs.push(d);
      }, true);
    }
    next();
    return { stage, desk, phone };
  }
  Object.assign(CCB, { openGame, closeGame });
})();
