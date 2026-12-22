// Laser Shaft: aim a laser using two half-maps, then lower Ace down the shaft.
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
  const { h, btn, p, sfx, hinter, status, roles, swap } = ctx.kit, { rooms, bars, finish } = ctx.data;
  const s = { role: null, step: 0, mirrors: null, marks: {}, fired: false, dropped: false, ...ctx.saved };
  const save = () => ctx.save(s);
  const next = () => { s.step++; s.mirrors = null; s.marks = {}; s.fired = false; save(); render(); };
  let stop = () => {};

  function grid(inner, onTap) {
    let g = '';
    for (let i = 0; i < N; i++) { g += `<text x="${50 + i * 56}" y="14">${L[i]}</text><text x="10" y="${54 + i * 56}">${i + 1}</text>`; for (let j = 0; j < N; j++) g += `<rect x="${22 + i * 56}" y="${22 + j * 56}" width="54" height="54" fill="#2a1210" data-k="${i},${j}"/>`; }
    const box = h('div', { className: 'lasers', innerHTML: `<svg viewBox="0 0 312 312"><g font-family="Familjen" font-weight="700" font-size="14" text-anchor="middle" fill="#f8e9cb">${g}</g>${inner}</svg>` });
    if (onTap) box.onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) onTap(k); };
    return box;
  }
  const at = (k) => k.split(',').map((n) => 49 + n * 56);

  const name = (k) => `${L[k[0]]}${+k[2] + 1}`, names = (a) => a.map(name).join(', ');
  const sensor = (k) => { const [x, y] = at(k); return `<circle cx="${x}" cy="${y}" r="17" fill="#d9a441" pointer-events="none"/>`; };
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
      const beam = Object.entries(s.marks).map(([k, m]) => (m === 1 ? sensor(k) : trap(k))).join('') + start(room.enter) + `<polyline points="${pts.map(([x, y]) => `${49 + x * 56},${49 + y * 56}`).join(' ')}" fill="none" stroke="#ff4766" stroke-width="4" pointer-events="none"/>`;
      holder.replaceChildren(grid(beam + Object.entries(s.mirrors).map(([k, m]) => { const [x, y] = at(k), d = m ? 1 : -1; return `<path d="M${x - 18} ${y - 18 * d}L${x + 18} ${y + 18 * d}" stroke="#a9d3d6" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`; }).join(''),
        (k) => {
          if (s.mirrors[k] !== undefined) { s.mirrors[k] ^= 1; if (st.el.textContent) st.say('Mirror turned. Tap Fire to test it.'); }
          else { s.marks[k] = ((s.marks[k] ?? 0) + 1) % 3; if (!s.marks[k]) delete s.marks[k]; }
          sfx.click(); save(); draw();
        }));
    };
    draw();
    el.replaceChildren(h('h2', { textContent: `Room ${s.step + 1}: you’ve got the mirrors` }), p('Bend the laser through every sensor without touching a trap. Only your partner can see where those are, so ask.'), holder, p('The laser starts at the white arrow. Tap a mirror to turn it. Tap an empty square to mark it: once for a sensor, twice for a trap. You might not need every mirror.'), st.el,
      btn('Fire', () => { if (solved(room, s.mirrors)) { sfx.zap(); sfx.good(); s.fired = true; save(); return render(); } sfx.bad(); hint.miss(); const c = trace(room.enter, s.mirrors).cells, lit = room.sensors.filter((x) => c.includes(x)), dark = room.sensors.filter((x) => !c.includes(x)), hit = room.traps.filter((x) => c.includes(x)); st.say(`${lit.length} of ${room.sensors.length} sensors lit.${dark.length ? ` Still dark: ${names(dark)}.` : ''}${hit.length ? ` You’re crossing a trap at ${names(hit)}.` : ''}`); }), hint.button);
  }

  function spotter(room) {
    const marks = room.sensors.map(sensor).join('') + room.traps.map(trap).join('') + start(room.enter);
    const box = h('div');
    swap(box, { theirs: s.step, intro: 'Your partner gets a code phrase when it works.', done: next });
    el.replaceChildren(h('h2', { textContent: `Room ${s.step + 1}: you’ve got the blueprint` }), p('Your partner can’t see any of this. Call it out, like “B3 is a sensor.” Gold circles are sensors, and their laser has to cross every one. Red crosses are traps, and it can’t touch any. The laser starts at the white arrow.'), grid(marks), box);
  }

  function drop() {
    const st = status(), W = 300, H = 380, GAP = 105, end = bars.length * GAP + 150;
    const view = h('div', { className: 'shaft', innerHTML: `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#1d0a10"/><g class="world"></g><path class="rope" stroke="#f0cf86" stroke-width="3" stroke-dasharray="5 3"/><g class="ace"><path d="M-9 -22h18l-3 14H-6z" fill="#171318"/><rect x="-11" y="-10" width="22" height="22" rx="4" fill="#211b22"/><circle cy="20" r="11" fill="#eebd94"/><path d="M-11 15h22v6h-22z" fill="#171318"/><path d="M-11 24Q0 38 11 24L8 33H-8z" fill="#3b2016"/></g></svg>` });
    const world = view.querySelector('.world'), ace = view.querySelector('.ace'), rope = view.querySelector('.rope');
    let x = W / 2, vx = 0, depth = 0, safe = 0, dir = 0, low = false, tilt = null, frame = 0, last = 0, pause = 0;
    const hold = (text, on, off) => { const b = btn(text, null, 'btn hold'); b.onpointerdown = (e) => { e.preventDefault(); on(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = (e) => e.preventDefault(); return b; };
    const onTilt = (e) => { if (e.gamma !== null) tilt = Math.max(-1, Math.min(1, e.gamma / 28)); };
    const ask = btn('Turn on tilt', async () => {
      try {
        if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
        addEventListener('deviceorientation', onTilt); st.say('Tilt your phone to swing. Hold “Lower” to go down.');
        setTimeout(() => { if (tilt === null) st.say('No tilt here. Use the arrow buttons.'); else ask.hidden = true; }, 900);
      } catch { st.say('No tilt, no problem. Use the arrow buttons.'); }
    }, 'btn plain');
    const isOn = (b, t) => !b.blink || (t / 1000 + b.blink) % 2.6 < 1.5;
    const hint = hinter([() => 'Lower him a little, stop, line up, then go. There’s no clock.', () => { safe = depth = Math.min(end, safe + GAP * 3); return 'I moved the winch down past a few for you. Tell no one.'; }], st.say, 45);
    stop = () => { cancelAnimationFrame(frame); removeEventListener('deviceorientation', onTilt); stop = () => {}; };
    const loop = (t) => {
      if (!el.isConnected || !view.isConnected) return stop();
      const dt = Math.min((t - last) / 1000 || 0, 0.04); last = t;
      if (t > pause) {
        vx += ((dir || tilt || 0) * 260 - vx) * Math.min(1, dt * 5); x = Math.max(16, Math.min(W - 16, x + vx * dt));
        const before = depth; if (low) depth += 85 * dt;
        bars.forEach((b, i) => {
          const y = (i + 1) * GAP + 60, hit = (depth + 32 > y && depth - 20 < y) && isOn(b, t) && (x - 12 < b.gap - b.w / 2 || x + 12 > b.gap + b.w / 2);
          if (hit && t > pause) { sfx.zap(); hint.miss(); depth = safe; x = W / 2; vx = 0; low = false; pause = t + 700; st.say('Ace: “I meant to do that.” Back up a bit.'); }
          else if (before - 24 <= y && depth - 24 > y && i % 3 === 2) { safe = depth + 2; sfx.tick(); st.say('Checkpoint.'); }
        });
        if (depth >= end - 60) { stop(); s.dropped = true; save(); sfx.win(); return render(); }
      }
      const top = depth - 110;
      world.innerHTML = bars.map((b, i) => { const y = (i + 1) * GAP + 60 - top; if (y < -10 || y > H + 10) return ''; const c = isOn(b, t) ? '#ff4766' : '#ff476633'; return `<path d="M0 ${y}H${b.gap - b.w / 2}M${b.gap + b.w / 2} ${y}H${W}" stroke="${c}" stroke-width="5"/>`; }).join('') + `<rect x="60" y="${end - top}" width="180" height="60" fill="#d9a441"/>`;
      ace.setAttribute('transform', `translate(${x} 110) rotate(${-vx / 14})`); rope.setAttribute('d', `M${W / 2} 0L${x} 88`);
      frame = requestAnimationFrame(loop);
    };
    el.replaceChildren(h('h2', { textContent: 'Lower Ace down the shaft' }), p('You both have to get your own Ace down. Don’t touch the lasers.'), ask, view,
      h('div', { className: 'pad' }, hold('◀', () => { dir = -1; }, () => { dir = 0; }), hold('Lower', () => { low = true; }, () => { low = false; }), hold('▶', () => { dir = 1; }, () => { dir = 0; })), st.el, hint.button);
    frame = requestAnimationFrame(loop);
  }

  function render() {
    stop();
    if (s.role === null) return roles(el, 'Get through the laser room', 'One of you turns mirrors. The other has the blueprint. Then you trade.', ['I’ll turn the mirrors first', 'I’ll read the blueprint first'], ['on mirrors to start', 'on the blueprint to start'], (r) => { s.role = r; save(); render(); });
    const room = rooms[s.step];
    if (room) {
      if (s.step % 2 !== s.role) spotter(room);
      else if (s.fired) swap(el, { mine: s.step, intro: 'Direct hit. The door’s open.', done: next });
      else shooter(room);
      return ctx.skip(el, next);
    }
    if (!s.dropped) { drop(); return ctx.skip(el, () => { s.dropped = true; save(); render(); }); }
    swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'He’s down. He’s posing. When your partner’s Ace lands too, trade code phrases.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
  }
  render();
}
