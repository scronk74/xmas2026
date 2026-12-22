// Sort the Loot: sixteen ornaments, four groups. Each phone can only read half the labels.
export function play(el, ctx) {
  const { h, btn, p, sfx, hinter, status, roles, mix } = ctx.kit, { groups, order, clue } = ctx.data;
  const s = { role: null, found: [], typed: '', ...ctx.saved };
  const save = () => ctx.save(s), groupOf = (w) => groups.findIndex((g) => g.words.includes(w));
  let sel = [];
  const readable = (w) => s.role === 2 || order.indexOf(w) % 2 === (s.role + Math.floor(order.indexOf(w) / 4)) % 2;
  const foundRows = () => s.found.map((i) => h('div', { className: 'found' }, h('b', { textContent: groups[i].name }), h('span', { textContent: groups[i].words.join(', ') })));

  function board() {
    const st = status(), left = order.filter((w) => !s.found.includes(groupOf(w)));
    const next = () => groups.findIndex((_, i) => !s.found.includes(i));
    const hint = hinter([() => `One group is “${groups[next()].name}”.`, () => `${groups[next()].words.slice(0, 2).join(' and ')} go together.`, () => `${groups[next()].words.slice(0, 3).join(', ')}. You can find the fourth.`], st.say);
    const grid = h('div', { className: 'loot' }, ...left.map((w) => {
      const n = order.indexOf(w) + 1, b = btn('', () => {
        sfx.click(); st.say('');
        sel = sel.includes(w) ? sel.filter((x) => x !== w) : sel.length < 4 ? [...sel, w] : sel;
        b.setAttribute('aria-pressed', sel.includes(w)); go.disabled = sel.length !== 4;
      }, 'bauble');
      b.append(h('small', { textContent: n }), readable(w) ? w : 'smudged');
      if (!readable(w)) b.classList.add('smudge');
      b.setAttribute('aria-pressed', false);
      return b;
    }));
    const go = btn('These four belong together', () => {
      const count = groups.map((g) => sel.filter((w) => g.words.includes(w)).length), best = Math.max(...count);
      if (best === 4) { sfx.good(); s.found.push(count.indexOf(4)); sel = []; save(); return render(); }
      sfx.bad(); hint.miss();
      st.say(best === 3 ? 'So close. Three of those belong together.' : 'Ace: “Bold. Wrong, but bold.” Try another four.');
    });
    go.disabled = true;
    el.replaceChildren(h('h2', { textContent: 'Make four groups of four' }),
      p(s.role === 2 ? 'Some of these are trying to fool you.' : 'You can only read half the labels. Your partner has the other half, so read yours out by number. Pick the same four on both phones.'),
      ...foundRows(), grid, st.el, go, hint.button);
  }

  function word() {
    const st = status(), letters = mix(groups.map((g, i) => ({ l: g.letter, i })));
    const hint = hinter([() => clue, () => `It starts with ${ctx.data.starts}.`], st.say, 30);
    const out = p('', 'phrase'), show = () => { out.textContent = s.typed.padEnd(4, '·'); };
    s.typed = ''; show();
    const keys = h('div', { className: 'loot' }, ...letters.map(({ l }) => { const b = btn(l, async () => {
      b.disabled = true; sfx.click(); s.typed += l; show();
      if (s.typed.length < 4) return;
      if (await ctx.check(s.typed)) { sfx.win(); return ctx.reveal(); }
      sfx.bad(); hint.miss(); st.say('Not a word this vault knows.'); s.typed = ''; show();
      [...keys.children].forEach((k) => { k.disabled = false; });
    }, 'bauble letter'); return b; }));
    el.replaceChildren(h('h2', { textContent: 'Each group left a letter behind' }), ...foundRows(), p('Rearrange them into something you’d find in a house.'), out, keys, st.el, hint.button);
  }

  function render() {
    if (s.role === null) return roles(el, 'The labels got wet', 'Sixteen ornaments, all mixed up. Each phone can read only half of them.', ['I’m agent one', 'I’m agent two', 'We only have one phone'], ['agent one', 'agent two'], (r) => { s.role = r; save(); render(); });
    if (s.found.length === 4) return word();
    board();
    ctx.skip(el, () => { s.found.push(groups.findIndex((_, i) => !s.found.includes(i))); sel = []; save(); render(); });
  }
  render();
}
