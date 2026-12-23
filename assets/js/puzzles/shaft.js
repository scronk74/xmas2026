// Laser Shaft: aim a laser using two half-maps, then lower Ace down a dark shaft that only your partner can see.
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
const L = 'ABCDEF';
// The shaft is six columns wide. A bar has a gap at one column, or no gap and a blink that both phones time off the clock.
export const COL = 50, HALF = 40;
export const blocked = (bar, x, now) => (bar.blink === undefined ? Math.abs(x - (bar.col + 0.5) * COL) > HALF - 12 : (now / 1000 + bar.blink) % 4 < 2);

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap } = ctx.kit, { rooms, drops, finish } = ctx.data;
  const s = { role: null, step: 0, mirrors: null, marks: {}, fired: false, ...ctx.saved };
  const save = () => ctx.save(s);
  const next = () => { s.step++; s.mirrors = null; s.marks = {}; s.fired = false; save(); render(); };
  let stop = () => {};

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

  const TOP = 70, GAPY = 110, letters = (y) => [...L].map((c, i) => `<text x="${(i + 0.5) * COL}" y="${y}">${c}</text>`).join('');
  const lane = (bar, y) => (bar.blink === undefined ? `M0 ${y}H${Math.max(0, (bar.col + 0.5) * COL - HALF)}M${Math.min(300, (bar.col + 0.5) * COL + HALF)} ${y}H300` : `M0 ${y}H300`);

  // One phone lowers Ace blind. The other sees every laser and talks him down.
  function lower(bars) {
    const st = status(), W = 300, H = 380, end = bars.length * GAPY + 150, yOf = (i) => (i + 1) * GAPY + TOP;
    const view = h('div', { className: 'shaft', innerHTML: `<svg viewBox="0 0 ${W} ${H}"><defs><radialGradient id="torch"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#12070c"/><g class="world"></g><circle class="torch" r="85" fill="url(#torch)"/><path class="rope" stroke="#f0cf86" stroke-width="3" stroke-dasharray="5 3"/><g class="ace"><g transform="translate(0 -62) scale(.8)">${document.getElementById('acefig').innerHTML}</g></g><rect width="${W}" height="24" fill="#12070c"/><g class="tags" font-size="15">${letters(17)}</g></svg>` });
    const world = view.querySelector('.world'), ace = view.querySelector('.ace'), rope = view.querySelector('.rope'), torch = view.querySelector('.torch');
    let x = W / 2, vx = 0, depth = 0, safe = 0, dir = 0, low = false, tilt = null, frame = 0, last = 0, pause = 0, flash = {}, peek = 0;
    const hold = (text, on, off) => { const b = btn(text, null, 'btn hold'); b.onpointerdown = (e) => { e.preventDefault(); on(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = (e) => e.preventDefault(); return b; };
    const onTilt = (e) => { if (e.gamma !== null) tilt = Math.max(-1, Math.min(1, e.gamma / 28)); };
    const ask = btn('Steer by tilting instead', async () => {
      try {
        if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
        addEventListener('deviceorientation', onTilt); st.say('Tilt your phone to swing. Hold “Lower” to go down.');
        setTimeout(() => { if (tilt === null) st.say('No tilt here. Use the arrow buttons.'); else ask.hidden = true; }, 900);
      } catch { st.say('No tilt, no problem. Use the arrow buttons.'); }
    }, 'btn plain');
    const hint = hinter([() => 'Line up before you drop. For a blinking laser, stop above it and go the moment your partner says it’s off.', () => { peek = performance.now() + 8000; return 'Lights on for eight seconds. Look fast.'; }], st.say, 45);
    stop = () => { cancelAnimationFrame(frame); removeEventListener('deviceorientation', onTilt); stop = () => {}; };
    const loop = (t) => {
      if (!el.isConnected || !view.isConnected) return stop();
      const dt = Math.min((t - last) / 1000 || 0, 0.04), now = Date.now(); last = t;
      if (t > pause) {
        vx += ((dir || tilt || 0) * 200 - vx) * Math.min(1, dt * 6); x = Math.max(16, Math.min(W - 16, x + vx * dt));
        const before = depth; if (low) depth += 95 * dt;
        bars.forEach((b, i) => {
          const y = yOf(i);
          if (t > pause && depth + 28 > y && depth - 18 < y && blocked(b, x, now)) { sfx.zap(); hint.miss(); flash[i] = t + 1500; depth = safe; x = W / 2; vx = 0; low = false; pause = t + 700; st.say(`Laser ${i + 1}. Ace: “I meant to do that.” Back up you go.`); }
          else if (before - 18 <= y && depth - 18 > y) { if (i % 2) { safe = depth + 2; st.say(`Past laser ${i + 1}. If he’s zapped now, he restarts here.`); } else st.say(`Past laser ${i + 1}.`); sfx.good(); }
        });
        if (depth >= end - 50) { stop(); s.fired = true; save(); sfx.win(); return render(); }
      }
      const top = depth - 130;
      world.innerHTML = Array.from({ length: 12 }, (_, i) => { const y = i * 40 - ((top % 40) + 40) % 40; return `<path d="M0 ${y}H300" stroke="#2b141d" stroke-width="2"/>`; }).join('') + `<path d="M${[1, 2, 3, 4, 5].map((i) => `${i * COL} 0V380`).join('M')}" stroke="#2b141d" stroke-width="2"/>` + bars.map((b, i) => {
        const y = yOf(i) - top; if (y < -12 || y > H + 12) return '';
        const shown = flash[i] > t || peek > t;
        return `<g class="tags"><circle cx="14" cy="${y}" r="12" fill="#d9a441"/><circle cx="286" cy="${y}" r="12" fill="#d9a441"/><text x="14" y="${y + 5}" fill="#2a1210" font-size="15">${i + 1}</text><text x="286" y="${y + 5}" fill="#2a1210" font-size="15">${i + 1}</text></g>${shown ? `<path d="${lane(b, y)}" stroke="#ff4766" stroke-width="6" opacity="${b.blink === undefined || blocked(b, x, now) ? 1 : 0.2}"/>` : ''}`;
      }).join('') + `<path d="M40 ${end - top}h220v60H40z" fill="#ffd76a"/>`;
      ace.setAttribute('transform', `translate(${x} 130) rotate(${-vx / 14})`); torch.setAttribute('cx', x); torch.setAttribute('cy', 165); rope.setAttribute('d', `M${W / 2} 0L${x} 70`);
      frame = requestAnimationFrame(loop);
    };
    el.replaceChildren(h('h2', { textContent: 'You’ve got the winch' }), p('It’s dark down there. Your partner can see the lasers and you can’t. Swing Ace under the letter they call, then lower him past each numbered laser.'), view,
      h('div', { className: 'pad' }, hold('◀', () => { dir = -1; }, () => { dir = 0; }), hold('Lower', () => { low = true; }, () => { low = false; }), hold('▶', () => { dir = 1; }, () => { dir = 0; })), st.el, ask, hint.button);
    frame = requestAnimationFrame(loop);
  }

  function guide(bars) {
    const box = h('div'), H = bars.length * 60 + 60, y = (i) => 62 + i * 60;
    const view = h('div', { className: 'shaft', innerHTML: `<svg viewBox="0 0 300 ${H}"><rect width="300" height="${H}" fill="#1d0a10"/><path d="M${[1, 2, 3, 4, 5].map((i) => `${i * COL} 28V${H}`).join('M')}" stroke="#3a1a25" stroke-width="2"/><g class="tags" font-size="17">${letters(19)}</g>${bars.map((b, i) => `<path class="bar" d="${lane(b, y(i))}" stroke="#ff4766" stroke-width="6"/><g class="tags"><circle cx="14" cy="${y(i)}" r="13" fill="#d9a441"/><text x="14" y="${y(i) + 5}" fill="#2a1210" font-size="16">${i + 1}</text></g>${b.blink === undefined ? '' : `<text class="now" x="150" y="${y(i) - 10}" text-anchor="middle" font-size="15" font-weight="700" font-family="Familjen" fill="#ffd76a"></text>`}`).join('')}</svg>` });
    const lines = view.querySelectorAll('.bar'), words = view.querySelectorAll('.now'), blinkers = bars.filter((b) => b.blink !== undefined);
    const loop = () => {
      if (!view.isConnected) return;
      const now = Date.now();
      bars.forEach((b, i) => { if (b.blink !== undefined) lines[i].setAttribute('opacity', blocked(b, 0, now) ? 1 : 0.12); });
      blinkers.forEach((b, i) => { words[i].textContent = blocked(b, 0, now) ? 'On. Wait' : 'Off. Go now!'; });
      requestAnimationFrame(loop);
    };
    swap(box, { theirs: s.step, intro: 'They get a code phrase when he’s down.', done: next });
    el.replaceChildren(h('h2', { textContent: 'You’ve got the laser map' }), p('Your partner is lowering Ace in the dark. Call out the letter with the gap, like “Laser 1, go to B.” If a laser has no gap, it blinks. Shout when it’s off.'), view, box);
    requestAnimationFrame(loop);
  }

  function render() {
    stop();
    if (s.role === null) return roles(el, 'Get through the laser room', 'One of you turns mirrors. The other has the blueprint. Then you trade, and after that somebody has to lower Ace.', ['I’ll turn the mirrors first', 'I’ll read the blueprint first'], ['on mirrors to start', 'on the blueprint to start'], (r) => { s.role = r; save(); render(); });
    const room = rooms[s.step];
    if (room) {
      if (s.step % 2 !== s.role) spotter(room);
      else if (s.fired) swap(el, { mine: s.step, intro: 'Direct hit. The door’s open.', done: next });
      else shooter(room);
      return ctx.skip(el, next);
    }
    const bars = drops[s.step - rooms.length];
    if (bars) {
      if (s.step % 2 !== s.role) guide(bars);
      else if (s.fired) swap(el, { mine: s.step, intro: 'He’s through. He’s posing.', done: next });
      else lower(bars);
      return ctx.skip(el, next);
    }
    swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'Ace has landed. He’s asking for applause. Trade code phrases instead.', done: async () => { if (await ctx.check(finish)) ctx.reveal(); } });
  }
  render();
}
