// Two Buttons: each phone flashes the pattern the other one needs, then both press together on a shared clock.
const FACES = ['Bell', 'Tree', 'Star', 'Flake'], ICONS = ['🔔', '🎄', '⭐', '❄️'], BEAT = 3200, SLACK = 300, NEED = 5;
export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait } = ctx.kit, { rounds, finish } = ctx.data;
  const s = { role: null, round: 0, synced: false, ...ctx.saved };
  const save = () => ctx.save(s);
  let turn = 0;

  function patterns() {
    const st = status(), me = ++turn, r = rounds[s.round], want = r.backwards ? [...r.patterns[s.role]].reverse() : r.patterns[s.role];
    let typed = [], busy = false;
    const hint = hinter([() => 'Say it back to your partner before you press anything.', () => `Yours starts with ${FACES[want[0]].toLowerCase()}, then ${FACES[want[1]].toLowerCase()}.`, () => `Here: ${want.map((i) => FACES[i].toLowerCase()).join(', ')}.`], st.say, 45);
    const dots = p('', 'phrase'), show = () => { dots.textContent = want.map((_, i) => (i < typed.length ? '●' : '○')).join(' '); };
    show();
    const pads = h('div', { className: 'pads' }, ...ICONS.map((t, i) => { const b = btn(t, () => {
      if (busy) return;
      sfx.bell(i); typed.push(i); show();
      if (typed.at(-1) !== want[typed.length - 1]) { typed = []; sfx.bad(); hint.miss(); show(); return st.say('Wrong button. Start that pattern again.'); }
      if (typed.length === want.length) { sfx.good(); s.round++; save(); render(); }
    }, 'pad-btn'); b.setAttribute('aria-label', FACES[i]); return b; }));
    const flash = async (k) => {
      if (busy) return; busy = true; st.say(`This is your partner’s pattern ${k + 1}, not yours. Read it out.`);
      for (const i of rounds[k].patterns[1 - s.role]) { if (me !== turn || !el.isConnected) return; pads.children[i].classList.add('lit'); sfx.bell(i); await wait(620); pads.children[i].classList.remove('lit'); await wait(230); }
      busy = false; typed = []; show();
    };
    el.replaceChildren(h('h2', { textContent: `Your pattern ${s.round + 1} of ${rounds.length}` }),
      p(`Ask your partner to play your pattern ${s.round + 1} on their phone and read it out. ${r.backwards ? 'They read it forwards. You tap it in backwards.' : 'Then tap it in here.'}`), dots, pads, st.el,
      p('When your partner asks, play one of their patterns and read it out. These aren’t yours:'), h('div', { className: 'chips' }, ...rounds.map((x, k) => btn(`Number ${k + 1}`, () => flash(k), 'chip'))), hint.button);
  }

  function together() {
    const st = status(), me = ++turn; let streak = 0, lastBeat = -9, said = -1;
    const ring = h('i'), big = h('button', { type: 'button', className: 'together' }, ring, h('span')), label = big.lastChild, lights = p('', 'phrase');
    const show = () => { lights.textContent = Array.from({ length: NEED }, (_, i) => (i < streak ? '★' : '☆')).join(' '); };
    show();
    big.onpointerdown = (e) => {
      e.preventDefault();
      const now = Date.now(), beat = Math.round(now / BEAT), off = now - beat * BEAT;
      if (Math.abs(off) > SLACK) { streak = 0; sfx.bad(); st.say(off < 0 ? 'Too early. Start the streak again.' : 'Too late. Start the streak again.'); }
      else if (beat !== lastBeat) { streak = beat === lastBeat + 1 ? streak + 1 : 1; lastBeat = beat; sfx.bell(3); st.say(streak === NEED ? '' : 'Together. Keep going.'); }
      show();
      if (streak >= NEED) { s.synced = true; save(); sfx.win(); render(); }
    };
    const loop = () => {
      if (me !== turn || !el.isConnected) return;
      const left = BEAT - (Date.now() % BEAT), n = Math.ceil(left / 800), near = left > BEAT - SLACK;
      label.textContent = near ? 'Now!' : n > 3 ? 'Ready' : n;
      big.classList.toggle('now', near); ring.style.transform = `scale(${0.35 + 0.65 * (left / BEAT)})`;
      if (n !== said) { said = n; if (n < 4) sfx.tick(); }
      requestAnimationFrame(loop);
    };
    el.replaceChildren(h('h2', { textContent: 'Press together' }), p(`Stand side by side. Both phones count down at the same moment. Press on “Now!” ${NEED} times in a row.`), lights, big, st.el);
    requestAnimationFrame(loop);
  }

  function render() {
    turn++;
    if (s.role === null) return roles(el, 'Two buttons, one door', 'Each phone knows the other one’s pattern. Sit back to back and call them out.', ['I’m on the left button', 'I’m on the right button'], ['the left button', 'the right button'], (r) => { s.role = r; save(); render(); });
    if (s.round < rounds.length) { patterns(); return ctx.skip(el, () => { s.round++; save(); render(); }); }
    if (!s.synced) { together(); return ctx.skip(el, () => { s.synced = true; save(); render(); }); }
    swap(el, { mine: s.role, theirs: 1 - s.role, intro: 'Perfect timing. Trade code phrases to open the door.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
  }
  render();
}
