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

function openSheet(job, agents) {
  $('sheet-title').textContent = job.name;
  $('sheet-agent').textContent = job.agent === 'both' ? 'A job for both agents' : `A job for ${agents[job.agent]}`;
  $('sheet-text').textContent = 'Locked. Its card is hidden somewhere in the house. Find it, then scan it with your camera.';
  $('sheet').showModal();
}

function drawTree({ jobs, agents }) {
  $('lights').innerHTML = jobs.map(() => '<i></i>').join('');
  for (const job of jobs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ornament ${job.agent}`;
    b.style.left = `${job.x}%`;
    b.style.top = `${job.y}%`;
    b.setAttribute('aria-label', `${job.name}, locked`);
    b.innerHTML = LOCK;
    b.addEventListener('click', () => openSheet(job, agents));
    $('ornaments').append(b);
  }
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

$('sheet-close').addEventListener('click', () => $('sheet').close());
drawBolts();
startSnow();
try {
  const res = await fetch(new URL(`../../data/manifest.json${v}`, import.meta.url));
  if (!res.ok) throw new Error(res.status);
  drawTree(await res.json());
} catch {
  $('note').textContent = 'The tree didn’t load. Check your connection, then refresh the page.';
}
