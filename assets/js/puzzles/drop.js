// The Drop: tilt to swing Ace on his rope and lower him past the lasers. First with the lights on, then in the dark with a partner's map.
const L = 'ABCDEF', TOP = 70, GAPY = 110;
// The shaft is six columns wide. A bar has a gap at one column, or no gap and a blink that both phones time off the clock.
export const COL = 50, HALF = 40;
export const blocked = (bar, x, now) => (bar.blink === undefined ? Math.abs(x - (bar.col + 0.5) * COL) > HALF - 12 : (now / 1000 + bar.blink) % 4 < 2);
// Degrees of sideways tilt to a push from -1 to 1, ignoring small wobbles.
export const push = (deg) => { const d = Math.abs(deg) - 2; return d <= 0 ? 0 : Math.sign(deg) * Math.min(1, d / 20); };

let tilting = false; // stays on between levels once the phone has said yes

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap } = ctx.kit, { warmup, dark, finish } = ctx.data;
  const s = { role: null, step: 0, down: false, ...ctx.saved };
  const save = () => ctx.save(s);
  const next = () => { s.step++; s.down = false; save(); render(); el.scrollIntoView(); };
  let stop = () => {};
  const letters = (y) => [...L].map((c, i) => `<text x="${(i + 0.5) * COL}" y="${y}">${c}</text>`).join('');
  const lane = (bar, y) => (bar.blink === undefined ? `M0 ${y}H${Math.max(0, (bar.col + 0.5) * COL - HALF)}M${Math.min(300, (bar.col + 0.5) * COL + HALF)} ${y}H300` : `M0 ${y}H300`);
  const tag = (x, y, r, n) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9a441"/><text x="${x}" y="${y + 5}" fill="#2a1210" font-size="15">${n}</text>`;

  // iPhones only share tilt after a tap and a yes, so this always sits behind a button.
  async function askTilt() {
    try {
      if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false;
      return await new Promise((done) => {
        const heard = (e) => { if (e.gamma !== null) { removeEventListener('deviceorientation', heard); done(true); } };
        addEventListener('deviceorientation', heard); setTimeout(() => { removeEventListener('deviceorientation', heard); done(false); }, 1000);
      });
    } catch { return false; }
  }
  function ready(bars, lights) {
    const st = status(), go = btn('Start with tilt', async () => {
      go.disabled = true; tilting = tilting || await askTilt();
      if (tilting) return lower(bars, lights);
      go.disabled = false; st.say('This phone isn’t sharing its tilt. Use the buttons instead.');
    });
    el.replaceChildren(h('h2', { textContent: lights ? 'Practice run, lights on' : 'You’ve got the rope' }),
      p(lights ? 'Each of you lowers your own Ace. Tilt your phone left and right to swing him, and hold “Lower” to let out rope. Line him up with each gap. If a laser has no gap, wait for it to blink off.'
        : 'Somebody cut the lights. Your partner can see the lasers and you can’t. Swing Ace under the letter they call, then lower him past each numbered laser.'),
      p('Hold your phone the way you normally would, tipped back a little. However you’re holding it when you start counts as straight. If the screen flips sideways, turn on rotation lock.'), go, btn('Use buttons instead', () => { tilting = false; lower(bars, lights); }, 'btn plain'), st.el);
  }

  function lower(bars, lights) {
    stop();
    const st = status(), W = 300, H = 380, end = bars.length * GAPY + 150, yOf = (i) => (i + 1) * GAPY + TOP, usingTilt = tilting;
    const view = h('div', { className: 'shaft', innerHTML: `<svg viewBox="0 0 ${W} ${H}"><defs><radialGradient id="torch"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${lights ? '#3a1822' : '#12070c'}"/><g class="world"></g><circle class="torch" r="85" cy="165" fill="url(#torch)"/><path class="rope" stroke="#f0cf86" stroke-width="3" stroke-dasharray="5 3" fill="none"/><g class="ace"><g transform="translate(0 -62) scale(.8)">${document.getElementById('acefig').innerHTML}</g></g><rect width="${W}" height="24" fill="#12070c"/><g class="tags" font-size="15">${letters(17)}</g></svg>` });
    const [world, ace, rope, torch] = ['.world', '.ace', '.rope', '.torch'].map((q) => view.querySelector(q));
    let x = W / 2, vx = 0, depth = 0, safe = 0, dir = 0, low = false, level = null, lean = 0, frame = 0, last = 0, pause = 0, peek = 0;
    const flash = {};
    const hold = (text, on, off, cls = '') => { const b = btn(text, null, `btn hold ${cls}`); b.onpointerdown = (e) => { e.preventDefault(); on(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = (e) => e.preventDefault(); return b; };
    const onTilt = (e) => { if (e.gamma === null) return; level ??= Math.max(-20, Math.min(20, e.gamma)); lean = push(e.gamma - level); };
    if (usingTilt) addEventListener('deviceorientation', onTilt);
    const hint = hinter(lights ? [() => 'Small tilts. Let him settle over the gap before you lower him.'] : [() => 'Line up before you drop. For a blinking laser, stop above it and go the moment your partner says it’s off.', () => { peek = performance.now() + 8000; return 'Lights on for eight seconds. Look fast.'; }], st.say, 45);
    stop = () => { cancelAnimationFrame(frame); removeEventListener('deviceorientation', onTilt); stop = () => {}; };
    const loop = (t) => {
      if (!el.isConnected || !view.isConnected) return stop();
      const dt = Math.min((t - last) / 1000 || 0, 0.04), now = Date.now(); last = t;
      if (t > pause) {
        vx += ((dir || lean) * 200 - vx) * Math.min(1, dt * 6); x = Math.max(16, Math.min(W - 16, x + vx * dt));
        const before = depth; if (low) depth += 95 * dt;
        bars.forEach((b, i) => {
          const y = yOf(i);
          if (t > pause && depth + 28 > y && depth - 18 < y && blocked(b, x, now)) { sfx.zap(); navigator.vibrate?.(80); hint.miss(); flash[i] = t + 1500; depth = safe; x = W / 2; vx = 0; low = false; pause = t + 700; st.say(`Laser ${i + 1}. Ace: “I meant to do that.” Back up you go.`); }
          else if (before - 18 <= y && depth - 18 > y) { if (i % 2) { safe = depth + 2; st.say(`Past laser ${i + 1}. If he’s zapped now, he restarts here.`); } else st.say(`Past laser ${i + 1}.`); sfx.good(); }
        });
        if (depth >= end - 50) { stop(); s.down = true; save(); sfx.win(); render(); return el.scrollIntoView(); }
      }
      const top = depth - 130, grid = lights ? '#54303c' : '#2b141d';
      world.innerHTML = `<path d="${Array.from({ length: 12 }, (_, i) => `M0 ${i * 40 - ((top % 40) + 40) % 40}H300`).join('')}M${[1, 2, 3, 4, 5].map((i) => `${i * COL} 0V380`).join('M')}" stroke="${grid}" stroke-width="2"/>` + bars.map((b, i) => {
        const y = yOf(i) - top; if (y < -12 || y > H + 12) return '';
        const on = b.blink === undefined || blocked(b, x, now), d = lane(b, y);
        return (lights || flash[i] > t || peek > t ? `<path d="${d}" stroke="#ff4766" stroke-width="14" opacity="${on ? 0.25 : 0}"/><path d="${d}" stroke="#ff4766" stroke-width="5" opacity="${on ? 1 : 0.18}"/>` : '') + `<g class="tags">${tag(14, y, 12, i + 1)}${tag(286, y, 12, i + 1)}</g>`;
      }).join('') + `<path d="M20 ${end - top}h260v80H20z" fill="#ffd76a"/><path d="M20 ${end - top}h260v9H20z" fill="#d9a441"/>`;
      ace.setAttribute('transform', `translate(${x} 130) rotate(${-vx / 12})`); torch.setAttribute('cx', x); rope.setAttribute('d', `M${W / 2} 0Q${(W / 2 + x) / 2 - vx / 14} 40 ${x} 70`);
      frame = requestAnimationFrame(loop);
    };
    const winch = hold('Hold to lower', () => { low = true; }, () => { low = false; }, 'winch');
    const other = usingTilt ? btn('Reset “straight” to how I’m holding it', () => { level = null; }, 'btn plain') : btn('Steer by tilting instead', async () => { if (await askTilt()) { tilting = true; lower(bars, lights); } else st.say('No tilt here. Use the arrow buttons.'); }, 'btn plain');
    el.replaceChildren(view, usingTilt ? winch : h('div', { className: 'pad' }, hold('◀', () => { dir = -1; }, () => { dir = 0; }), hold('Lower', () => { low = true; }, () => { low = false; }), hold('▶', () => { dir = 1; }, () => { dir = 0; })), st.el, other, ...(usingTilt ? [btn('Use buttons instead', () => { tilting = false; lower(bars, lights); }, 'btn plain')] : []), hint.button);
    ctx.skip(el, () => { s.down = true; save(); render(); });
    frame = requestAnimationFrame(loop);
  }

  function guide(bars) {
    const box = h('div'), H = bars.length * 60 + 60, y = (i) => 62 + i * 60;
    const view = h('div', { className: 'shaft', innerHTML: `<svg viewBox="0 0 300 ${H}"><rect width="300" height="${H}" fill="#1d0a10"/><path d="M${[1, 2, 3, 4, 5].map((i) => `${i * COL} 28V${H}`).join('M')}" stroke="#3a1a25" stroke-width="2"/><g class="tags" font-size="17">${letters(19)}</g>${bars.map((b, i) => `<path class="bar" d="${lane(b, y(i))}" stroke="#ff4766" stroke-width="6"/><g class="tags">${tag(14, y(i), 13, i + 1)}</g>${b.blink === undefined ? '' : `<text class="now" x="150" y="${y(i) - 10}" text-anchor="middle" font-size="15" font-weight="700" font-family="Familjen" fill="#ffd76a"></text>`}`).join('')}</svg>` });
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
    ctx.skip(el, next);
    requestAnimationFrame(loop);
  }

  function render() {
    stop();
    if (s.role === null) return roles(el, 'Last way in', 'Ace has to go in through the ceiling, on a piece of tinsel. You’ll both practice first. Then the lights go out, and one of you guides while the other lowers him. Then you trade.', ['I’ll lower him first', 'I’ll guide first'], ['lowering first', 'guiding first'], (r) => { s.role = r; save(); render(); });
    if (s.step === 0) return s.down ? swap(el, { mine: 4 + s.role, theirs: 5 - s.role, intro: 'He’s down. When your partner’s Ace is down too, trade code phrases. Then the lights go out.', done: next }) : ready(warmup, true);
    const bars = dark[s.step - 1];
    if (!bars) return (async () => { el.replaceChildren(p('Opening the vault…')); if (await ctx.check(finish)) { sfx.win(); ctx.reveal(); } })();
    if ((s.step - 1) !== s.role) return guide(bars);
    if (s.down) return swap(el, { mine: s.step, intro: s.step === dark.length ? 'He’s in! Make sure your partner taps the phrase, then tap below.' : 'He’s through. Now you trade: your partner takes the rope.', done: next });
    ready(bars, false);
  }
  render();
}
