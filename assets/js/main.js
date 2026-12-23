// Every data file and module inherits this file's ?v= so one stamp busts all caches.
const v = new URL(import.meta.url).search;
const $ = (id) => document.getElementById(id);

const LOCK = '<svg viewBox="-24 -24 68 68" aria-hidden="true"><path d="M6 9V6.5a4 4 0 0 1 8 0V9" fill="none" stroke="#d9a441" stroke-width="2.2"/><rect x="4" y="9" width="12" height="8.5" rx="1.5" fill="#d9a441"/></svg>';

const ICONS = {
  camera: '<path d="M24 27h17v13H24zM41 31l6-4v13l-6-4zM30 40v5h8" />', shaft: '<path d="M22 24h22L24 44h22"/>',
  disguise: '<path d="M20 30q7-6 14 0 7-6 14 0-1 10-8 9-4-1-6-4-2 3-6 4-7 1-8-9zM27 32h3M38 32h3"/>', fruitcake: '<path d="M22 35h24v11H22zM22 39q4 5 8 0t8 0 8 0M34 35v-7M34 23v-1"/>',
};
const at = (deg, r) => [195 + r * Math.cos(deg * Math.PI / 180), 195 + r * Math.sin(deg * Math.PI / 180)];
// Same leaves every time, so the wreath never reshuffles.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const leaf = (deg, r, turn, size, fill) => { const [x, y] = at(deg, r); return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(deg + 90 + turn).toFixed(1)}) scale(${size.toFixed(2)})" d="M-24 0Q-15-3-14-10-6-6-2-12 4-6 10-9 13-3 25 0 13 3 10 9 4 6-2 12-6 6-14 10-15 3-24 0z" fill="${fill}"/>`; };
let w = '<circle cx="195" cy="195" r="132" fill="none" stroke="#0b2c23" stroke-width="50"/>';
for (const [n, r, spread, fill] of [[38, 153, 34, '#0f3a2e'], [32, 114, -34, '#0f3a2e'], [36, 143, 24, '#17523f'], [32, 123, -24, '#17523f'], [30, 133, 0, '#216a50']])
  for (let i = 0; i < n; i++) w += leaf(i * 360 / n + rnd() * 5, r + rnd() * 5 - 2, spread + rnd() * 26 - 13, 0.85 + rnd() * 0.25, fill);
for (let i = 0; i < 8; i++) for (const [d, r] of [[-3, 128], [3, 131], [0, 139]]) { const [x, y] = at(i * 45 + 22.5 + d, r); w += `<circle cx="${x}" cy="${y}" r="5.5" fill="#c42a47"/><circle cx="${x - 1.7}" cy="${y - 1.8}" r="1.5" fill="#f8b9c4"/>`; }
$('wreath').innerHTML = w;
$('rivets').innerHTML = Array.from({ length: 24 }, (_, i) => { const [x, y] = at(i * 15 + 7.5, 182); return `<circle cx="${x}" cy="${y}" r="3.5"/>`; }).join('');
$('dialmarks').innerHTML = Array.from({ length: 40 }, (_, i) => { const [a, b] = at(i * 9, 90), [c, d] = at(i * 9, i % 5 ? 84 : 78); return `<path d="M${a} ${b}L${c} ${d}"/>`; }).join('');
$('rays').innerHTML = Array.from({ length: 12 }, (_, i) => { const [a, b] = at(i * 30 - 6, 172), [c, d] = at(i * 30 + 6, 172); return `<path d="M195 195L${a} ${b}L${c} ${d}z"/>`; }).join('');

// Loads a module, retrying twice so one dropped request on shaky wifi doesn't kill the game.
async function bring(path) {
  for (let i = 0; ; i++) {
    try { return await import(`./${path}${v}${i ? `${v ? '&' : '?'}retry=${i}` : ''}`); } catch (err) {
      if (i === 2) { $('note').textContent = 'Part of the game didn’t load. Check your connection, then refresh the page.'; throw err; }
      await new Promise((r) => setTimeout(r, 700));
    }
  }
}
const [{ open, normalize, answerKey }, { makeKit }] = await Promise.all([bring('crypt.js'), bring('kit.js')]);
const wait1 = () => new Promise((r) => setTimeout(r, 1000));
const get = async (path) => {
  const url = new URL(`../../data/${path}${v}`, import.meta.url);
  const res = await fetch(url).catch(() => wait1().then(() => fetch(url)));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

// Progress lives only on this phone. If storage fails, the game still runs until the page closes.
const KEY = 'claus-job';
const blank = () => ({ codes: {}, solved: {}, progress: {}, briefed: {}, shown: [], stage: {}, muted: false, master: null, testing: false });
let state = blank();
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep playing */ } };

let jobs = [], vault = {}, sheetJob = null, current = 0;
const opened = {}; // decrypted puzzles, memory only
const isOpen = (id) => !!vault[id] && !!(state.codes[id] || state.master);

async function load(id) {
  const box = vault[id];
  if (!box) return null;
  opened[id] ??= (state.codes[id] && await open(normalize(state.codes[id]), box.puzzle))
    || (state.master && await open(state.master, box.puzzleMaster)) || undefined;
  return opened[id] ?? null;
}

const NOTES = ['Four bolts, one door. Find a card, scan it on both phones, and bring your partner. Ace says he has a way in. He doesn’t.', 'One bolt down. Ace is taking credit.', 'Halfway. I’m a little impressed. Don’t tell Ace.', 'One bolt left. Is something ticking? That’s normal. Probably.', 'It’s open. Go. Before Ace gives a speech.'];
function buildVault() {
  $('rods').innerHTML = jobs.map((j) => `<g transform="rotate(${j.deg} 195 195)"><g class="rod" id="rod-${j.id}"><rect x="335" y="180" width="48" height="30" rx="3" fill="#d9a441"/><rect x="335" y="199" width="48" height="7" fill="#8a5a2b"/></g></g>`).join('');
  $('ornaments').replaceChildren(...jobs.map((job) => {
    const b = el('button', ''), [x, y] = at(job.deg, 134);
    b.type = 'button'; b.id = `ornament-${job.id}`; b.style.left = `${x / 3.9}%`; b.style.top = `${y / 3.9}%`;
    b.onclick = () => (state.solved[job.id] || state.briefed[job.id] ? showJob(job.id) : isOpen(job.id) ? light(job.id) : openSheet(job));
    return b;
  }));
}
// The first time they start a job, a spark runs around the rim.
async function light(id) {
  const turn = ++current;
  $('stage').classList.add('lit'); kit.sfx.hiss();
  await kit.wait(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1650);
  $('stage').classList.remove('lit');
  if (turn === current) showJob(id);
}
// shown: the jobs whose bolts have already slid back, so each new win can play out in front of them.
function drawVault(shown) {
  const n = shown.length, open = n === jobs.length;
  for (const job of jobs) {
    const b = $(`ornament-${job.id}`), done = shown.includes(job.id), status = done ? 'solved' : state.solved[job.id] || isOpen(job.id) ? 'open' : 'locked', [x, y] = at(job.deg, 1).map((v) => v - 195);
    b.className = `ornament ${job.color} ${status}${done ? ' won' : ''}`;
    b.setAttribute('aria-label', `${job.name}, ${{ solved: 'finished', open: 'ready to play', locked: 'locked' }[status]}`);
    b.innerHTML = status === 'locked' ? LOCK : `<svg viewBox="0 0 68 68" aria-hidden="true" fill="none" stroke="#ffd76a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[job.id]}</svg>`;
    b.style.transform = done ? `translate(${-x * 9}px,${-y * 9}px)` : ''; b.tabIndex = open ? -1 : 0;
    $(`rod-${job.id}`).style.transform = done ? 'translateX(-20px)' : '';
  }
  $('ace').style.transform = `translateY(${40 + n * 28}px)`;
  $('wheel').style.transform = `rotate(${open ? 1080 : n * 90}deg)`;
  $('stage').classList.toggle('open', open);
  $('note').textContent = NOTES[Math.round((n * 4) / jobs.length)];
  $('spots').hidden = !open;
  $('spots').replaceChildren(...jobs.map((job) => kit.btn(`Hiding spot: ${job.name}`, () => showJob(job.id), 'btn plain')));
  $('admin').hidden = !state.master && !state.testing;
  if (state.testing) $('admin-text').textContent = 'Testing mode. Every game is unlocked on this phone.';
}
async function drawHub() {
  const turn = current, shown = jobs.map((j) => j.id).filter((id) => state.shown.includes(id) && state.solved[id]);
  const fresh = jobs.map((j) => j.id).filter((id) => state.solved[id] && !shown.includes(id));
  drawVault(shown);
  for (const id of fresh) {
    await kit.wait(700); if (turn !== current) return;
    shown.push(id); state.shown = [...shown]; save();
    kit.sfx.clunk(); drawVault(shown);
    if (shown.length === jobs.length) { kit.sfx.door(); if (!state.muted) playRiff(1.4); }
  }
}

function showHub() {
  current++;
  $('job').hidden = true; $('hub').hidden = false;
  scrollTo(0, 0);
  drawHub();
}

function openSheet(job, rescue = false) {
  sheetJob = job;
  $('sheet-title').textContent = rescue ? 'Dad’s code' : job.name;
  $('sheet-text').textContent = rescue ? 'This opens the answer to this job. Dad has to type it.' : 'Locked. Its card is hidden somewhere in the house. Find it, then scan it with your camera.';
  document.querySelector('[for=sheet-code]').textContent = rescue ? 'Code' : 'Card won’t scan? Type its code.';
  $('sheet-code').value = $('sheet-status').textContent = '';
  $('sheet').showModal();
}

$('sheet-form').onsubmit = async (e) => {
  e.preventDefault();
  const code = normalize($('sheet-code').value), { id } = sheetJob, box = vault[id];
  if (!code) return;
  $('sheet-status').textContent = 'Checking…';
  const puzzle = box && await open(code, box.puzzle);
  if (puzzle) { state.codes[id] = code; opened[id] = puzzle; save(); $('sheet').close(); return showJob(id); }
  const reveal = box && await open(code, box.revealMaster);
  if (reveal) { state.solved[id] = reveal; save(); $('sheet').close(); return showJob(id); }
  $('sheet-status').textContent = 'That code doesn’t open this one. Check the spelling and the numbers.';
};
$('sheet-close').onclick = () => $('sheet').close();

const kit = makeKit(() => {
  if (state.muted) return null;
  const s = sound(); s.out.gain.value = 0.5; return s;
});
const el = (tag, className, textContent = '') => Object.assign(document.createElement(tag), { className, textContent });

async function showJob(id) {
  const turn = ++current, job = jobs.find((j) => j.id === id), body = $('job-body');
  $('hub').hidden = true; $('job').hidden = false;
  $('job-title').textContent = job.name;
  $('rescue').hidden = !!state.solved[id];
  $('rescue').onclick = () => openSheet(job, true);
  body.replaceChildren(el('p', '', 'Opening the file…'));
  scrollTo(0, 0);
  if (state.solved[id]) return showReveal(id);
  const puzzle = await load(id);
  if (turn !== current) return;
  if (!puzzle) {
    delete state.codes[id]; save();
    body.replaceChildren(el('p', '', 'This job wouldn’t open. Go back to the vault and scan its card again.'));
    return;
  }
  if (!state.briefed[id]) { await briefing(id, puzzle, body); if (turn !== current) return; }
  try {
    const mod = await bring(`puzzles/${puzzle.type}.js`);
    if (turn !== current) return;
    const stage = el('div', '');
    body.replaceChildren(stage);
    mod.play(stage, {
      data: puzzle, kit, admin: !!state.master, saved: state.progress[id],
      skip: (box, fn) => { if (state.master || state.testing) box.append(kit.btn('Testing: skip this part', fn, 'btn plain')); },
      save: (p) => { state.progress[id] = p; save(); },
      check: async (answer) => {
        for (const box of vault[id].reveals) {
          const r = await open(answerKey(puzzle.code, answer), box);
          if (r) { state.solved[id] = r; save(); return true; }
        }
        return false;
      },
      reveal: () => { if (turn === current) showReveal(id); },
    });
  } catch (err) {
    console.error(err);
    body.replaceChildren(el('p', '', 'The game didn’t load. Check your connection, then refresh the page.'));
  }
}

function briefing(id, puzzle, body) {
  return new Promise((done) => {
    const box = el('div', ''), fuse = el('div', 'fuse'), card = el('div', 'card');
    fuse.append(document.createElement('i'));
    for (const line of puzzle.briefing) card.append(el('p', '', line));
    const go = el('button', 'btn', 'Accept the job');
    go.type = 'button';
    go.onclick = () => {
      state.briefed[id] = true; save();
      if (!state.muted) playRiff();
      box.classList.add('burn');
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(done, calm ? 100 : 5000);
    };
    box.append(fuse, card, go);
    body.replaceChildren(box);
  });
}

function showReveal(id) {
  const r = state.solved[id], card = el('div', 'card'), back = el('button', 'btn', 'Back to the vault');
  // With a hint, the spot comes in three steps: drawing and riddle, then the hint, then the photo and the exact place.
  const step = r.hint ? state.stage[id] ?? 0 : 2;
  card.append(el('p', '', r.note));
  if (step > 0 && r.hint) card.append(el('p', '', r.hint));
  if (step > 1) card.append(el('p', 'spot', r.spot));
  if (step > 1 && r.photo) card.append(Object.assign(el('img', 'photo'), { src: r.photo, alt: r.spot }));
  else if (r.art) { const art = el('div', 'art'); art.innerHTML = r.art; card.append(art); }
  back.onclick = showHub;
  $('rescue').hidden = true;
  $('job-body').replaceChildren(card, ...(step < 2 ? [kit.btn(step ? 'Still stuck? Show us exactly where' : 'Give us a hint', () => { state.stage[id] = step + 1; save(); showReveal(id); }, 'btn plain')] : []), back);
  scrollTo(0, 0);
  if (id === 'fruitcake') {
    bring('finale.js').then(({ show }) => { show($('job-body'), kit, r, state.progress[id]?.role, showHub); again(); }).catch(() => {});
  } else again();
  function again() {
    if (state.testing || state.master) $('job-body').append(kit.btn('Testing: play this one again', () => { for (const k of ['solved', 'progress', 'briefed', 'stage']) delete state[k][id]; state.shown = state.shown.filter((x) => x !== id); save(); showJob(id); }, 'btn plain'));
  }
}

// The theme: "God Rest Ye Merry, Gentlemen" (traditional) as a spy tune in five-four, with a creeping bass and sleigh bells.
let audio;
function sound() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.riff = audio.createGain(); audio.riff.gain.value = 0.5; audio.riff.connect(audio.destination);
  }
  if (audio.state !== 'running') audio.resume();
  return { audio, out: audio.riff };
}
function playRiff(delay = 0) {
  try {
    const { out } = sound(), step = 0.15, t0 = audio.currentTime + 0.08 + delay;
    const tone = (at, midi, len, type, vol) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g).connect(out); o.start(at); o.stop(at + len);
    };
    const hiss = audio.createBuffer(1, audio.sampleRate * 0.1, audio.sampleRate);
    hiss.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
    const jingle = (at) => {
      const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      n.buffer = hiss; f.type = 'highpass'; f.frequency.value = 7500;
      g.gain.setValueAtTime(0.22, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      n.connect(f).connect(g).connect(out); n.start(at);
    };
    // Three bars of ten eighth notes, grouped two, two, three, three.
    const bass = [[40, 0], [40, 2], [47, 4], [46, 5], [43, 7], [45, 8], [46, 9]], bars = [0, -2, 0];
    bars.forEach((shift, bar) => bass.forEach(([m, i]) => { const w = t0 + (bar * 10 + i) * step; tone(w, m + shift, 0.26, 'triangle', 0.8); tone(w, m + shift, 0.13, 'sawtooth', 0.13); }));
    for (let i = 0; i < 30; i++) if ([0, 2, 4, 7].includes(i % 10)) jingle(t0 + i * step);
    [64, 71, 71, 69, 67, 66, 64, 62, 64, 66, 67, 69].forEach((m, i) => { const w = t0 + i * 2 * step; tone(w, m, 0.34, 'square', 0.075); tone(w, m + 12, 0.2, 'triangle', 0.07); });
    const end = t0 + 24 * step;
    [59, 64, 67, 71, 73].forEach((m) => tone(end, m, 1.4, 'sawtooth', 0.08)); tone(end, 71, 1.2, 'square', 0.08); tone(end, 28, 1.6, 'triangle', 0.9); jingle(end);
  } catch { /* silence is fine */ }
}
const showMute = () => { $('mute').textContent = state.muted ? 'Sound is off' : 'Sound is on'; };
$('mute').onclick = () => { state.muted = !state.muted; if (audio?.riff) audio.riff.gain.value = state.muted ? 0 : 0.5; save(); showMute(); };

$('back').onclick = showHub;
let armed = false;
$('reset').onclick = () => {
  if (!armed) { armed = true; $('reset').textContent = 'Tap again to erase all progress on this phone'; return; }
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  location.replace(location.pathname);
};

// Card links look like #u=<job>.<code>; admin is #admin=<master>.
async function readLink() {
  const hash = decodeURIComponent(location.hash);
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  const card = hash.match(/^#u=([a-z]+)\.(.+)$/), admin = hash.match(/^#admin=(.+)$/);
  if (card && vault[card[1]]) {
    const [, id, text] = card, code = normalize(text), puzzle = await open(code, vault[id].puzzle);
    if (puzzle) { state.codes[id] = code; opened[id] = puzzle; save(); return showJob(id); }
  }
  if (admin) {
    const code = normalize(admin[1]), [first] = Object.values(vault);
    if (first && await open(code, first.puzzleMaster)) { state.master = code; save(); return showHub(); }
  }
  if (hash === '#test') {
    for (const [id, box] of Object.entries(vault)) if (await open(`TEST${id.toUpperCase()}`, box.puzzle)) { state.codes[id] = `TEST${id.toUpperCase()}`; state.testing = true; }
    save();
  }
  showHub();
  if (hash === '#test') $('note').textContent = state.testing ? 'Testing mode. Everything’s unlocked. Tap any ornament, on both phones. Be honest. Ace can take it.' : 'There are no practice games here now. These are the real ones.';
  if (hash === '#reset') { $('admin-text').textContent = 'Start over? This clears every job on this phone.'; $('admin').hidden = false; $('admin').scrollIntoView(); }
  if (card) $('note').textContent = 'That card’s code didn’t work. Scan it again, or tap its ornament and type the code printed on it.';
  if (admin) $('note').textContent = 'That code didn’t open anything.';
}

showMute();
try {
  [{ jobs }, vault] = await Promise.all([get('manifest.json'), get('puzzles.enc.json')]);
  buildVault();
  await readLink();
  addEventListener('hashchange', readLink);
} catch (err) {
  console.error(err);
  $('note').textContent = 'The vault didn’t load. Check your connection, then refresh the page.';
}
