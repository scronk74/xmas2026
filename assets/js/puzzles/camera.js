// Security Camera: each phone sees different footage. Ask about the other tape, then compare the two.
export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait } = ctx.kit, { rounds, finish } = ctx.data;
  const s = { role: null, round: 0, q: 0, seen: false, waiting: false, rewinds: 2, ...ctx.saved };
  const save = () => ctx.save(s);
  let alive = 0;
  const mine = () => `camera ${s.role + 1}`, theirs = () => `camera ${2 - s.role}`;

  const scene = (cam) => `<svg viewBox="0 0 320 230" role="img" aria-label="Security footage"><path d="M0 0h320v230H0z" fill="#8fa39b"/><path d="M0 0h320L300 14H20z" fill="#5f726b"/><path d="M0 176h320v54H0z" fill="#53655f"/><path d="M0 200h320M60 176L20 230M130 176L112 230M190 176L208 230M260 176L300 230" stroke="#43534e" stroke-width="2"/>
    <g fill="#39463f"><path d="M12 76h296v7H12zM12 144h296v7H12z"/><path d="M30 83v9M290 83v9M30 151v9M290 151v9" stroke="#39463f" stroke-width="6"/></g>
    ${cam.props.map((o, i) => `<g id="prop${i}"><ellipse cx="${o.x}" cy="${o.y + 3}" rx="17" ry="3" fill="#0005"/><text x="${o.x}" y="${o.y}" font-size="34" text-anchor="middle">${o.e}</text></g>`).join('')}
    <g class="walker"><ellipse cy="219" rx="24" ry="5" fill="#0006"/><text y="216" font-size="44" text-anchor="middle">${cam.walker.e}</text><text x="27" y="196" font-size="25" text-anchor="middle">${cam.walker.carry}</text></g></svg>`;

  // One thing disappears partway through, under a burst of static.
  async function footage(seconds, after) {
    const turn = ++alive, cam = rounds[s.round].cams[s.role], left = cam.walker.dir === 'left', bar = h('i');
    const stamp = h('span'), view = h('div', { className: 'cctv', innerHTML: scene(cam) }, h('b', { textContent: 'REC' }), h('em', { textContent: `Camera ${s.role + 1}` }), stamp);
    el.replaceChildren(h('h2', { textContent: `You’re ${mine()}. Watch closely` }), view, h('div', { className: 'track' }, bar));
    const on = () => turn === alive && el.isConnected;
    view.querySelector('.walker').animate((left ? [350, -40] : [-40, 350]).map((v) => ({ transform: `translateX(${v}px)` })), { duration: seconds * 1000, fill: 'forwards' });
    bar.animate([{ width: '100%' }, { width: '0%' }], { duration: seconds * 1000, fill: 'forwards' });
    wait(seconds * 550).then(async () => {
      if (!on()) return;
      view.classList.add('static'); await wait(160); view.querySelector(`#prop${cam.gone}`).remove(); await wait(120); view.classList.remove('static');
    });
    for (let i = 0; i < seconds; i++) { stamp.textContent = `02:1${s.round + 3}:${String(7 + i).padStart(2, '0')}`; sfx.tick(); await wait(1000); if (!on()) return; }
    after();
  }

  const nextTape = () => { s.round++; s.q = 0; s.seen = s.waiting = false; s.rewinds = 2; save(); render(); };
  // Rewatching your own tape only ever helps your partner, so say so.
  const help = (st) => {
    const hint = hinter([() => { s.rewinds++; save(); render(); return `Fine, one more look at ${mine()} on this phone. If you need to know about ${theirs()}, your partner has to rewatch it on theirs.`; }], (t) => { st.say(t); el.querySelector('.status').textContent = t; });
    return { hint, kids: [s.rewinds ? btn(`Rewatch ${mine()} (${s.rewinds} left)`, () => { s.rewinds--; save(); footage(4, render); }, 'btn plain') : p(`No rewatches of ${mine()} left.`), hint.button] };
  };

  // Neither phone may move on while the other still has questions about this tape.
  function hold() {
    const st = status();
    el.replaceChildren(h('h2', { textContent: `Tape ${s.round + 1} done` }), p(`Wait here until your partner finishes too. They may still need to ask what you saw on ${mine()}.`),
      btn('We’ve both finished this tape', nextTape), st.el, ...help(st).kids);
  }

  function ask() {
    const { questions, both } = rounds[s.round], set = [...questions[s.role], both], q = set[s.q], joint = q === both, st = status(), { hint, kids } = help(st);
    let misses = 0;
    const answers = h('div', { className: joint ? 'pair three' : 'pair' }, ...q.options.map((o) => btn(o, async () => {
      if (o === q.a) {
        sfx.good(); s.q++;
        if (s.q === set.length) s.waiting = true;
        save(); return render();
      }
      sfx.bad(); hint.miss(); const lock = ++misses * 5; st.say(`Wrong. The lock needs ${lock} seconds to calm down. Guessing makes it worse.`);
      [...answers.children].forEach((b) => { b.disabled = true; });
      await wait(lock * 1000);
      [...answers.children].forEach((b) => { b.disabled = false; }); st.say(joint ? 'Go through both lists again, out loud.' : `Ask your partner to think again about ${theirs()}.`);
    }, 'btn plain big')));
    el.replaceChildren(h('h2', { textContent: `Tape ${s.round + 1}, question ${s.q + 1} of ${set.length}` }),
      p(joint ? 'Work this one out together:' : 'Ask your partner:'), p(q.q, 'phrase'), p(joint ? 'Tell each other everything you remember on the shelves.' : `You haven’t seen ${theirs()}. Only your partner has.`), answers, st.el, ...kids);
  }

  function render() {
    alive++;
    if (s.role === null) return roles(el, 'Two cameras, two agents', 'You each see a different camera. Then you’ll be asked about the one your partner saw. No peeking at each other’s phones.', ['I’m on camera 1', 'I’m on camera 2'], ['camera 1', 'camera 2'], (r) => { s.role = r; save(); render(); });
    if (s.round >= rounds.length) return swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'You know exactly who did it. Trade code phrases to file the report.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
    if (s.waiting) hold();
    else if (s.seen) ask();
    else {
      const sec = rounds[s.round].seconds;
      el.replaceChildren(h('h2', { textContent: `You’re ${mine()}. Tape ${s.round + 1} of ${rounds.length}` }), p(`You get ${sec} seconds. Remember what’s on the shelves, who walks by, and what they’re carrying. Halfway through, one thing disappears. Catch it.`),
        btn('Play my tape', () => footage(sec, () => { s.seen = true; save(); render(); })));
    }
    ctx.skip(el, nextTape);
  }
  render();
}
