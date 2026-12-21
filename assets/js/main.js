// Every data file and module inherits this file's ?v= so one stamp busts all caches.
const v = new URL(import.meta.url).search;
const $ = (id) => document.getElementById(id);

const LOCK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 9V6.5a4 4 0 0 1 8 0V9" fill="none" stroke="#d9a441" stroke-width="2.2"/><rect x="4" y="9" width="12" height="8.5" rx="1.5" fill="#d9a441"/></svg>';

function drawBolts() {
  $('bolts').innerHTML = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 + Math.PI / 16;
    return `<circle cx="${195 + 175 * Math.cos(a)}" cy="${256 + 175 * Math.sin(a)}" r="5"/>`;
  }).join('');
}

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
const blank = () => ({ codes: {}, solved: {}, progress: {}, briefed: {}, muted: false, master: null, testing: false });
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

function drawTree() {
  $('ornaments').replaceChildren(...jobs.map((job) => {
    const status = state.solved[job.id] ? 'solved' : isOpen(job.id) ? 'open' : 'locked';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ornament ${job.color} ${status}`;
    b.style.left = `${job.x}%`;
    b.style.top = `${job.y}%`;
    b.setAttribute('aria-label', `${job.name}, ${status === 'open' ? 'ready to play' : status}`);
    if (status === 'locked') b.innerHTML = LOCK;
    b.onclick = () => (status === 'locked' ? openSheet(job) : showJob(job.id));
    return b;
  }));
  const n = jobs.filter((j) => state.solved[j.id]).length;
  $('lights').innerHTML = jobs.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  $('lights').setAttribute('aria-label', `${n} of ${jobs.length} jobs finished`);
  $('star').setAttribute('fill', state.solved.fruitcake ? '#ffd76a' : '#6d4320');
  $('admin').hidden = !state.master && !state.testing;
  if (state.testing) $('admin-text').textContent = 'Testing mode. Every game is unlocked on this phone.';
}

function showHub() {
  current++;
  $('job').hidden = true; $('hub').hidden = false; $('snow').hidden = false;
  drawTree();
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
  $('hub').hidden = true; $('snow').hidden = true; $('job').hidden = false;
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
    body.replaceChildren(el('p', '', 'This job wouldn’t open. Go back to the tree and scan its card again.'));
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
  const r = state.solved[id], card = el('div', 'card'), back = el('button', 'btn', 'Back to the tree');
  card.append(el('p', '', r.note), el('p', 'spot', r.spot));
  back.onclick = showHub;
  $('rescue').hidden = true;
  $('job-body').replaceChildren(card, back);
  scrollTo(0, 0);
  if (id === 'fruitcake') {
    bring('finale.js').then(({ show }) => { show($('job-body'), kit, r, state.progress[id]?.role, showHub); again(); }).catch(() => {});
  } else again();
  function again() {
    if (state.testing || state.master) $('job-body').append(kit.btn('Testing: play this one again', () => { for (const k of ['solved', 'progress', 'briefed']) delete state[k][id]; save(); showJob(id); }, 'btn plain'));
  }
}

// An original sneaky bass line with sleigh bells. About five seconds, to fit the fuse.
let audio;
function sound() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.riff = audio.createGain(); audio.riff.gain.value = 0.5; audio.riff.connect(audio.destination);
  }
  if (audio.state !== 'running') audio.resume();
  return { audio, out: audio.riff };
}
function playRiff() {
  try {
    const { out } = sound(), step = 0.2, t0 = audio.currentTime + 0.08;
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
    [45, 0, 0, 52, 0, 51, 0, 48, 45, 0, 0, 53, 0, 52, 0, 44].forEach((m, i) => {
      if (m) { tone(t0 + i * step, m, 0.32, 'triangle', 0.8); tone(t0 + i * step, m, 0.16, 'sawtooth', 0.14); }
      if (i % 2 === 0) jingle(t0 + i * step);
    });
    [[8, 76], [10, 72], [11, 71], [14, 68]].forEach(([i, m]) => tone(t0 + i * step, m, 0.4, 'square', 0.07));
    [57, 60, 64, 68, 71].forEach((m) => tone(t0 + 17 * step, m, 1.5, 'sawtooth', 0.09));
    tone(t0 + 17 * step, 33, 1.6, 'triangle', 0.9); jingle(t0 + 17 * step);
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

function startSnow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('snow'), g = c.getContext('2d');
  let w, h;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  };
  size();
  addEventListener('resize', size);
  const flakes = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.8, p: Math.random() * 6 }));
  let last = 0;
  const frame = (t) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f8e9cb99';
    for (const f of flakes) {
      f.y += (dt * (10 + f.r * 14)) / h;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      g.beginPath();
      g.arc(f.x * w + Math.sin(t / 1600 + f.p) * 9, f.y * h, f.r, 0, 7);
      g.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

drawBolts();
startSnow();
showMute();
try {
  [{ jobs }, vault] = await Promise.all([get('manifest.json'), get('puzzles.enc.json')]);
  await readLink();
  addEventListener('hashchange', readLink);
} catch (err) {
  console.error(err);
  $('note').textContent = 'The tree didn’t load. Check your connection, then refresh the page.';
}
