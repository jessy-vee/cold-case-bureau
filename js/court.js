// The prosecutor's office and Internal Affairs: pick a name, lay down what
// proves it, and find out whether it is enough.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, face, chargeSuspect, flagInsider, createStage, has, insideKnown, playSound, shake, nap } = CCB;
  const MAX = 5;

  // host: { file, state(), update(fn), who(id), onCharge(outcome), onFlag(person, outcome) }
  function openCourt(root, host, first = '') {
    const { file } = host; const s = host.state();
    let mode = 'charge'; let person = first; let chosen = []; const inside = insideKnown(file, s);
    const node = el('section.court', { role: 'dialog', 'aria-label': 'Prosecutor' }); root.append(node);
    const shut = () => node.remove();

    function draw() {
      const s = host.state();
      const people = mode === 'charge' ? Object.entries(file.people).filter(([id]) => has(file, s, `met:${id}`)) : file.inside.people.map((id) => [id, file.people[id] ?? file.team[id]]);
      const items = s.exhibits.map((id) => file.exhibits.find((x) => x.id === id));
      fill(node, el('header', {}, el('div.seg', { role: 'tablist' }, [['charge', 'Charge the killer'], ...(inside ? [['flag', 'Flag an insider']] : [])].map(([id, label]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === id), onclick: () => { mode = id; person = ''; chosen = []; draw(); } }, label))), el('button.btn', { type: 'button', onclick: shut }, 'Back')),
        el('div.court-body', {},
          el('p', {}, mode === 'charge' ? file.court.intro : file.inside.intro),
          el('div.faces', {}, people.map(([id, p]) => el('button.who', { type: 'button', 'aria-pressed': String(person === id), disabled: mode === 'flag' && s.flags.includes(id), onclick: () => { person = id; playSound('mark'); draw(); } }, face(p.look, { bg: '#3d4a44' }), el('small', {}, mode === 'flag' && s.flags.includes(id) ? 'Flagged' : p.name)))),
          el('h4', {}, `Your record (${chosen.length} of ${MAX} chosen)`),
          items.length ? el('div.picks', {}, items.map((x) => el('button.proof', { type: 'button', 'aria-pressed': String(chosen.includes(x.id)), onclick: () => { chosen = chosen.includes(x.id) ? chosen.filter((i) => i !== x.id) : [...chosen, x.id].slice(-MAX); playSound('mark'); const top = node.querySelector('.court-body').scrollTop; draw(); node.querySelector('.court-body').scrollTop = top; } }, el('b', {}, x.title), el('p', {}, x.text)))) : el('p.quiet', {}, 'Nothing is proven yet.')),
        el('footer', {}, el('button.btn.is-hot', { type: 'button', disabled: !person || !chosen.length, onclick: file_ }, mode === 'charge' ? 'Lay it on her desk' : 'Send it upstairs')));
    }

    async function file_() {
      const c = file.court; const stage = createStage(); fill(node, stage.node); stage.scene('office');
      const titles = chosen.map((id) => file.exhibits.find((x) => x.id === id).title);
      if (mode === 'flag') {
        stage.enter({ look: file.inside.look, voice: file.inside.voice, name: file.inside.name, role: file.inside.role });
        for (const t of titles) { playSound('slam'); stage.show(el('div.clip', {}, el('b', {}, t))); await nap(420); }
        const out = flagInsider(file, person, chosen);
        await stage.say(out === 'yes' ? file.inside.yes[person] : file.inside[out]);
        await stage.choose([{ label: 'Close the door', value: 1 }]); shut(); host.onFlag(person, out); return;
      }
      stage.enter(host.who('sandoval'));
      await stage.say(c.open, { as: 'note' });
      const name = file.people[person].name;
      await stage.say(name, { as: 'me' });
      for (const t of titles) { playSound('slam'); shake(40); stage.show(el('div.clip', {}, el('b', {}, t))); await nap(620); }
      await nap(700);
      const out = chargeSuspect(file, host.state(), person, chosen);
      if (out.result === 'won' || out.result === 'wrong') { await stage.say(c.accept, { as: 'note' }); await stage.say(c.yes); } else if (out.result === 'none') await stage.say(c.none); else if (out.result === 'cleared') { await stage.say(c.cleared); } else { await stage.say(c.need[out.need]); await stage.say(c.reject); }
      await stage.choose([{ label: out.result === 'won' || out.result === 'wrong' ? 'Make the arrest' : 'Take the folder back', value: 1 }]);
      shut(); host.onCharge({ ...out, person, pieces: chosen });
    }
    draw();
  }
  Object.assign(CCB, { openCourt });
})();
