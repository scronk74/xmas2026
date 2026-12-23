// Laser Shaft: aim a laser using two half-maps. One phone has the mirrors, the other has the blueprint.
export const N = 5;
// mirrors: { "x,y": 0 for / or 1 for \ }. The beam comes in from the left on row `enter`.
export function trace(enter, mirrors) {
  let x = -1, y = enter, dx = 1, dy = 0; const cells = [], pts = [[-0.5, enter]];
  for (let i = 0; i < 80; i++) {
    x += dx; y += dy; pts.push([x, y]);
    if (x < 0 || y < 0 || x >= N || y >= N) break;
    cells.push(`${x},${y}`);
    const m = mirrors[`${x},${y}`];
    if (m !== undefined) [dx, dy] = m ? [dy, dx] : [-dy, -dx];
  }
  return { cells, pts };
}
export const solved = (room, mirrors) => { const { cells } = trace(room.enter, mirrors); return room.sensors.every((c) => cells.includes(c)) && !room.traps.some((c) => cells.includes(c)); };
const L = 'ABCDE';

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap } = ctx.kit, { rooms, finish } = ctx.data;
  const s = { role: null, step: 0, mirrors: null, marks: {}, fired: false, ...ctx.saved };
  const save = () => ctx.save(s);
  const next = () => { s.step++; s.mirrors = null; s.marks = {}; s.fired = false; save(); render(); };

  function grid(inner, onTap) {
    let g = '';
    for (let i = 0; i < N; i++) { g += `<text x="${50 + i * 56}" y="14">${L[i]}</text><text x="10" y="${54 + i * 56}">${i + 1}</text>`; for (let j = 0; j < N; j++) g += `<rect x="${22 + i * 56}" y="${22 + j * 56}" width="54" height="54" rx="3" fill="${(i + j) % 2 ? '#241018' : '#2c141c'}" data-k="${i},${j}"/>`; }
    const box = h('div', { className: 'lasers', innerHTML: `<svg viewBox="0 0 312 312"><g font-family="Familjen" font-weight="700" font-size="14" text-anchor="middle" fill="#f8e9cb">${g}</g>${inner}</svg>` });
    if (onTap) box.onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) onTap(k); };
    return box;
  }
  const at = (k) => k.split(',').map((n) => 49 + n * 56);

  const name = (k) => `${L[k[0]]}${+k[2] + 1}`, names = (a) => a.map(name).join(', ');
  const sensor = (k) => { const [x, y] = at(k); return `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="19" fill="#d9a441" opacity=".25"/><path d="M${x} ${y - 15}l13 8v14l-13 8-13-8v-14z" fill="#d9a441"/><path d="M${x} ${y - 15}l13 8-13 7-13-7z" fill="#f7d98a"/></g>`; };
  const trap = (k) => { const [x, y] = at(k); return `<path d="M${x - 13} ${y - 13}l26 26M${x + 13} ${y - 13}l-26 26" stroke="#ff4766" stroke-width="6" pointer-events="none"/>`; };
  const start = (row) => `<path d="M22 ${37 + row * 56}l15 12-15 12z" fill="#f8e9cb" pointer-events="none"/>`;

  function shooter(room) {
    s.mirrors = Object.fromEntries(Object.keys(room.initial).map((k) => [k, s.mirrors?.[k] ?? room.initial[k]]));
    const st = status();
    const hint = hinter([() => 'Ask your partner for the sensors first. The traps only matter once you’re close.', ...[0, 1, 2].map(() => () => { const k = Object.keys(room.solution).find((m) => s.mirrors[m] !== room.solution[m]); if (!k) return 'It looks right to me. Fire.'; s.mirrors[k] = room.solution[k]; save(); draw(); return `I turned the mirror at ${name(k)}. Leave that one alone.`; })], st.say);
    const holder = h('div');
    const draw = () => {
      const { pts } = trace(room.enter, s.mirrors), [[px, py], [qx, qy]] = pts.slice(-2);
      pts[pts.length - 1] = [(px + qx) / 2, (py + qy) / 2]; // stop at the wall, not over the labels
      const path = pts.map(([x, y]) => `${49 + x * 56},${49 + y * 56}`).join(' '), ray = (c, n, o) => `<polyline points="${path}" fill="none" stroke="${c}" stroke-width="${n}" opacity="${o}" stroke-linejoin="round" pointer-events="none"/>`;
      const beam = Object.entries(s.marks).map(([k, m]) => (m === 1 ? sensor(k) : trap(k))).join('') + start(room.enter) + ray('#ff4766', 14, 0.22) + ray('#ff4766', 5, 1) + ray('#ffd9de', 1.6, 1);
      holder.replaceChildren(grid(beam + Object.entries(s.mirrors).map(([k, m]) => { const [x, y] = at(k), d = m ? 1 : -1; const l = `M${x - 18} ${y - 18 * d}L${x + 18} ${y + 18 * d}`; return `<g pointer-events="none" stroke-linecap="round"><path d="${l}" stroke="#6d4320" stroke-width="13"/><path d="${l}" stroke="#a9d3d6" stroke-width="8"/><path d="${l}" stroke="#f3fdff" stroke-width="2"/></g>`; }).join(''),
        (k) => {
          if (s.mirrors[k] !== undefined) { s.mirrors[k] ^= 1; if (st.el.textContent) st.say('Mirror turned. Tap Fire to test it.'); }
          else { s.marks[k] = ((s.marks[k] ?? 0) + 1) % 3; if (!s.marks[k]) delete s.marks[k]; }
          sfx.click(); save(); draw();
        }));
    };
    draw();
    // Says how many, never which, so the partner's blueprint stays essential. Three wild shots overheat it.
    let shots = 0;
    const fire = btn('Fire', async () => {
      if (solved(room, s.mirrors)) { sfx.zap(); sfx.good(); s.fired = true; save(); return render(); }
      sfx.bad(); hint.miss();
      const c = trace(room.enter, s.mirrors).cells, lit = room.sensors.filter((x) => c.includes(x)).length, hit = room.traps.some((x) => c.includes(x));
      const text = `${lit} of ${room.sensors.length} sensors lit.${hit ? ' And you’ve tripped a trap.' : ''} Ask your partner to check your marks.`;
      if (++shots % 3) return st.say(text);
      fire.disabled = true; st.say(`${text} The laser’s overheated. Talk it through for ten seconds.`);
      await ctx.kit.wait(10000); fire.disabled = false;
    });
    el.replaceChildren(h('h2', { textContent: `Room ${s.step + 1}: you’ve got the mirrors` }), p('Bend the laser through every sensor without touching a trap. Only your partner can see where those are, so ask.'), holder, p('The laser starts at the white arrow. Tap a mirror to turn it. Tap an empty square to mark it: once for a sensor, twice for a trap. You might not need every mirror.'), st.el,
      fire, hint.button);
  }

  function spotter(room) {
    const marks = room.sensors.map(sensor).join('') + room.traps.map(trap).join('') + start(room.enter);
    const box = h('div');
    swap(box, { theirs: s.step, intro: 'Your partner gets a code phrase when it works.', done: next });
    el.replaceChildren(h('h2', { textContent: `Room ${s.step + 1}: you’ve got the blueprint` }), p('Your partner can’t see any of this. Call it out, like “B3 is a sensor.” Gold circles are sensors, and their laser has to cross every one. Red crosses are traps, and it can’t touch any. The laser starts at the white arrow.'), grid(marks), box);
  }

  function render() {
    if (s.role === null) return roles(el, 'Get through the laser room', 'One of you turns mirrors. The other has the blueprint. You trade after every room, and there are four.', ['I’ll turn the mirrors first', 'I’ll read the blueprint first'], ['on mirrors to start', 'on the blueprint to start'], (r) => { s.role = r; save(); render(); });
    const room = rooms[s.step];
    if (room) {
      if (s.step % 2 !== s.role) spotter(room);
      else if (s.fired) swap(el, { mine: s.step, intro: 'Direct hit. The door’s open.', done: next });
      else shooter(room);
      return ctx.skip(el, next);
    }
    swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'Every sensor’s lit. Trade code phrases to shut the lasers down.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
  }
  render();
}
