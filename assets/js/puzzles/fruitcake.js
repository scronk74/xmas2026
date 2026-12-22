// Defuse the Fruitcake: one phone has the cake, the other has the manual. The manual never changes; the cake always does.
const TIME = 300, COLORS = { red: '#f07d8c', green: '#7cc79f', gold: '#e3b45c', white: '#fff6e4' }, NAMES = Object.keys(COLORS);
export const COLUMNS = ['✿❀❁✽❃', '✽❋✻✺❊', '❃✺✹❅❆', '❆✿✻✹❉'].map((c) => [...c]);
const CANDLES = [['..-', 4], ['.-.', 7], ['-..', 2], ['--.', 9], ['-.-', 5], ['.--', 1]], RELEASE = { red: 1, gold: 5, green: 3, white: 0 };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export function wireToCut(w) {
  if (!w.includes('red')) return 1;
  if (w.at(-1) === 'white') return w.length - 1;
  if (w.filter((c) => c === 'green').length > 1) return w.lastIndexOf('green');
  return 0;
}

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait, mix } = ctx.kit, { finish } = ctx.data;
  const s = { role: null, defused: false, ...ctx.saved };
  const save = () => ctx.save(s);
  let timer = null, run = 0;
  const win = async () => { if (await ctx.check(finish)) { sfx.win(); ctx.reveal(); } };

  function manual() {
    const box = h('div'), page = (title, ...kids) => h('section', { className: 'page' }, h('h3', { textContent: title }), ...kids), list = (...t) => h('ol', {}, ...t.map((x) => h('li', { textContent: x })));
    swap(box, { theirs: 6, intro: 'Your partner gets a code phrase when the cake is safe.', done: win });
    el.replaceChildren(h('h2', { textContent: 'Fruitcake disposal manual' }), p('Ask what your partner sees, then tell them what to do. Mistakes cost 20 seconds.'),
      page('Wires', p('Use the first rule that fits. Count from the top.'), list('No red wires: cut the second wire.', 'The last wire is white: cut the last wire.', 'More than one green wire: cut the last green one.', 'Anything else: cut the first wire.')),
      page('Snowflakes', p('Only one column has all four of theirs. Press them in that column’s order, top to bottom.'), h('div', { className: 'columns' }, ...COLUMNS.map((c) => h('div', {}, ...c.map((x) => h('span', { textContent: `${x}\uFE0E` })))))),
      page('The big button', p('Ask what their button says. If it’s “Slice”, they tap it and let go right away.'), p('If it’s anything else, they hold it down and a light comes on. They let go when their clock shows this number anywhere:'), h('ul', {}, ...Object.entries(RELEASE).map(([c, n]) => h('li', { textContent: `${cap(c)} light: ${n}` })))),
      page('The candle', p('Their candle flickers in threes, short or long, over and over. Find their pattern, then tell them the number to set on the dial.'), h('ul', {}, ...CANDLES.map(([c, n]) => h('li', { textContent: `${[...c].map((x) => (x === '.' ? 'short' : 'long')).join(', ')}: ${n}` })))),
      box);
  }

  function cake() {
    const me = ++run, st = status(), done = new Set(); let left = TIME;
    clearInterval(timer);
    const clock = p('', 'clock'), show = () => { clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; clock.classList.toggle('low', left < 60); };
    const strike = (t) => { left = Math.max(1, left - 20); sfx.bad(); hint.miss(); show(); st.say(`${t} Twenty seconds gone.`); };
    const solve = (name, node) => { if (done.has(name)) return; done.add(name); sfx.good(); node.classList.add('done'); node.querySelectorAll('button').forEach((b) => { b.disabled = true; }); st.say(done.size < 4 ? `${4 - done.size} to go.` : ''); if (done.size === 4) defuse(); };
    const defuse = () => { clearInterval(timer); run++; s.defused = true; save(); render(); };
    const panel = (title, ...kids) => h('section', { className: 'page' }, h('h3', { textContent: title }), ...kids);

    const wires = Array.from({ length: 4 + Math.floor(Math.random() * 2) }, () => pick(NAMES)), cut = wireToCut(wires);
    const wBox = panel('Wires', h('div', { className: 'wires' }, ...wires.map((c, i) => { const b = btn(`${cap(c)} wire`, () => { b.disabled = true; b.classList.add('cut'); i === cut ? solve('wires', wBox) : strike('Wrong wire.'); }, 'wire'); b.style.background = COLORS[c]; return b; })));

    const col = pick(COLUMNS), four = mix(col).slice(0, 4), order = col.filter((x) => four.includes(x)); let n = 0;
    const fBox = panel('Snowflakes', h('div', { className: 'loot' }, ...four.map((x) => { const b = btn(`${x}\uFE0E`, () => { if (x === order[n]) { b.classList.add('on'); b.disabled = true; sfx.click(); if (++n === 4) solve('flakes', fBox); } else { n = 0; fBox.querySelectorAll('button').forEach((k) => { k.disabled = false; k.classList.remove('on'); }); strike('Wrong order.'); } }, 'bauble letter'); return b; })));

    const word = pick(['Slice', 'Serve', 'Regift', 'Do not eat']), light = pick(NAMES), lamp = h('div', { className: 'lamp' }); let down = 0, lit = false;
    const big = btn(word, null, 'btn hold');
    big.onpointerdown = (e) => { e.preventDefault(); down = Date.now(); lit = false; try { big.setPointerCapture(e.pointerId); } catch { /* not a real finger */ } setTimeout(() => { if (down) { lit = true; lamp.style.background = COLORS[light]; lamp.textContent = `${cap(light)} light`; } }, 500); };
    big.onpointerup = big.onpointercancel = () => {
      if (!down) return; const held = lit; down = 0; lit = false; lamp.style.background = ''; lamp.textContent = 'Light is off';
      if (word === 'Slice' ? !held : held && clock.textContent.includes(RELEASE[light])) solve('button', bBox); else strike(held ? 'Wrong moment.' : 'You let go too soon.');
    };
    big.oncontextmenu = (e) => e.preventDefault(); lamp.textContent = 'Light is off';
    const bBox = panel('The big button', lamp, big);

    const [code, digit] = pick(CANDLES), flame = h('div', { className: 'candle', innerHTML: '<svg viewBox="0 0 60 90" width="60"><path class="flame" d="M30 4Q48 28 30 42 12 28 30 4z" fill="#ffd76a"/><rect x="20" y="44" width="20" height="44" fill="#f8e9cb"/></svg>' }); let dial = 0;
    const face = p('0', 'phrase'), turn = (d) => () => { dial = (dial + d + 10) % 10; face.textContent = dial; sfx.click(); };
    const cBox = panel('The candle', flame, h('div', { className: 'pad' }, btn('−', turn(-1)), face, btn('+', turn(1))), btn('Set the dial', () => (dial === digit ? solve('candle', cBox) : strike('Wrong number.'))));
    (async () => { const f = flame.querySelector('.flame'); while (me === run && el.isConnected && !done.has('candle')) { for (const c of code) { f.style.opacity = 1; await wait(c === '.' ? 250 : 900); f.style.opacity = 0.08; await wait(350); } await wait(1300); } })();

    const hint = hinter([() => 'Do them in any order. If one’s going badly, move on.', () => { left += 45; show(); return 'I slowed the clock. Forty-five extra seconds. You owe me.'; }], st.say, 90);
    show();
    el.replaceChildren(h('div', { className: 'clockbar' }, clock, st.el), p('Only your partner knows the rules. Tell them what you see before you touch anything.'), wBox, fBox, bBox, cBox, hint.button);
    timer = setInterval(() => {
      if (me !== run || !el.isConnected) return clearInterval(timer);
      left--; show(); if (left % 2 === 0 || left < 20) sfx.tick();
      if (left <= 0) { clearInterval(timer); run++; boom(); }
    }, 1000);
    ctx.skip(el, defuse);
  }

  function boom() {
    sfx.boom();
    const sky = h('div', { className: 'raisins' }, ...Array.from({ length: 40 }, () => { const i = h('i'); i.style.setProperty('--x', `${Math.random() * 340 - 170}px`); i.style.setProperty('--y', `${Math.random() * 380 - 230}px`); return i; }));
    el.replaceChildren(h('h2', { textContent: 'Raisins. Everywhere.' }), sky, p('The fruitcake went off. Ace has another one, because of course he does. This one’s wired differently.'), btn('Try the next fruitcake', cake));
    el.scrollIntoView();
  }

  function render() {
    if (s.role === null) return roles(el, 'It’s ticking', 'One phone has the fruitcake. The other has the manual. Don’t look at each other’s screens. The clock starts when the cake phone taps “Go”.', ['I’ll defuse the fruitcake', 'I’ll read the manual'], ['defusing the fruitcake', 'reading the manual'], (r) => { s.role = r; save(); render(); });
    if (s.role === 1) return manual();
    if (s.defused) return swap(el, { mine: 6, intro: 'It’s safe. Nobody has to eat it. Make sure your partner taps the phrase, then tap below.', done: win });
    cake();
  }
  render();
}
