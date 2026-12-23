// The Disguise: one phone describes an elf, the other builds it. No network, so spoken code phrases keep the phones in step.
const INK = '#2a1210', RED = '#b8243f', GREEN = '#1f6b50', CREAM = '#f8e9cb', BRASS = '#d9a441', SKIN = '#eebd94', HAIR = '#8a4a22';
const flip = (s) => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
const line = (d, w = 5, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, c) => `<path d="${d}" fill="${c}"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const both = (s) => s + flip(s);

const trim = `<rect x="40" y="76" width="120" height="17" rx="8" fill="${CREAM}"/>`;
const bent = (c) => shape('M48 84Q58 26 146 22 168 24 172 54 146 42 140 50L152 84z', c) + trim;
const tall = (c, deco = '') => shape('M48 84L100 6 152 84z', c) + deco + trim;
const bell = (x, y) => dot(x, y, 9, BRASS) + line(`M${x - 5} ${y + 2}h10`, 2);
const stripes = `<path d="M85 28L115 28 121 38 79 38zM69 52L131 52 138 63 62 63z" fill="${CREAM}"/>`;
const ear = shape('M52 112L10 84 26 128 54 140z', SKIN) + shape('M46 116L22 98 32 124 47 131z', '#d99a72');
const droop = shape('M52 114L8 138 28 146 54 142z', SKIN) + shape('M46 121L22 137 32 140 47 136z', '#d99a72');
const stub = dot(48, 126, 15, SKIN) + dot(47, 126, 8, '#d99a72');
const ring = `<circle cx="25" cy="140" r="10" fill="none" stroke="${BRASS}" stroke-width="5"/>`;
const eye = dot(78, 122, 8, INK);
const lens = `<circle cx="78" cy="122" r="17" fill="#fff8" stroke="${INK}" stroke-width="4"/>`;
const square = `<rect x="60" y="108" width="35" height="28" rx="3" fill="#fff8" stroke="${INK}" stroke-width="4"/>`;
const NOSE = '#d07a50', pointy = shape('M96 120L108 120 106 153 62 146z', NOSE);
const smile = line('M84 165Q100 176 116 165', 4);
const curlUp = shape('M100 152Q80 146 66 158 52 164 52 150 40 160 50 170 72 178 100 162z', HAIR);
const curlDown = shape('M100 150Q78 148 66 160 60 172 52 170 56 182 70 176 82 166 100 163z', HAIR);
const goatee = shape('M82 173Q100 182 118 173L100 208z', HAIR);
const bow = (c) => shape('M100 206L64 190 64 226zM100 206L136 190 136 226z', c) + dot(100, 207, 9, c);
const scarf = (c) => `<rect x="58" y="192" width="84" height="21" rx="10" fill="${c}"/>`;
const tail = (c) => shape('M66 204L90 206 84 240 60 238z', c) + line('M62 230L86 232', 3, CREAM);

export const PARTS = {
  hat:   { name: 'Hat', box: '10 0 180 98', v: [bent(RED) + dot(172, 56, 10, CREAM), flip(bent(RED) + dot(172, 56, 10, CREAM)), bent(RED) + bell(172, 58), tall(GREEN, dot(100, 9, 10, CREAM)), tall(GREEN, stripes + dot(100, 9, 10, CREAM)), tall(GREEN, bell(100, 10))] },
  ears:  { name: 'Ears', box: '4 76 192 76', v: [both(ear), both(droop), both(stub), both(ear) + ring, both(ear) + flip(ring), both(droop) + both(`<g transform="translate(-10 12)">${ring}</g>`)] },
  brows: { name: 'Eyebrows', box: '54 88 92 28', v: [both(line('M66 103H91', 7, HAIR)), both(line('M64 97L91 106', 7, HAIR)), both(line('M64 106L91 97', 7, HAIR)), both(line('M64 106Q78 92 92 104', 5, HAIR)), line('M64 106Q78 90 92 100', 5, HAIR) + flip(line('M66 107H91', 6, HAIR)), line('M66 107H91', 6, HAIR) + flip(line('M64 106Q78 90 92 100', 5, HAIR))] },
  eyes:  { name: 'Eyes', box: '54 100 92 44', v: [both(eye), line('M67 125Q78 113 89 125', 5) + flip(eye), eye + flip(line('M67 125Q78 113 89 125', 5)), both(eye + lens) + line('M95 120h10', 4), both(eye + square) + line('M95 120h10', 4), both(shape('M67 121h22a11 11 0 0 1-22 0z', '#fff') + dot(78, 125, 4, INK) + line('M66 120h24', 4))] },
  nose:  { name: 'Nose', box: '58 112 84 54', v: [dot(100, 144, 7, NOSE), `<ellipse cx="100" cy="137" rx="10" ry="23" fill="${NOSE}"/>`, dot(100, 143, 14, '#cf3a45') + dot(95, 138, 4, '#fff9'), pointy, flip(pointy), `<ellipse cx="100" cy="144" rx="21" ry="13" fill="${NOSE}"/>` + both(dot(92, 145, 4, INK))] },
  beard: { name: 'Mustache and beard', box: '36 140 128 70', v: [smile + both(curlUp), smile + both(curlDown), smile + both(curlUp) + goatee, smile + both(curlDown) + goatee, shape('M50 140Q54 160 72 158 100 148 128 158 146 160 150 140 150 180 100 218 50 180 50 140z', HAIR) + smile, shape('M50 140Q54 160 72 158 100 148 128 158 146 160 150 140 152 172 138 194L124 186 112 206 100 190 88 206 76 186 62 194Q48 172 50 140z', HAIR) + smile] },
  neck:  { name: 'Neckwear', box: '40 184 120 56', v: [bow(RED), bow(RED) + dot(78, 201, 4, CREAM) + dot(76, 214, 4, CREAM) + dot(122, 201, 4, CREAM) + dot(124, 214, 4, CREAM), scarf(RED) + tail(RED), scarf(RED) + flip(tail(RED)), scarf(GREEN) + tail(GREEN), scarf(GREEN) + flip(tail(GREEN))] },
};
const ORDER = Object.keys(PARTS);

// A face can carry a "look": its own hair, head or body, drawn from the encrypted puzzle. The disguise parts go on top.
export const drawFace = (f, label = 'An elf') => {
  const p = (k) => PARTS[k].v[f[k] ?? 0], look = f.look ?? {};
  const body = look.body ?? shape('M30 240Q36 206 76 202H124Q164 206 170 240z', '#3c5f86') + shape('M30 240Q36 206 76 202L92 240zM170 240Q164 206 124 202L108 240z', '#34557a') + dot(100, 226, 4, BRASS) + shape('M84 180h32v28H84z', '#d99a72');
  const head = look.head ?? `<ellipse cx="100" cy="130" rx="52" ry="58" fill="${SKIN}"/>` + both(dot(66, 149, 11, '#e2785c55')) + shape('M50 112Q56 76 100 74 144 76 150 112 142 90 100 90 58 90 50 112z', '#c98f6a66');
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${label}">${look.back ?? ''}${body}${p('ears')}${head}${f.look ? look.front ?? '' : p('beard')}${p('nose')}${p('eyes')}${p('brows')}${p('neck')}${p('hat')}</svg>`;
};
const chip = (k, i) => `<svg viewBox="${PARTS[k].box}" aria-hidden="true">${k === 'hat' || k === 'neck' ? '' : `<ellipse cx="100" cy="130" rx="52" ry="58" fill="${SKIN}"/>`}${PARTS[k].v[i]}</svg>`;

const PHRASES = ['The goose wears galoshes', 'Grandma never misses', 'The eggnog is a decoy', 'Nobody suspects the candle'];
const h = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export function play(el, ctx) {
  const { rounds, suspects } = ctx.data;
  const s = { role: null, round: 0, face: null, built: false, heard: false, tab: 'describe', picked: null, ...ctx.saved };
  let part = 'hat', hints = 0, message = '';
  const save = () => ctx.save(s);

  // What this phone does in the current round.
  const task = () => {
    const r = rounds[s.round];
    if (r.faces) return { parts: ORDER, describe: r.faces[s.role], build: r.faces[1 - s.role], out: 2 + (1 - s.role), in: 2 + s.role };
    const mine = s.round % 2 === s.role;
    return { parts: r.parts, banned: r.banned, describe: mine ? r.face : null, build: mine ? null : r.face, out: s.round, in: s.round };
  };
  const startRound = () => {
    const t = task();
    s.built = !t.build; s.heard = !t.describe; s.tab = t.describe ? 'describe' : 'build';
    s.face = t.build && Object.fromEntries(ORDER.map((k) => {
      const n = PARTS[k].v.length;
      return [k, t.parts.includes(k) ? (t.build[k] + 1 + Math.floor(Math.random() * (n - 1))) % n : t.build[k]];
    }));
    part = t.parts[0]; hints = 0; message = '';
    save(); render();
  };
  const next = () => {
    if (!s.built || !s.heard) return render();
    s.round++;
    if (s.round < rounds.length) startRound();
    else { hints = 0; message = ''; save(); render(); }
    el.scrollIntoView();
  };
  const button = (text, onclick, cls = 'btn') => h('button', { type: 'button', textContent: text, className: cls, onclick });
  const say = (t) => { message = t; const m = el.querySelector('.status'); if (m) m.textContent = t; };
  const status = () => { const p = h('p', { className: 'status', textContent: message }); p.setAttribute('aria-live', 'polite'); return p; };
  let miss = () => {};
  const hintButton = (fn) => { const x = ctx.kit.hinter([fn], say, 90); miss = x.miss; return x.button; };

  function chooseRole() {
    ctx.kit.roles(el, 'Who’s doing what?', 'You need both phones. Sit back to back: no peeking. Each of you taps a different button, and you’ll swap after the first face.',
      ['I’ll describe first', 'I’ll build first'], ['describing first', 'building first'], (role) => { s.role = role; startRound(); });
  }

  function describeView(t) {
    const box = h('div', { className: 'pane' });
    box.append(h('div', { className: 'face paper', innerHTML: drawFace(t.describe, 'The elf to describe out loud') }));
    if (t.banned) box.append(h('p', { className: 'banned', textContent: `Banned words: ${t.banned.join(', ')}. Say one and your partner gets to gloat.` }));
    if (s.heard) box.append(h('p', { textContent: 'Your partner matched this one.' }));
    else {
      box.append(h('p', { textContent: 'Describe this elf out loud. Left and right mean as you look at the screen. When your partner matches it, they’ll get a code phrase. Tap the one they say.' }), status());
      PHRASES.forEach((p, i) => box.append(button(p, () => {
        if (i !== t.in) return say('That’s not the phrase. Ask them to say it again.');
        s.heard = true; message = ''; if (!s.built) s.tab = 'build'; save(); next();
      }, 'btn plain')));
    }
    return box;
  }

  function buildView(t) {
    const box = h('div', { className: 'pane' });
    const face = h('div', { className: 'face paper' });
    const redraw = () => { face.innerHTML = drawFace(s.face, 'The elf you’re building'); };
    redraw(); box.append(face);
    if (s.built) {
      box.append(h('p', { textContent: 'Perfect match. Say this out loud:' }), h('p', { className: 'phrase', textContent: PHRASES[t.out] }));
      if (s.heard) box.append(button('They’ve got it', next));
      return box;
    }
    box.prepend(h('p', { textContent: 'This elf is wrong. Ask what your partner’s elf looks like, then change yours to match. Left and right mean as you look at the screen.' }));
    const tabs = h('div', { className: 'chips' }), options = h('div', { className: 'options' });
    const showOptions = () => {
      options.replaceChildren(...PARTS[part].v.map((_, i) => {
        const b = h('button', { type: 'button', innerHTML: chip(part, i), onclick: () => { if (s.face[part] !== i && message) say('Changed. Tap “Check the disguise” to see if it matches.'); s.face[part] = i; save(); redraw(); showOptions(); } });
        b.setAttribute('aria-label', `${PARTS[part].name} ${i + 1}`); b.setAttribute('aria-pressed', s.face[part] === i);
        return b;
      }));
      for (const c of tabs.children) c.setAttribute('aria-pressed', c.dataset.k === part);
    };
    for (const k of t.parts) { const b = button(PARTS[k].name.split(' ')[0], () => { part = k; showOptions(); }, 'chip'); b.dataset.k = k; tabs.append(b); }
    showOptions();
    const wrong = () => t.parts.filter((k) => s.face[k] !== t.build[k]);
    box.append(tabs, options, status(),
      button('Check the disguise', () => {
        const n = wrong().length;
        if (!n) { ctx.kit.sfx.good(); s.built = true; message = ''; save(); return render(); }
        miss(); ctx.kit.sfx.click(); say(`${t.parts.length - n} of ${t.parts.length} parts are right. ${n === 1 ? `Only the ${PARTS[wrong()[0]].name.toLowerCase()} ${/s$/.test(PARTS[wrong()[0]].name) ? 'are' : 'is'} off.` : 'Keep talking.'}`);
      }),
      hintButton(() => {
        const k = wrong()[0];
        if (!k) return 'It looks right to me. Check it.';
        const name = PARTS[k].name.toLowerCase();
        if (++hints < 3) return `Look harder at the ${name}.`;
        s.face[k] = t.build[k]; save(); redraw(); showOptions(); return `Oh, give it here. I fixed the ${name}.`;
      }));
    return box;
  }

  function lineup() {
    const [a, b] = rounds.at(-1).faces, shared = ORDER.filter((k) => a[k] === b[k]);
    const refs = h('div', { className: 'refs paper' });
    refs.innerHTML = drawFace(a, 'First disguise') + drawFace(b, 'Second disguise');
    const grid = h('div', { className: 'suspects' });
    const accuse = button('Tap a suspect', async () => {
      if (s.picked === null) return;
      const who = suspects[s.picked];
      accuse.disabled = true;
      if (await ctx.check(who.key ?? who.name)) return peel(who);
      accuse.disabled = false; miss(); ctx.kit.sfx.bad();
      say(`${who.name}: “${who.alibi ?? 'ME? I have an alibi and a lawyer.'}” Not your impostor.`);
    }, 'btn');
    const mark = () => { [...grid.children].forEach((c, i) => c.setAttribute('aria-pressed', i === s.picked)); if (s.picked !== null) accuse.textContent = `Accuse ${suspects[s.picked].name}`; };
    suspects.forEach((x, i) => grid.append(h('button', { type: 'button', innerHTML: `${drawFace(x.face, '')}<b>${x.name}</b>`, onclick: () => { s.picked = i; say(''); save(); mark(); } })));
    mark();
    el.replaceChildren(h('h2', { textContent: 'One of these is Ace' }),
      h('p', { textContent: 'Your last two disguises match in exactly three places. Check the hat, ears, eyebrows, eyes, nose, beard and neckwear. Only one suspect has all three matching parts. Agree on it, then both accuse.' }),
      refs, grid, h('div', { className: 'accuse' }, status(), accuse),
      hintButton(() => `Both disguises have the same ${PARTS[shared[hints++ % 3]].name.toLowerCase()}.`));
    if (ctx.admin) el.append(h('p', { textContent: `Admin: shared parts are ${shared.join(', ')}.` }));
  }

  function peel(who) {
    setTimeout(ctx.kit.sfx.win, 1600);
    el.replaceChildren(h('h2', { textContent: 'Nobody move' }), h('div', { className: 'peel paper' },
      h('div', { innerHTML: `<svg viewBox="0 0 200 240" role="img" aria-label="Agent Ace, unmasked">${shape('M30 240Q36 206 76 202H124Q164 206 170 240z', '#211b22')}${shape('M80 176h40v34H80z', '#171318')}${both(ear)}<ellipse cx="100" cy="130" rx="52" ry="58" fill="${SKIN}"/>${shape('M44 126Q36 66 84 60 136 40 160 82 166 104 154 126 148 96 118 92 84 104 58 92 50 104 44 126z', '#3b2016')}${shape('M50 112H150L142 136Q120 144 108 122H92Q80 144 58 136z', '#171318')}${shape('M74 156Q100 164 126 156 118 180 100 180 82 180 74 156z', '#fff')}</svg>` }),
      h('div', { className: 'mask', innerHTML: drawFace(who.face, '') })),
      h('p', { className: 'phrase', textContent: '“Okay, how did you know? Was it the jawline?”' }));
    el.scrollIntoView();
    setTimeout(ctx.reveal, 4200);
  }

  function render() {
    if (s.role === null) return chooseRole();
    if (s.round >= rounds.length) return lineup();
    const t = task(), two = t.describe && t.build;
    const head = h('h2', { textContent: ['The warm-up', 'Swap jobs', 'Both at once'][s.round] });
    const kids = [head];
    if (two) {
      const tab = (k, text) => { const b = button(text, () => { s.tab = k; message = ''; save(); render(); }, 'chip'); b.setAttribute('aria-pressed', s.tab === k); return b; };
      kids.push(h('div', { className: 'chips two' }, tab('describe', s.heard ? 'Describe: done' : 'Describe'), tab('build', s.built ? 'Build: done' : 'Build')));
    }
    kids.push(s.tab === 'describe' ? describeView(t) : buildView(t));
    el.replaceChildren(...kids);
    ctx.skip(el, () => { s.built = s.heard = true; next(); });
  }
  render();
}
