// Mission Control: the runner knows where to go, Control knows how to get there. Lasers flip on every move.
export const live = (door, step) => door.laser === 3 || (door.laser === 1 && step % 2 === 0) || (door.laser === 2 && step % 2 === 1);

export const pos = (r) => ({ x: 62 + r.x * 118, y: 48 + r.y * 84 + r.floor * 196 });

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, mix } = ctx.kit, { rooms, doors, steps, finish, practice } = ctx.data;
  const s = { role: null, step: 0, at: steps[0].start ?? 0, beat: 0, passed: false, ...ctx.saved };
  const save = () => ctx.save(s), symbols = rooms.map((r) => r.symbol);
  const next = () => {
    s.step++; s.passed = false; s.beat = 0;
    if (steps[s.step]?.start !== undefined) s.at = steps[s.step].start;
    save(); render();
  };
  const phrase = () => s.step % 8;
  const the = (i) => (/\d$/.test(rooms[i].name) ? '' : 'the ') + rooms[i].name; // “the Hall” but “Bedroom 3”
  let hint = null, hintStep = -1;

  const nextDoor = (at) => doors.filter((d) => d.a === at || d.b === at).map((d) => (d.a === at ? d.b : d.a));
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} or ${a.at(-1)}` : a[0]);
  const exits = () => list(nextDoor(s.at).map((i) => rooms[i].name + (rooms[i].floor < rooms[s.at].floor ? ' (up the stairs)' : rooms[i].floor > rooms[s.at].floor ? ' (down the stairs)' : '')));
  // flat: the doorway runs left to right, so the laser is drawn upright. Two bars means it never turns off.
  const laser = (x, y, flat, always, on) => (always ? [-5, 5] : [0]).map((o) => `<path d="${flat ? `M${x + o} ${y - 15}v30` : `M${x - 15} ${y + o}h30`}" stroke="${on ? '#d3123a' : '#2a1210'}" stroke-width="${always ? 5 : on ? 7 : 3}" ${on ? '' : 'stroke-dasharray="3 4"'}/>`).join('');
  const boxedIn = () => doors.filter((d) => d.a === s.at || d.b === s.at).every((d) => live(d, s.beat));
  const legend = () => h('div', { className: 'legend' }, ...[[false, true, 'On. Don’t go'], [false, false, 'Off. Safe now'], [true, true, 'Never turns off']].map(([always, on, text]) => h('span', { innerHTML: `<svg viewBox="0 0 24 34" width="24" height="34" aria-hidden="true"><path d="M0 17h24" stroke="#5a7f83" stroke-width="14"/>${laser(12, 17, true, always, on)}</svg>${text}` })));
  const pretend = () => (practice ? [p('Test version: this house is made up. The runner can stay put and pretend to walk.')] : []);

  function map(onMove) {
    const svg = h('div', { className: 'plan paper' });
    const near = nextDoor(s.at);
    const bar = (d, on) => { const a = pos(rooms[d.a]), b = pos(rooms[d.b]), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, flat = a.y === b.y; return laser(x, y, flat, d.laser === 3, on); };
    svg.innerHTML = `<svg viewBox="0 0 360 366"><g font-family="Familjen" font-size="12" fill="#2a1210"><text x="6" y="12" font-weight="700">Upstairs</text><text x="6" y="208" font-weight="700">Downstairs</text></g>${doors.map((d) => {
      const a = pos(rooms[d.a]), b = pos(rooms[d.b]);
      if (rooms[d.a].floor !== rooms[d.b].floor) return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#8a5a2b" stroke-width="34"/><path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#f8e9cb" stroke-width="28" stroke-dasharray="6 3"/><text x="${(a.x + b.x) / 2 + 24}" y="${(a.y + b.y) / 2 + 4}" font-size="13" font-weight="700" font-family="Familjen" fill="#2a1210">Stairs</text>`;
      return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#5a7f83" stroke-width="14"/>${d.laser ? bar(d, live(d, s.beat)) : ''}`;
    }).join('')}${rooms.map((r, i) => { const c = pos(r), here = i === s.at, go = near.includes(i); return `<g data-i="${i}" style="cursor:pointer"><rect x="${c.x - 46}" y="${c.y - 27}" width="92" height="54" rx="4" fill="${here ? '#d9a441' : go ? '#fffaf0' : '#cdbf9f'}" stroke="${go ? '#17523f' : '#2a1210'}" stroke-width="${go ? 5 : 2}"/><text x="${c.x}" y="${c.y + 4}" font-size="12.5" font-weight="700" text-anchor="middle" font-family="Familjen" fill="#2a1210">${r.name}</text>${here ? `<text x="${c.x}" y="${c.y + 20}" font-size="11" text-anchor="middle" font-family="Familjen" fill="#2a1210">runner</text>` : ''}</g>`; }).join('')}</svg>`;
    svg.onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i !== undefined) onMove(+i); };
    return svg;
  }

  function control(step, text = '', arrived = false) {
    const stuck = !arrived && boxedIn(), st = status(stuck ? `${text} Every way out of ${the(s.at)} has a laser on. Tap Freeze to switch them.`.trim() : text || `Your runner is in ${the(s.at)}. Next door: ${exits()}.`), again = (t, a) => control(step, t, a);
    if (hintStep !== s.step) { hintStep = s.step; hint = hinter([() => 'Plan two moves ahead. A laser that’s on now will be off after one move, unless it’s a double one.', () => 'If a laser’s in the way, tell your runner to freeze for a beat. Double ones never switch off, so go around.', () => `Your runner needs ${the(step.target)}.`], (t) => { const e = el.querySelector('.status'); if (e) e.textContent = t; }); }
    const kids = [h('h2', { textContent: 'You’re Control' })];
    if (arrived) {
      kids.push(p(`Your runner is in ${the(s.at)}. Ask them: which symbol is on the card on the wall?`),
        h('div', { className: 'loot' }, ...mix([...symbols]).map((y) => btn(y, () => {
          if (s.at === step.target && y === rooms[s.at].symbol) { sfx.good(); s.passed = true; save(); return render(); }
          sfx.bad(); again(s.at === step.target ? 'Wrong symbol. Ask them to look again.' : 'Nothing happens. Is this the room your runner was sent to?');
        }, 'bauble letter'))), btn('Not there yet', () => again(''), 'btn plain'));
    } else {
      kids.push(p('Ask your runner which room they need. Guide them one room at a time, and tap each room as they walk in. Green outline means next door. Red bar means laser: don’t go through it.'), st.el, map((i) => {
        const d = doors.find((x) => (x.a === s.at && x.b === i) || (x.b === s.at && x.a === i));
        if (i === s.at) return st.say('They’re already there.');
        if (!d) return st.say(`${rooms[i].name} isn’t next door to ${the(s.at)}. From there they can go to: ${exits()}.`);
        if (live(d, s.beat)) { sfx.zap(); hint.miss(); s.at = step.start ?? rooms.findIndex((r) => r.home); s.beat = 0; save(); return again(`Zap! That laser was on. Send your runner back to ${the(s.at)} to start over.`); }
        sfx.click(); s.at = i; s.beat++; save(); again('');
      }), btn('Freeze: stay put and switch the lasers', () => { sfx.tick(); s.beat++; save(); again(`Frozen. The lasers switched. Your runner is still in ${the(s.at)}. Next door: ${exits()}.`); }, stuck ? 'btn' : 'btn plain'), legend(), p('Every time your runner moves or freezes, the single lasers switch: on ones go off, off ones come on.'), ...pretend(), btn('They’re in the room they need', () => again('', true)), hint.button);
    }
    el.replaceChildren(...kids);
    skip();
  }

  function count(step) {
    const st = status(), input = h('input', { inputMode: 'numeric', autocomplete: 'off', maxLength: 5 });
    input.setAttribute('aria-label', 'The number');
    const form = h('form', {}, input, h('button', { className: 'btn', textContent: 'Send the number' }));
    form.onsubmit = (e) => { e.preventDefault(); if (input.value.trim() === String(step.count.a)) { sfx.good(); s.passed = true; save(); render(); } else { sfx.bad(); st.say('That’s not what our records say. Recount.'); } };
    el.replaceChildren(h('h2', { textContent: 'You’re Control' }), p('You stay put. Send your runner to find this out and tell you:'), p(step.count.q, 'phrase'), form, st.el, ...(practice ? [p(`Practice version: the answer is ${step.count.a}.`)] : []));
    skip();
  }

  function runner(step) {
    const box = h('div'), kids = [h('h2', { textContent: 'You’re the runner' })];
    if (step.count) kids.push(p('Control’s phone has something for you to count. Ask what it is, go and count it, then tell them the number.'));
    else {
      kids.push(p('Get to this room:'), p(rooms[step.target].name, 'phrase'), p(`${step.start !== undefined ? `Start in ${the(step.start)}. ` : ''}Tell Control which room you need. Control can see the lasers and you can’t, so walk one room at a time, only when they say so. When you get there, read out the symbol on the card.`), ...pretend());
      if (practice) { const b = btn('Practice version: no cards taped up? Peek', () => { b.textContent = `The card here shows ${rooms[step.target].symbol}`; }, 'btn plain'); kids.push(b); }
    }
    swap(box, { theirs: phrase(), intro: 'Control gets a code phrase when it works.', done: next });
    el.replaceChildren(...kids, box);
    skip();
  }

  const skip = () => ctx.skip(el, next);
  function render() {
    if (s.role === null) return roles(el, 'Split up', 'The runner walks through the house and is told which room to reach. Control stays put with a map of the lasers and guides them there, one room at a time. Call each other on speaker, or just shout. You’ll trade places halfway.', ['I’ll be Control first', 'I’ll run first'], ['Control to start', 'the runner to start'], (r) => { s.role = r; save(); render(); });
    const step = steps[s.step];
    if (!step) return swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'Everyone’s back in one piece. Trade code phrases to finish.', done: async () => { if (await ctx.check(finish)) { sfx.win(); ctx.reveal(); } } });
    if (step.by !== s.role) return runner(step);
    if (s.passed) { swap(el, { mine: phrase(), intro: steps[s.step + 1]?.by === 1 - s.role ? 'Got it. After this, you trade places.' : 'Got it.', done: next }); return; }
    if (step.count) count(step); else control(step);
  }
  render();
}
