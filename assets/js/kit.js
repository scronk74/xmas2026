// Shared parts for every game: elements, sounds, hint dares, roles, and spoken code phrases that keep two phones in step.
export const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const btn = (textContent, onclick, className = 'btn') => h('button', { type: 'button', textContent, onclick, className });
export const p = (textContent, className = '') => h('p', { textContent, className });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

const DARES = [
  'Sing one line of a carol. With feeling.', 'Do your best impression of Dad losing the remote.', 'Both of you: ten seconds of slow-motion running.',
  'Compliment your partner. It has to be sincere.', 'Say “jingle bells” five times fast, facing the camera.', 'Strike a spy pose and hold it for five seconds.',
  'Narrate what you’re doing in a movie-trailer voice.', 'Do a commando roll. A small one. Mind the tree.',
];
const PHRASES = ['The goose wears galoshes', 'Grandma never misses', 'The eggnog is a decoy', 'Nobody suspects the candle', 'The sleigh has no brakes', 'Trust the third snowman', 'My mittens know too much', 'The fudge was a setup'];

export function makeKit(getSound) {
  const tone = (freq, len = 0.18, type = 'sine', vol = 0.3, delay = 0, slide = 0) => {
    try {
      const s = getSound(); if (!s) return;
      const at = s.audio.currentTime + delay, o = s.audio.createOscillator(), g = s.audio.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, at);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len);
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g).connect(s.out); o.start(at); o.stop(at + len);
    } catch { /* silence is fine */ }
  };
  const sfx = {
    tick: () => tone(1100, 0.04, 'square', 0.06), click: () => tone(420, 0.06, 'triangle', 0.3),
    bell: (i) => tone([523, 659, 784, 1047][i], 0.4, 'sine', 0.4),
    good: () => [659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.3, i * 0.09)),
    bad: () => tone(170, 0.35, 'sawtooth', 0.18, 0, 80), zap: () => tone(1600, 0.25, 'sawtooth', 0.12, 0, 120),
    boom: () => { tone(120, 1.2, 'sawtooth', 0.5, 0, 25); tone(70, 1.4, 'square', 0.3, 0, 20); },
    clunk: () => { tone(150, 0.25, 'square', 0.4, 0.25, 45); tone(900, 0.05, 'square', 0.12, 0.25); for (let i = 0; i < 7; i++) tone(1300, 0.03, 'square', 0.08, 0.6 + i * 0.08); },
    door: () => tone(60, 2.4, 'sawtooth', 0.3, 0.9, 36),
    hiss: () => { for (let i = 0; i < 16; i++) tone(2200 + Math.random() * 2500, 0.05, 'sawtooth', 0.03, i * 0.1); },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.9, 'triangle', 0.25, i * 0.13)),
  };

  // hints: functions that act if needed and return Noelle's line. Each one costs a dare.
  function hinter(hints, say, seconds = 60) {
    let misses = 0, since = Date.now(), used = 0;
    const button = btn('Ask Noelle for a hint', () => {
      if (misses < 3 && Date.now() - since < seconds * 1000) return say('Noelle: “Try a little longer first. I believe in you. Mostly.”');
      const box = document.getElementById('dare');
      document.getElementById('dare-text').textContent = DARES[Math.floor(Math.random() * DARES.length)];
      document.getElementById('dare-yes').onclick = () => { box.close(); say(`Noelle: “${hints[Math.min(used++, hints.length - 1)]()}”`); };
      document.getElementById('dare-no').onclick = () => box.close();
      box.showModal();
    }, 'btn plain');
    return { button, miss: () => { misses++; } };
  }

  const status = (text = '') => {
    const e = p(text, 'status'); e.setAttribute('aria-live', 'polite');
    return { el: e, say: (t) => { e.textContent = t; } };
  };

  // names: what each of the two roles is called. Both phones confirm out loud, because they can't check each other.
  function roles(el, title, text, labels, names, pick) {
    const confirm = (i) => {
      el.replaceChildren(h('h2', { textContent: `You’re ${names[i]}` }), p(`Say that out loud. Your partner should be ${names[1 - i]}. If you both picked the same one, one of you has to switch.`),
        btn('We picked different ones. Go', () => { sfx.click(); pick(i); }), btn(`Switch: I’ll be ${names[1 - i]}`, () => confirm(1 - i), 'btn plain'));
    };
    el.replaceChildren(h('h2', { textContent: title }), p(text), ...labels.map((l, i) => btn(l, () => { sfx.click(); if (names[i]) confirm(i); else pick(i); })));
  }

  // "Say mine, tap yours". Pass mine or theirs as null to do only one side.
  function swap(el, { mine = null, theirs = null, intro, done }) {
    const st = status(), kids = [p(intro)];
    if (mine !== null) kids.push(p(theirs === null ? 'Say this out loud:' : 'First, say this out loud and wait until your partner has tapped it:'), p(PHRASES[mine], 'phrase'));
    if (theirs === null) kids.push(btn('They’ve got it', done));
    else {
      const base = theirs - (theirs % 4);
      kids.push(p(mine === null ? 'Tap the code phrase your partner says:' : 'Then tap the code phrase your partner says:'), st.el, ...PHRASES.slice(base, base + 4).map((t, i) => btn(t, () => {
        if (base + i === theirs) { sfx.good(); done(); } else { sfx.bad(); st.say('That’s not it. Ask them to say it again.'); }
      }, 'btn plain')));
    }
    el.replaceChildren(...kids);
  }
  return { h, btn, p, wait, mix, sfx, hinter, status, roles, swap };
}
