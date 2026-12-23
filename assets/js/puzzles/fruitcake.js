// Defuse the Fruitcake: two cakes, so both players defuse and both read. Each cake has its own manual, so the first one won't help with the second.
const COLORS = { red: '#d8405c', green: '#3f9c74', gold: '#e3b45c', white: '#fff6e4' }, NAMES = Object.keys(COLORS);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (t) => t[0].toUpperCase() + t.slice(1);

export const EDITIONS = [
  {
    time: 300, tap: 'Slice', release: { red: 1, gold: 5, green: 3, white: 0 }, beats: 'threes',
    columns: ['✿❀❁✽❃', '✽❋❖✺✦', '❃✺✹✪❆', '❆✿❖✹❉'].map((c) => [...c]),
    candles: [['..-', 4], ['.-.', 7], ['-..', 2], ['--.', 9], ['-.-', 5], ['.--', 1]],
    rules: ['No red wires: cut the second wire.', 'The last wire is white: cut the last wire.', 'More than one green wire: cut the last green one.', 'Anything else: cut the first wire.'],
    wire(w) {
      if (!w.includes('red')) return 1;
      if (w.at(-1) === 'white') return w.length - 1;
      if (w.filter((c) => c === 'green').length > 1) return w.lastIndexOf('green');
      return 0;
    },
  },
  {
    time: 270, tap: 'Regift', release: { red: 2, gold: 0, green: 4, white: 5 }, beats: 'fours', tag: true,
    columns: ['✿❀✽❋❖', '❋✿✹❀✪', '✽✹✿❃❖', '✪✽❋✹❃'].map((c) => [...c]),
    candles: [['.-..', 6], ['-..-', 3], ['..-.', 8], ['--.-', 1], ['.--.', 5], ['-.--', 2]],
    rules: ['The gift tag ends in an even number: cut the second-to-last wire.', 'More than one gold wire: cut the first gold one.', 'The first wire is red: cut the last wire.', 'Anything else: cut the third wire.'],
    wire(w, tag) {
      if (tag % 2 === 0) return w.length - 2;
      if (w.filter((c) => c === 'gold').length > 1) return w.indexOf('gold');
      if (w[0] === 'red') return w.length - 1;
      return 2;
    },
  },
];

const CAKE = `<svg viewBox="0 0 340 128" aria-hidden="true"><ellipse cx="170" cy="118" rx="160" ry="9" fill="#2a1210"/><path d="M34 60Q34 38 170 38T306 60V104Q306 118 170 118T34 104z" fill="#6b3416"/><path d="M34 60Q34 38 170 38T306 60Q306 82 170 82T34 60z" fill="#8a4a22"/><path d="M34 62Q34 40 170 40T306 62Q300 76 286 74 280 98 268 76 250 80 240 79 232 104 222 80 190 82 160 82 150 98 142 81 110 80 98 78 90 92 82 76 56 74 34 62z" fill="#fff6e4"/>
  ${[[70, 98, '#c42a47'], [112, 104, '#d9a441'], [128, 94, '#3f9c74'], [178, 102, '#c42a47'], [205, 96, '#d9a441'], [250, 102, '#c42a47'], [284, 92, '#3f9c74'], [52, 86, '#d9a441']].map(([x, y, c]) => `<rect x="${x - 6}" y="${y - 5}" width="13" height="10" rx="3" fill="${c}"/>`).join('')}
  ${[[92, 57], [130, 64], [212, 64], [250, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#c42a47"/><circle cx="${x - 3}" cy="${y - 3}" r="2.5" fill="#f8b9c4"/>`).join('')}
  <g><rect x="146" y="14" width="14" height="46" rx="3" fill="#b8243f"/><rect x="163" y="10" width="14" height="52" rx="3" fill="#c42a47"/><rect x="180" y="14" width="14" height="46" rx="3" fill="#b8243f"/><path d="M142 32h56v9h-56z" fill="#2a1210"/></g><path d="M170 10Q168-4 190 2T214 6" fill="none" stroke="#f0cf86" stroke-width="3"/><circle class="spark" cx="215" cy="6" r="6" fill="#ffd76a"/></svg>`;

export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, swap, wait, mix } = ctx.kit, { finish } = ctx.data;
  const s = { role: null, step: 0, defused: false, ...ctx.saved };
  const save = () => ctx.save(s);
  let timer = null, run = 0;
  const next = async () => {
    if (s.step < EDITIONS.length - 1) { s.step++; s.defused = false; save(); render(); return el.scrollIntoView(); }
    if (await ctx.check(finish)) { sfx.win(); ctx.reveal(); }
  };

  function manual(ed) {
    const box = h('div'), page = (title, ...kids) => h('section', { className: 'page' }, h('h3', { textContent: title }), ...kids), list = (...t) => h('ol', {}, ...t.map((x) => h('li', { textContent: x })));
    swap(box, { theirs: 6 + s.step, intro: 'Your partner gets a code phrase when the cake is safe.', done: next });
    el.replaceChildren(h('h2', { textContent: `You’ve got the manual for cake ${s.step + 1}` }), p('Ask what your partner sees, then tell them what to do. Mistakes cost 20 seconds.'),
      h('div', { className: 'manual' },
        page('Wires', p('Use the first rule that fits. Count from the top.'), list(...ed.rules)),
        page('Snowflakes', p('Only one column has all four of theirs. Press them in that column’s order, top to bottom.'), h('div', { className: 'columns' }, ...ed.columns.map((c) => h('div', {}, ...c.map((x) => h('span', { textContent: `${x}\uFE0E` })))))),
        page('The big button', p(`Ask what their button says. If it’s “${ed.tap}”, they tap it and let go right away.`), p('If it’s anything else, they hold it down and a light comes on. They let go when their clock shows this number anywhere:'), h('ul', {}, ...Object.entries(ed.release).map(([c, n]) => h('li', { textContent: `${cap(c)} light: ${n}` })))),
        page('The candle', p(`Their candle flickers in ${ed.beats}, short or long, over and over. Find their pattern, then tell them the number to set on the dial.`), h('ul', {}, ...ed.candles.map(([c, n]) => h('li', { textContent: `${[...c].map((x) => (x === '.' ? 'short' : 'long')).join(', ')}: ${n}` }))))),
      box);
    ctx.skip(el, next);
  }

  function ready(ed) {
    el.replaceChildren(h('h2', { textContent: `Cake ${s.step + 1} of ${EDITIONS.length}: you’re defusing` }), h('div', { className: 'cake', innerHTML: CAKE }), p(s.step ? 'New cake, new manual. Nothing you learned from the last one works here.' : 'Your partner has the manual. Tell them what you see before you touch anything.'),
      p(`You get ${Math.floor(ed.time / 60)}:${String(ed.time % 60).padStart(2, '0')}. Make sure they’ve found their page first.`), btn('Start the clock', () => cake(ed)));
    ctx.skip(el, next);
  }

  function cake(ed) {
    const me = ++run, st = status(), done = new Set(); let left = ed.time;
    clearInterval(timer);
    const clock = p('', 'clock'), show = () => { clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; clock.classList.toggle('low', left < 60); };
    const strike = (t) => { left = Math.max(1, left - 20); sfx.bad(); hint.miss(); show(); st.say(`${t} Twenty seconds gone.`); };
    const solve = (name, node) => { if (done.has(name)) return; done.add(name); sfx.good(); node.classList.add('done'); node.querySelectorAll('button').forEach((b) => { b.disabled = true; }); st.say(done.size < 4 ? `${4 - done.size} to go.` : ''); if (done.size === 4) defuse(); };
    const defuse = () => { clearInterval(timer); run++; s.defused = true; save(); render(); el.scrollIntoView(); };
    const panel = (title, ...kids) => h('section', { className: 'page' }, h('h3', { textContent: title }), ...kids);

    const tag = 1000 + Math.floor(Math.random() * 9000), wires = Array.from({ length: 4 + Math.floor(Math.random() * 2) }, () => pick(NAMES)), cut = ed.wire(wires, tag);
    const wBox = panel('Wires', h('div', { className: 'wires' }, ...wires.map((c, i) => { const b = btn('', () => { b.disabled = true; b.classList.add('cut'); sfx.click(); i === cut ? solve('wires', wBox) : strike('Wrong wire.'); }, 'wire'); b.append(h('span', { textContent: `${cap(c)} wire` })); b.style.setProperty('--wire', COLORS[c]); return b; })));

    const col = pick(ed.columns), four = mix(col).slice(0, 4), order = col.filter((x) => four.includes(x)); let n = 0;
    const fBox = panel('Snowflakes', h('div', { className: 'loot' }, ...four.map((x) => { const b = btn(`${x}\uFE0E`, () => { if (x === order[n]) { b.classList.add('on'); b.disabled = true; sfx.click(); if (++n === 4) solve('flakes', fBox); } else { n = 0; fBox.querySelectorAll('button').forEach((k) => { k.disabled = false; k.classList.remove('on'); }); strike('Wrong order.'); } }, 'bauble letter'); return b; })));

    const word = pick([ed.tap, ...['Slice', 'Serve', 'Regift', 'Do not eat'].filter((w) => w !== ed.tap)]), light = pick(NAMES), lamp = h('div', { className: 'lamp' }); let down = 0, lit = false;
    const big = btn(word, null, 'dome');
    big.onpointerdown = (e) => { e.preventDefault(); const at = down = Date.now(); lit = false; try { big.setPointerCapture(e.pointerId); } catch { /* not a real finger */ } setTimeout(() => { if (down === at) { lit = true; lamp.style.background = COLORS[light]; lamp.style.color = light === 'red' || light === 'green' ? '#fff' : ''; lamp.classList.add('on'); lamp.textContent = `${cap(light)} light`; } }, 500); };
    big.onpointerup = big.onpointercancel = () => {
      if (!down || me !== run) return; const held = lit; down = 0; lit = false; lamp.style.background = lamp.style.color = ''; lamp.classList.remove('on'); lamp.textContent = 'Light is off';
      if (word === ed.tap ? !held : held && clock.textContent.includes(ed.release[light])) solve('button', bBox); else strike(held ? 'Wrong moment.' : 'You let go too soon.');
    };
    big.oncontextmenu = (e) => e.preventDefault(); lamp.textContent = 'Light is off';
    const bBox = panel('The big button', lamp, big);

    const [code, digit] = pick(ed.candles), flame = h('div', { className: 'candle', innerHTML: '<svg viewBox="0 0 120 96" width="120"><circle class="flame" cx="60" cy="26" r="26" fill="#ffb52e" opacity=".35"/><path class="flame" d="M60 4Q80 30 60 46 40 30 60 4z" fill="#ffd76a"/><path class="flame" d="M60 20Q69 34 60 43 51 34 60 20z" fill="#fff6e4"/><path d="M59 44h2v8h-2z" fill="#f8e9cb"/><path d="M48 50h24v46H48z" fill="#f8e9cb"/><path d="M48 58l24 10v10L48 68zM48 82l24 10v4H58L48 92z" fill="#c42a47"/></svg>' }); let dial = 0;
    const face = p('0', 'phrase'), turn = (d) => () => { dial = (dial + d + 10) % 10; face.textContent = dial; sfx.click(); }, minus = btn('−', turn(-1)), plus = btn('+', turn(1));
    minus.setAttribute('aria-label', 'Dial down'); plus.setAttribute('aria-label', 'Dial up');
    const cBox = panel('The candle', flame, h('div', { className: 'pad' }, minus, face, plus), btn('Set the dial', () => (dial === digit ? solve('candle', cBox) : strike('Wrong number.'))));
    (async () => { const f = flame.querySelectorAll('.flame'), lit = (on) => f.forEach((x) => { x.style.visibility = on ? '' : 'hidden'; }); while (me === run && el.isConnected && !done.has('candle')) { for (const c of code) { lit(true); await wait(c === '.' ? 250 : 900); lit(false); await wait(350); } await wait(1300); } })();

    const hint = hinter([() => 'Do them in any order. If one’s going badly, move on.', () => { left += 45; show(); return 'I slowed the clock. Forty-five extra seconds. You owe me.'; }], st.say, 90);
    show();
    el.replaceChildren(h('div', { className: 'clockbar' }, clock, st.el), h('div', { className: 'cake', innerHTML: CAKE }), ...(ed.tag ? [h('p', { className: 'gifttag', textContent: `Gift tag: No. ${tag}` })] : []), h('div', { className: 'bomb' }, wBox, fBox, bBox, cBox), hint.button);
    el.scrollIntoView();
    timer = setInterval(() => {
      if (me !== run || !el.isConnected) return clearInterval(timer);
      left--; show(); if (left % 2 === 0 || left < 20) sfx.tick();
      if (left <= 0) { clearInterval(timer); run++; boom(ed); }
    }, 1000);
    ctx.skip(el, defuse);
  }

  function boom(ed) {
    sfx.boom();
    const sky = h('div', { className: 'raisins' }, ...Array.from({ length: 40 }, () => { const i = h('i'); i.style.setProperty('--x', `${Math.random() * 340 - 170}px`); i.style.setProperty('--y', `${Math.random() * 380 - 230}px`); return i; }));
    el.replaceChildren(h('h2', { textContent: 'Raisins. Everywhere.' }), sky, p('The fruitcake went off. Ace has another one, because of course he does. It’s wired differently, but your partner’s manual still works.'), btn('Try the next fruitcake', () => cake(ed)));
    el.scrollIntoView();
  }

  function render() {
    run++; clearInterval(timer);
    if (s.role === null) return roles(el, 'It’s ticking', 'There are two fruitcakes. One of you defuses while the other reads the manual, then you trade. Don’t look at each other’s screens.', ['I’ll defuse first', 'I’ll read the manual first'], ['defusing first', 'reading the manual first'], (r) => { s.role = r; save(); render(); });
    const ed = EDITIONS[s.step];
    if (s.step !== s.role) return manual(ed);
    if (s.defused) return swap(el, { mine: 6 + s.step, intro: s.step ? 'It’s safe. Nobody has to eat it. Make sure your partner taps the phrase, then tap below.' : 'One down. Now you get the manual, and your partner gets the next cake.', done: next });
    ready(ed);
  }
  render();
}
