// Mission Control: the runner knows where to go, Control knows how to get there. Lasers flip on every move.
export const live = (door, step) => door.laser === 3 || (door.laser === 1 && step % 2 === 0) || (door.laser === 2 && step % 2 === 1);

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
  let hint = null, hintStep = -1;

  function map(onMove) {
    const pos = (r) => ({ x: 62 + r.x * 118, y: 48 + r.y * 84 + r.floor * 196 });
    const svg = h('div', { className: 'plan paper' });
    svg.innerHTML = `<svg viewBox="0 0 360 380"><g font-family="Familjen" font-size="12" fill="#2a1210"><text x="6" y="12" font-weight="700">Upstairs</text><text x="6" y="208" font-weight="700">Downstairs</text></g>${doors.map((d) => {
      const a = pos(rooms[d.a]), b = pos(rooms[d.b]), on = live(d, s.beat), stairs = rooms[d.a].floor !== rooms[d.b].floor;
      return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${stairs ? '#8a5a2b' : '#5a7f83'}" stroke-width="${stairs ? 10 : 14}"/>${d.laser ? `<path d="M${(a.x + b.x) / 2 - (a.y === b.y ? 0 : 14)} ${(a.y + b.y) / 2 - (a.y === b.y ? 14 : 0)}l${a.y === b.y ? '0 28' : '28 0'}" stroke="${on ? '#d3123a' : '#2a1210'}" stroke-width="${on ? 7 : 3}" stroke-dasharray="${on ? 'none' : '3 4'}"/>` : ''}`;
    }).join('')}${rooms.map((r, i) => { const c = pos(r); return `<g data-i="${i}" style="cursor:pointer"><rect x="${c.x - 46}" y="${c.y - 27}" width="92" height="54" rx="4" fill="${i === s.at ? '#d9a441' : '#f8e9cb'}" stroke="#2a1210" stroke-width="2"/><text x="${c.x}" y="${c.y + 4}" font-size="12.5" font-weight="700" text-anchor="middle" font-family="Familjen" fill="#2a1210">${r.name}</text>${i === s.at ? `<text x="${c.x}" y="${c.y + 20}" font-size="11" text-anchor="middle" font-family="Familjen" fill="#2a1210">runner</text>` : ''}</g>`; }).join('')}</svg>`;
    svg.onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i !== undefined) onMove(+i); };
    return svg;
  }

  function control(step, text = '', arrived = false) {
    const st = status(text), again = (t, a) => control(step, t, a);
    if (hintStep !== s.step) { hintStep = s.step; hint = hinter([() => 'Thick red lasers are on. Dashed ones are off, but every move flips them.', () => 'If a laser’s in the way, tell your runner to freeze for a beat. Some never switch off, so go around.', () => `Your runner needs the ${rooms[step.target].name}.`], (t) => { const e = el.querySelector('.status'); if (e) e.textContent = t; }); }
    const kids = [h('h2', { textContent: 'You’re Control' })];
    if (arrived) {
      kids.push(p(`Your runner is in the ${rooms[s.at].name}. Ask them: which symbol is on the card on the wall?`),
        h('div', { className: 'loot' }, ...mix([...symbols]).map((y) => btn(y, () => {
          if (s.at === step.target && y === rooms[s.at].symbol) { sfx.good(); s.passed = true; save(); return render(); }
          sfx.bad(); again(s.at === step.target ? 'Wrong symbol. Ask them to look again.' : 'Nothing happens. Is this the room your runner was sent to?');
        }, 'bauble letter'))), btn('Not there yet', () => again(''), 'btn plain'));
    } else {
      kids.push(p('Your runner knows which room they need. You know the way. Tap a connected room when they walk into it.'), map((i) => {
        const d = doors.find((x) => (x.a === s.at && x.b === i) || (x.b === s.at && x.a === i));
        if (i === s.at) return st.say('They’re already there.');
        if (!d) return st.say('Those rooms don’t connect on this map.');
        if (live(d, s.beat)) { sfx.zap(); hint.miss(); s.at = step.start ?? rooms.findIndex((r) => r.home); s.beat = 0; save(); return again(`Zap! That laser was on. Send your runner back to the ${rooms[s.at].name}.`); }
        sfx.click(); s.at = i; s.beat++; save(); again('');
      }), st.el, btn('They’ve arrived', () => again('', true)), btn('Freeze for one beat', () => { sfx.tick(); s.beat++; save(); again('Freeze! Every laser flipped.'); }, 'btn plain'), hint.button);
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
      kids.push(p('Get to this room:'), p(rooms[step.target].name, 'phrase'), p(`${step.start !== undefined ? `Start in the ${rooms[step.start].name}. ` : ''}Lasers are everywhere and you can’t see them. Tell Control where you’re headed, then only move when they say so. Read out the symbol you find there.`));
      if (practice) { const b = btn('Practice version: no cards taped up? Peek', () => { b.textContent = `The card here shows ${rooms[step.target].symbol}`; }, 'btn plain'); kids.push(b); }
    }
    swap(box, { theirs: phrase(), intro: 'Control gets a code phrase when it works.', done: next });
    el.replaceChildren(...kids, box);
    skip();
  }

  const skip = () => ctx.skip(el, next);
  function render() {
    if (s.role === null) return roles(el, 'Split up', 'One of you runs the house. The other stays put with the map. Call each other on speaker, or just shout. You’ll trade places halfway.', ['I’ll be Control first', 'I’ll run first'], ['Control to start', 'the runner to start'], (r) => { s.role = r; save(); render(); });
    const step = steps[s.step];
    if (!step) return swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'Everyone’s back in one piece. Trade code phrases to finish.', done: async () => { if (await ctx.check(finish)) { sfx.win(); ctx.reveal(); } } });
    if (step.by !== s.role) return runner(step);
    if (s.passed) { swap(el, { mine: phrase(), intro: steps[s.step + 1]?.by === 1 - s.role ? 'Got it. After this, you trade places.' : 'Got it.', done: next }); return; }
    if (step.count) count(step); else control(step);
  }
  render();
}
