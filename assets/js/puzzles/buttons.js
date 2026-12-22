// Two Buttons: one phone reads a pattern out while the other presses it, then both press together on a shared clock.
const FACES = ['Bell', 'Tree', 'Star', 'Flake'], ICONS = ['🔔', '🎄', '⭐', '❄️'], BEAT = 3200, SLACK = 300, NEED = 5;
export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait } = ctx.kit, { rounds, finish } = ctx.data;
  const s = { role: null, round: 0, passed: false, synced: false, ...ctx.saved };
  const save = () => ctx.save(s);
  let turn = 0;

  // One phone reads a pattern out, the other presses it, then they trade. Turn 0 is role 0 pressing, turn 1 is role 1.
  const turns = rounds.flatMap((r) => r.patterns.map((pattern, who) => ({ who, pattern, backwards: r.backwards })));
  const next = () => { s.round++; s.passed = false; save(); render(); };
  const face = (i) => [h('span', { textContent: ICONS[i] }), h('small', { textContent: FACES[i] })];
  const steps = (...t) => h('ol', { className: 'steps' }, ...t.map((x) => h('li', { textContent: x })));
  const title = (t) => h('h2', { textContent: `Turn ${s.round + 1} of ${turns.length}: ${t}` });

  function read({ pattern, backwards }) {
    const me = ++turn, box = h('div'), pads = h('div', { className: 'pads' }, ...ICONS.map((_, i) => h('div', { className: 'pad-btn' }, ...face(i))));
    const play = btn('Play the pattern', async () => {
      play.disabled = true;
      for (const i of pattern) { if (me !== turn || !el.isConnected) return; pads.children[i].classList.add('lit'); sfx.bell(i); await wait(700); pads.children[i].classList.remove('lit'); await wait(250); }
      play.disabled = false; play.textContent = 'Play it again';
    });
    swap(box, { theirs: s.round % 4, intro: 'When they get it right, their phone shows them a code phrase.', done: next });
    el.replaceChildren(title('you read'), steps('When your partner says “ready”, tap Play.', `${pattern.length} pictures light up, one at a time. Say each one out loud.`, backwards ? 'Read them in the order you see them. Your partner’s job is to press them backwards.' : 'Your partner presses them on their phone. You don’t press any pictures.'), play, pads, box);
  }

  function press({ pattern, backwards }) {
    turn++;
    const st = status(), want = backwards ? [...pattern].reverse() : pattern; let typed = 0;
    const hint = hinter([() => 'Say the whole pattern back to your partner before you press anything.', () => `It starts with ${FACES[want[0]].toLowerCase()}, then ${FACES[want[1]].toLowerCase()}.`, () => `Press these: ${want.map((i) => FACES[i].toLowerCase()).join(', ')}.`], st.say, 45);
    const dots = p('', 'phrase'), show = () => { dots.textContent = want.map((_, i) => (i < typed ? '●' : '○')).join(' '); };
    show();
    const pads = h('div', { className: 'pads' }, ...ICONS.map((_, i) => { const b = btn('', () => {
      sfx.bell(i);
      if (i !== want[typed]) { typed = 0; sfx.bad(); hint.miss(); show(); return st.say(`Wrong one. Start again from the ${backwards ? 'end' : 'beginning'}.`); }
      typed++; show(); st.say('');
      if (typed === want.length) { sfx.good(); s.passed = true; save(); render(); }
    }, 'pad-btn'); b.append(...face(i)); return b; }));
    el.replaceChildren(title('you press'), steps('Say “ready” to your partner.', `They’ll read out ${want.length} pictures. Listen to them all.`, backwards ? 'Press them below backwards: the last one they said goes first.' : 'Press them below in the same order.'), dots, pads, st.el, hint.button);
  }

  function ready() {
    el.replaceChildren(h('h2', { textContent: 'Last part: press together' }), steps('Stand side by side, a phone each.', 'Both phones count down at the same moment: 3, 2, 1, Now!', 'Each of you presses your own big button on every “Now!”', `Get ${NEED} in a row to open the door. Miss one and your stars start over.`), btn('We’re both ready', together));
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
    el.replaceChildren(h('h2', { textContent: 'Press on every “Now!”' }), p(`You need ${NEED} in a row.`), lights, big, st.el);
    requestAnimationFrame(loop);
  }

  function render() {
    turn++;
    if (s.role === null) return roles(el, 'Two buttons, one door', 'First, take turns: one of you reads out a pattern of pictures, the other presses it. Then you both press one big button at the same moment. No peeking at each other’s phones.', ['I’ll press first', 'I’ll read first'], ['pressing first', 'reading first'], (r) => { s.role = r; save(); render(); });
    const now = turns[s.round];
    if (now) {
      if (now.who !== s.role) read(now);
      else if (s.passed) swap(el, { mine: s.round % 4, intro: 'That’s the pattern.', done: next });
      else press(now);
      return ctx.skip(el, next);
    }
    if (!s.synced) { ready(); return ctx.skip(el, () => { s.synced = true; save(); render(); }); }
    swap(el, { mine: s.role, theirs: 1 - s.role, intro: 'Perfect timing. If your partner’s still pressing, wait for them. Then trade code phrases to open the door.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
  }
  render();
}
