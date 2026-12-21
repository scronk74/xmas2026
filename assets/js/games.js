// Dad's review page. Samples only: nothing here is used in the real hunt.
const $ = (id) => document.getElementById(id);
const rand = (n) => Math.floor(Math.random() * n);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const make = (tag, props = {}, parent) => {
  const e = Object.assign(document.createElement(tag), props);
  parent?.append(e);
  return e;
};
const row = (el, cls = 'row') => make('div', { className: cls }, el);
const btn = (parent, text, onclick) => make('button', { type: 'button', textContent: text, onclick }, parent);

const NO = ['ai-no', 'No'], BIT = ['ai-bit', 'A little'], YES = ['ai-yes', 'Yes, from one photo'];

const games = [
  { name: 'Combination Lock', kind: 'Numbers, logic', ai: BIT,
    text: 'Deduce a secret number. After each guess the lock tells you how many digits are right, and how many are right but in the wrong slot.',
    play(el, say) {
      const code = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5).slice(0, 3);
      const guess = [1, 1, 1];
      say('Three different digits, 1 to 6. Tap a dial to turn it.');
      const r = row(el);
      guess.forEach((_, i) => { const b = btn(r, '1', () => { guess[i] = (guess[i] % 6) + 1; b.textContent = guess[i]; }); });
      btn(r, 'Try it', () => {
        const spot = guess.filter((d, i) => d === code[i]).length;
        const near = new Set(guess.filter((d) => code.includes(d))).size - spot;
        say(spot === 3 ? 'Click. It’s open.' : `${guess.join(' ')}: ${spot} in the right slot, ${Math.max(near, 0)} right but misplaced.`);
      });
    } },
  { name: 'Weigh the Loot', kind: 'Logic', ai: YES,
    text: 'One sack of gold is fake and slightly heavier. You only get a few weighings to find it. The real one uses 12 sacks and three weighings.',
    play(el, say) {
      const fake = rand(3), names = ['A', 'B', 'C'];
      let sel = [];
      say('One of three sacks is heavy. Pick two to weigh.');
      const r = row(el);
      const bs = names.map((n, i) => btn(r, `Sack ${n}`, () => {
        if (sel.includes(i)) sel = sel.filter((x) => x !== i); else if (sel.length < 2) sel.push(i);
        bs.forEach((b, j) => b.classList.toggle('sel', sel.includes(j)));
        if (sel.length === 2) say(sel.includes(fake) ? `Sack ${names[fake]} drops. That’s the fake, in one weighing.` : `They balance, so it has to be Sack ${names[fake]}.`);
      }));
    } },
  { name: 'Laser Mirrors', kind: 'Spatial thinking', ai: BIT,
    text: 'Turn mirrors to bounce a laser around the room and into the sensor. Later rooms add more mirrors and a second beam.',
    play(el, say) {
      const m = { '1,2': 1, '1,0': 1, '2,0': 0, '2,1': 0 }; // 0 is /, 1 is \ (right answer is the reverse of this)
      say('Tap mirrors to turn them. Get the beam to the gold sensor.');
      const box = make('div', {}, el);
      const draw = () => {
        let x = -1, y = 2, dx = 1, dy = 0, pts = '6,150', steps = 0;
        do {
          x += dx; y += dy;
          pts += ` ${50 + x * 60},${30 + y * 60}`;
          const k = m[`${x},${y}`];
          if (k !== undefined) [dx, dy] = k ? [dy, dx] : [-dy, -dx];
        } while (x >= 0 && x < 3 && y >= 0 && y < 3 && ++steps < 30);
        const hit = x === 3 && y === 1;
        let s = `<svg viewBox="0 0 240 180" width="280"><rect x="20" width="180" height="180" fill="#2a1210"/>`;
        for (let i = 1; i < 3; i++) s += `<path d="M${20 + i * 60} 0V180M20 ${i * 60}H200" stroke="#5e1226"/>`;
        s += `<circle cx="222" cy="90" r="13" fill="${hit ? '#d9a441' : '#7b4e25'}" stroke="#2a1210" stroke-width="3"/><polyline points="${pts}" fill="none" stroke="#ff4766" stroke-width="4"/>`;
        for (const k in m) {
          const [cx, cy] = k.split(',').map((n, i) => (i ? 30 : 50) + n * 60), d = m[k] ? 1 : -1;
          s += `<g data-k="${k}" style="cursor:pointer"><rect x="${cx - 30}" y="${cy - 30}" width="60" height="60" fill="#0000"/><path d="M${cx - 18} ${cy - 18 * d}L${cx + 18} ${cy + 18 * d}" stroke="#a9d3d6" stroke-width="7" stroke-linecap="round"/></g>`;
        }
        box.innerHTML = s + '</svg>';
        if (hit) say('Sensor lit. You’re through.');
      };
      box.onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { m[k] ^= 1; draw(); } };
      draw();
    } },
  { name: 'House Numbers', kind: 'Math, running around', ai: NO,
    text: 'An equation where every number is something real in your house. They have to go and count. You give me the true numbers.',
    play(el, say) {
      say('For example:');
      make('p', { className: 'big', textContent: '(stairs × clocks) + jersey number − chairs at the table = the code' }, el);
    } },
  { name: 'Security Camera', kind: 'Memory, observation', ai: BIT,
    text: 'Watch a few seconds of vault footage, then answer questions about what you saw. No rewinding.',
    play(el, say) {
      say('You get three seconds.');
      const scene = make('p', { className: 'big', textContent: '📹' }, el), r = row(el);
      const start = btn(r, 'Play the footage', async () => {
        const pool = ['🎁', '🕯️', '🦌', '🔔', '🧦'], items = Array.from({ length: 11 }, () => pool[rand(5)]), q = pool[rand(5)];
        start.disabled = true; say('Watch closely.');
        scene.textContent = items.join(' ');
        await wait(3000);
        scene.textContent = '📹'; say(`How many ${q} did you see?`);
        start.hidden = true;
        const n = items.filter((x) => x === q).length, opts = row(el);
        for (let i = 0; i < 6; i++) btn(opts, i === 5 ? '5+' : String(i), () => {
          say(Math.min(n, 5) === i ? 'Correct. Sharp eyes.' : `It was ${n}. Watch another one.`);
          opts.remove(); start.hidden = start.disabled = false;
        });
      });
    } },
  { name: 'Jingle Code', kind: 'Memory, focus', ai: NO,
    text: 'The alarm rings a pattern on four bells and you play it back. It gets one bell longer every round.',
    play(el, say) {
      const seq = []; let at = 0, busy = true;
      say('Press start, watch, then repeat.');
      const r = row(el, 'row bells');
      const bells = ['🔔', '🎄', '⭐', '❄️'].map((t, i) => btn(r, t, async () => {
        if (busy) return;
        if (i !== seq[at]) { busy = true; seq.length = 0; go.hidden = false; return say('Alarm! Wrong bell. Start again.'); }
        if (++at === seq.length) {
          busy = true;
          if (seq.length === 5) { go.hidden = false; seq.length = 0; return say('Five in a row. Alarm off.'); }
          await wait(500); next();
        }
      }));
      const next = async () => {
        seq.push(rand(4)); say(`Round ${seq.length} of 5`);
        await wait(400);
        for (const i of seq) { bells[i].classList.add('lit'); await wait(380); bells[i].classList.remove('lit'); await wait(160); }
        at = 0; busy = false;
      };
      const go = btn(row(el), 'Start', () => { go.hidden = true; next(); });
    } },
  { name: 'Feel for the Click', kind: 'Touch, patience', ai: NO,
    text: 'Turn a safe dial with your finger and find the exact spots where it catches. The real one needs three numbers in the right directions, with ticking sounds.',
    play(el, say) {
      const target = 6 + rand(29); let a = 0, last = null, open = false;
      say('Drag the dial around slowly.');
      const ticks = Array.from({ length: 40 }, (_, i) => `<path d="M0-80V-${i % 5 ? 72 : 64}" transform="rotate(${i * 9})" stroke="#f8e9cb" stroke-width="2"/>`).join('');
      const box = make('div', {}, el);
      box.innerHTML = `<svg class="dial" viewBox="-95 -100 190 195" width="210"><path d="M-7-100h14L0-86z" fill="#5e1226"/><g><circle r="84" fill="#2a1210"/>${ticks}<circle r="46" fill="#d9a441"/><path d="M0-40V-14" stroke="#2a1210" stroke-width="7" stroke-linecap="round"/></g></svg>`;
      const svg = box.firstChild, g = svg.querySelector('g');
      const ang = (e) => { const b = svg.getBoundingClientRect(); return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI; };
      svg.onpointerdown = (e) => { last = ang(e); svg.setPointerCapture(e.pointerId); };
      svg.onpointerup = svg.onpointercancel = () => { if (last !== null && !open && dist() < 0.8) { open = true; say(`Clunk. It caught on ${target}.`); } last = null; };
      const dist = () => { const n = (((-a / 9) % 40) + 40) % 40, d = Math.abs(n - target); return Math.min(d, 40 - d); };
      svg.onpointermove = (e) => {
        if (last === null || open) return;
        const now = ang(e); a += ((now - last + 540) % 360) - 180; last = now;
        g.setAttribute('transform', `rotate(${a})`);
        const d = dist();
        say(d < 0.8 ? 'There! Let go.' : d < 3 ? 'Something’s catching…' : d < 8 ? 'A faint tick.' : 'Nothing.');
      };
    } },
  { name: 'Sneak Past the Guard', kind: 'Reflexes, nerve', ai: NO,
    text: 'Hold to creep across the room. Let go the instant the guard reindeer looks up. Get caught and you’re back at the door.',
    play(el, say) {
      let pos = 0, hold = false, look = false, timer = null, turn = 0;
      say('Hold the button to move. Freeze when it looks.');
      const deer = make('p', { className: 'big', textContent: '🦌💤' }, el);
      const bar = make('i', {}, make('div', { className: 'track' }, el));
      const stop = () => { clearInterval(timer); timer = null; };
      const tick = () => {
        const now = performance.now();
        if (now > turn) { look = !look; turn = now + (look ? 1100 : 900 + rand(1500)); deer.textContent = look ? '🦌👀' : '🦌💤'; if (look) grace = now + 380; }
        if (hold && look && now > grace) { pos = 0; hold = false; say('Spotted! Back to the door.'); }
        else if (hold && !look) pos += 1.3;
        bar.style.width = `${Math.min(pos, 100)}%`;
        if (pos >= 100) { stop(); pos = 0; hold = false; say('You’re across. Not a sound.'); deer.textContent = '🦌💤'; look = false; }
      };
      let grace = 0;
      const b = btn(row(el), 'Hold to sneak');
      b.onpointerdown = () => { hold = true; if (!timer) { say('Quietly…'); look = false; turn = performance.now() + 1200; timer = setInterval(tick, 50); } };
      b.onpointerup = b.onpointercancel = b.onpointerleave = () => { hold = false; };
      b.oncontextmenu = (e) => e.preventDefault();
    } },
  { name: 'Ceiling Drop', kind: 'Steady hands', ai: NO,
    text: 'Tilt the iPhone to swing Ace down a shaft on his tinsel without touching the lasers. It has on-screen buttons too, in case tilt won’t cooperate.',
    play(el, say) {
      say('No sample for this one. It would look like this:');
      make('div', { innerHTML: '<svg viewBox="0 0 240 170" width="260"><path fill="#2a1210" d="M0 0h240v170H0z"/><path d="M0 50H92M150 50H240M0 98H140M196 98H240M0 144H60M118 144H240" stroke="#ff4766" stroke-width="4"/><path d="M120 0L124 58" stroke="#f0cf86" stroke-width="2" stroke-dasharray="4 2"/><circle cx="125" cy="70" r="9" fill="#eebd94"/><path d="M115 68h20v5h-20z" fill="#0b0709"/><path d="M118 58h13l3 6h-19z" fill="#3b2016"/><path d="M70 160h38" stroke="#d9a441" stroke-width="8"/></svg>' }, el);
    } },
  { name: 'Extreme Close-Up', kind: 'Observation, running around', ai: NO,
    text: 'You photograph things around the house from an inch away. They work out what each one is, go to it, and read the number you taped underneath.',
    play(el, say) {
      say('What is this?');
      const c = make('div', { className: 'crop' }, el);
      make('span', { textContent: '🧦' }, c);
      const b = btn(row(el), 'Zoom out', () => { const out = c.classList.toggle('out'); b.textContent = out ? 'Zoom in' : 'Zoom out'; say(out ? 'A stocking. Now go and check it.' : 'What is this?'); });
    } },
  { name: 'The Interrogation', kind: 'Family trivia', ai: NO,
    text: 'Noelle asks questions only your family could answer: old trips, pets, disasters, things Dad always says. No search engine has ever met you.',
    play(el, say) {
      say('Who says “we’re leaving in five minutes” and means forty?');
      const r = row(el);
      for (const n of ['Dad', 'Elf 1', 'Elf 2', 'The dog']) btn(r, n, () => say('Interesting. The real questions come from your stories.'));
    } },
  { name: 'Sort the Loot', kind: 'Lateral thinking, in-jokes', ai: NO, planned: true,
    text: 'Sixteen ornaments, four secret groups of four, built from family in-jokes, with plenty of red herrings.',
    play(el, say) {
      const want = ['Remote', 'Loose change', 'Popcorn']; let sel = [];
      say('Three of these belong together. Which?');
      const r = row(el);
      for (const t of ['Remote', 'Reindeer', 'Loose change', 'Snowman', 'Popcorn', 'Candle']) {
        const b = btn(r, t, () => {
          sel = sel.includes(t) ? sel.filter((x) => x !== t) : [...sel, t];
          b.classList.toggle('sel');
          if (sel.length === 3) say(sel.every((x) => want.includes(x)) ? 'Things found in the couch. Correct.' : 'Not a set. Tap to unpick one.');
        });
      }
    } },
  { name: 'Laser Grid', kind: 'Words', ai: BIT, planned: true,
    text: 'Drag a laser through touching letters to find hidden words. The leftover letters spell the answer.',
    play(el, say) {
      let path = [];
      say('Tap touching letters in order. Find SNOW.');
      const g = make('div', { className: 'letters' }, el);
      const bs = ['S', 'N', 'A', 'W', 'O', 'E', 'F', 'L', 'K'].map((t, i) => btn(g, t, () => {
        const p = path.at(-1), near = p === undefined || (Math.abs((p % 3) - (i % 3)) < 2 && Math.abs(Math.floor(p / 3) - Math.floor(i / 3)) < 2);
        if (path.includes(i) || !near) path = []; else path.push(i);
        bs.forEach((b, j) => b.classList.toggle('sel', path.includes(j)));
        const w = path.map((j) => bs[j].textContent).join('');
        say(w === 'SNOW' ? 'SNOW. Beam locked.' : w || 'Those don’t touch. Start again.');
      }));
    } },
  { name: 'Intercepted Carol', kind: 'Code breaking', ai: YES, planned: true,
    text: 'A scrambled carol, rewritten about your family. Work out which letter stands for which. AI can crack the code, but it won’t get the joke.',
    play(el, say) {
      const plain = 'DECK THE HALLS', key = 5 + rand(16);
      say('Slide until it makes sense.');
      const out = make('p', { className: 'big' }, el);
      const i = make('input', { type: 'range', min: 0, max: 25, value: 0, ariaLabel: 'Shift the letters' }, el);
      const show = () => {
        const s = (key + +i.value) % 26;
        out.textContent = plain.replace(/[A-Z]/g, (c) => String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + s) % 26)));
        if (!s) say('Decoded.');
      };
      i.oninput = show; show();
    } },
  { name: 'Defuse the Fruitcake', kind: 'Two phones, teamwork', ai: NO, 
    text: 'One phone shows a ticking fruitcake. The other has the manual. They can’t look at each other’s screens, so they have to talk, fast. This could be the finale.',
    play(el, say) {
      say('Phone one sees the wires. Phone two sees the rules.');
      const m = make('div', { className: 'manual' }, el);
      make('p', { textContent: 'If there’s more than one red wire, cut the last red one.' }, m);
      make('p', { textContent: 'Otherwise, cut the green one.' }, m);
      const w = row(el, 'wires');
      [['Red', '#f07d8c'], ['Gold', '#e3b45c'], ['Red', '#f07d8c'], ['Green', '#7cc79f']].forEach(([n, c], i) => {
        btn(w, `✂︎ ${n} wire`, () => say(i === 2 ? 'Safe. Nobody has to eat it.' : 'Boom. Raisins everywhere.')).style.background = c;
      });
    } },
];

let votes = {};
try { votes = JSON.parse(localStorage.getItem('claus-review')) || {}; } catch { /* picks just won't persist */ }
const list = (v) => games.map((g, i) => ({ ...g, n: i + 1 })).filter((g) => votes[g.name] === v);
const count = () => { $('count').textContent = `${list('Want').length} wanted, ${list('Maybe').length} maybe`; };

games.forEach((g, i) => {
  const s = make('section', { className: 'job' }, $('games'));
  make('h2', { textContent: `${i + 1}. ${g.name}` }, s);
  make('p', { textContent: g.text }, s);
  const d = make('dl', { className: 'facts' }, s);
  make('dt', { textContent: 'Tests' }, d); make('dd', { textContent: g.kind }, d);
  make('dt', { textContent: 'Can AI solve it?' }, d); make('dd', { textContent: g.ai[1], className: g.ai[0] }, d);
  if (g.planned) { make('dt', { textContent: 'Status' }, d); make('dd', { textContent: 'In our current plan' }, d); }
  const p = make('div', { className: 'play' }, s);
  const line = make('p', { className: 'say' }, p);
  g.play(p, (t) => { line.textContent = t; });
  const v = make('div', { className: 'vote' }, s);
  const bs = ['Want', 'Maybe', 'No'].map((t) => {
    const b = btn(v, t, () => {
      votes[g.name] = votes[g.name] === t ? undefined : t;
      bs.forEach((x) => x.setAttribute('aria-pressed', votes[g.name] === x.textContent));
      try { localStorage.setItem('claus-review', JSON.stringify(votes)); } catch { /* fine */ }
      count();
    });
    b.setAttribute('aria-pressed', votes[g.name] === t);
    b.setAttribute('aria-label', `${t}: ${g.name}`);
    return b;
  });
});
count();

$('copy').onclick = async () => {
  const text = ['Want', 'Maybe', 'No'].map((v) => `${v}: ${list(v).map((g) => `${g.n} ${g.name}`).join(', ') || 'none'}`).join('\n');
  $('picks-text').value = text;
  $('picks').showModal();
  try { await navigator.clipboard.writeText(text); $('picks-status').textContent = 'Copied. Paste it to Claude.'; }
  catch { $('picks-status').textContent = 'Press and hold the text to copy it.'; $('picks-text').select(); }
};
$('picks-close').onclick = () => $('picks').close();
