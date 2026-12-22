// Security Camera: each phone sees different footage, then gets questions about the other phone's footage.
export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait } = ctx.kit, { rounds, finish } = ctx.data;
  const s = { role: null, round: 0, q: 0, seen: false, waiting: false, rewinds: 2, ...ctx.saved };
  const save = () => ctx.save(s);
  let alive = 0;

  const scene = (cam, n) => h('div', { className: 'cctv', innerHTML: `<svg viewBox="0 0 320 230" role="img" aria-label="Security footage"><path d="M0 0h320v230H0z" fill="#12322c"/><path d="M0 176h320v54H0z" fill="#0c2420"/><path d="M12 78H308M12 146H308" stroke="#6d4320" stroke-width="6"/>${cam.props.map((o) => `<text x="${o.x}" y="${o.y}" font-size="34" text-anchor="middle">${o.e}</text>`).join('')}<g class="walker"><text y="214" font-size="42" text-anchor="middle">${cam.walker.e}</text><text x="26" y="196" font-size="24" text-anchor="middle">${cam.walker.carry}</text></g><text x="10" y="18" font-size="12" fill="#f8e9cb">Camera ${n + 1}</text></svg>` });

  async function footage(seconds, after) {
    const turn = ++alive, cam = rounds[s.round].cams[s.role], view = scene(cam, s.role), bar = h('i'), left = cam.walker.dir === 'left';
    el.replaceChildren(h('h2', { textContent: `You’re camera ${s.role + 1}. Watch closely` }), view, h('div', { className: 'track' }, bar));
    const x = left ? [350, -40] : [-40, 350];
    view.querySelector('.walker').animate(x.map((v) => ({ transform: `translateX(${v}px)` })), { duration: seconds * 1000, fill: 'forwards' });
    bar.animate([{ width: '100%' }, { width: '0%' }], { duration: seconds * 1000, fill: 'forwards' });
    for (let i = 0; i < seconds; i++) { sfx.tick(); await wait(1000); if (turn !== alive || !el.isConnected) return; }
    after();
  }

  const mine = () => `camera ${s.role + 1}`, theirs = () => `camera ${2 - s.role}`;
  const nextTape = () => { s.round++; s.q = 0; s.seen = s.waiting = false; s.rewinds = 2; save(); render(); };
  // Rewatching your own tape only ever helps your partner, so say so.
  const help = (st) => {
    const hint = hinter([() => { s.rewinds++; save(); render(); return `Fine, one more look at ${mine()} on this phone. If you need to know about ${theirs()}, your partner has to rewatch it on theirs.`; }], (t) => { st.say(t); el.querySelector('.status').textContent = t; });
    return { hint, kids: [s.rewinds ? btn(`Rewatch ${mine()} for your partner (${s.rewinds} left)`, () => { s.rewinds--; save(); footage(3, render); }, 'btn plain') : p(`No rewatches of ${mine()} left.`), hint.button] };
  };

  // Neither phone may move on while the other still has questions about this tape.
  function hold() {
    const st = status();
    el.replaceChildren(h('h2', { textContent: `You’re ${mine()}. Tape ${s.round + 1} done` }), p(`Wait here until your partner finishes too. They may still need to ask what you saw on ${mine()}.`),
      btn('We’ve both finished this tape', nextTape), st.el, ...help(st).kids);
  }

  function ask() {
    const set = rounds[s.round].questions[s.role], q = set[s.q], st = status(), { hint, kids } = help(st);
    const answers = h('div', { className: 'pair' }, ...q.options.map((o) => btn(o, async () => {
      if (o === q.a) {
        sfx.good(); s.q++;
        if (s.q === set.length) s.waiting = true;
        save(); return render();
      }
      sfx.bad(); hint.miss(); st.say('Buzz. Wrong. The lock needs four seconds to calm down.');
      [...answers.children].forEach((b) => { b.disabled = true; });
      await wait(4000);
      [...answers.children].forEach((b) => { b.disabled = false; }); st.say(`Ask your partner to think again about ${theirs()}.`);
    }, 'btn plain big')));
    el.replaceChildren(h('h2', { textContent: `You’re ${mine()}. Tape ${s.round + 1}, question ${s.q + 1} of ${set.length}` }),
      p('Ask your partner:'), p(q.q, 'phrase'), p(`You haven’t seen ${theirs()}. Only your partner has.`), answers, st.el, ...kids);
  }

  function render() {
    alive++;
    if (s.role === null) return roles(el, 'Two cameras, two agents', 'You each see a different camera. Then you’ll be asked about the one your partner saw. No peeking at each other’s phones.', ['I’m on camera 1', 'I’m on camera 2'], ['camera 1', 'camera 2'], (r) => { s.role = r; save(); render(); });
    if (s.round >= rounds.length) return swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'You know exactly who did it. Trade code phrases to file the report.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
    if (s.waiting) hold();
    else if (s.seen) ask();
    else {
      const sec = rounds[s.round].seconds;
      el.replaceChildren(h('h2', { textContent: `You’re ${mine()}. Tape ${s.round + 1} of ${rounds.length}` }), p(`You get ${sec} seconds. Remember what’s on the shelves, how many of each, who walks by, and what they’re carrying. Your partner will have to ask you about it.`),
        btn('Play my tape', () => footage(sec, () => { s.seen = true; save(); render(); })));
    }
    ctx.skip(el, nextTape);
  }
  render();
}
