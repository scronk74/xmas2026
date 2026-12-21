// node tools/build.mjs [--rotate]
// Reads secrets/puzzles.local.json; writes data/puzzles.enc.json and print/*, then stamps cache versions.
import { randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import QRCode from 'qrcode';
import { answerKey, normalize, seal } from '../assets/js/crypt.js';
import words from './words.mjs';

const root = join(import.meta.dirname, '..'), at = (p) => join(root, p);
const SITE = 'https://scronk74.github.io/xmas2026/';
const file = at('secrets/puzzles.local.json');
const secret = JSON.parse(readFileSync(file, 'utf8'));
const manifest = JSON.parse(readFileSync(at('data/manifest.json'), 'utf8')).jobs;
const rotate = process.argv.includes('--rotate');
const newCode = () => [...Array.from({ length: 4 }, () => words[randomInt(words.length)]), randomInt(10, 100)].join('-').toUpperCase();

if (!secret.master || rotate) secret.master = newCode();
// Jobs marked "testing" hold stand-in content behind a public TEST- code. Unmarking one gives it a real code.
for (const p of Object.values(secret.jobs)) if (!p.testing && (!p.code || rotate || p.code.startsWith('TEST-'))) p.code = newCode();
writeFileSync(file, JSON.stringify(secret, null, 2) + '\n');

const master = normalize(secret.master), out = {};
for (const [id, p] of Object.entries(secret.jobs)) {
  const puzzle = { ...p.puzzle, code: p.code };
  out[id] = {
    puzzle: await seal(normalize(p.code), puzzle),
    puzzleMaster: await seal(master, puzzle),
    reveals: await Promise.all(p.answers.map((a) => seal(answerKey(p.code, a), p.reveal))),
    revealMaster: await seal(master, p.reveal),
  };
}
writeFileSync(at('data/puzzles.enc.json'), JSON.stringify(out) + '\n');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (title, css, body) => `<!DOCTYPE html><meta charset="utf-8"><title>${title}</title><style>@page{size:letter;margin:.5in}*{box-sizing:border-box}body{font:16px/1.4 Georgia,serif;color:#2a1210;margin:0}${css}</style>${body}`;
const inOrder = manifest.filter((m) => secret.jobs[m.id]).map((m) => ({ ...m, ...secret.jobs[m.id] }));
mkdirSync(at('print'), { recursive: true });

const cards = await Promise.all(inOrder.map(async (j) => `<section><h2>${esc(j.name)}</h2>${await QRCode.toString(`${SITE}#u=${j.id}.${j.code}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' })}<p>${esc(j.teaser)}</p><p>Scan this on both phones. If it won’t scan, tap this job’s ornament and type:</p><code>${esc(j.code)}</code></section>`));
writeFileSync(at('print/qr-sheet.html'), page('QR cards', 'main{display:grid;grid-template-columns:1fr 1fr}section{border:1px dashed #888;padding:.25in;text-align:center;break-inside:avoid}h2{margin:0;color:#8f1d35}svg{width:2.1in;height:2.1in}p{margin:.05in 0}code{font:bold 15px monospace}', `<main>${cards.join('')}</main>`));

const rooms = secret.jobs.control?.puzzle.rooms ?? [];
writeFileSync(at('print/room-cards.html'), page('Room cards for Mission Control', 'main{display:grid;grid-template-columns:1fr 1fr}section{border:1px dashed #888;height:3.2in;text-align:center;break-inside:avoid;padding:.2in}div{font-size:1.7in;line-height:1.2}', `<main>${rooms.map((r) => `<section><div>${esc(r.symbol)}</div><p>Tape this up in: ${esc(r.name)}</p></section>`).join('')}</main>`));

const total = inOrder.reduce((n, j) => n + (j.cash ?? 0), 0);
const rows = inOrder.map((j, i) => `<tr><td>${i + 1}. ${esc(j.name)}<td>${esc(j.cardSpot)}<td>${esc(j.code)}<td>${esc(j.answers.join(' / '))}<td>${esc(j.reveal.spot)}<td>$${j.cash ?? 0}`).join('');
writeFileSync(at('print/cheat-sheet.html'), page('Dad’s cheat sheet', 'table{border-collapse:collapse;font-size:13px}td,th{border:1px solid #888;padding:6px;text-align:left}', `<h1>Dad’s cheat sheet</h1><p>Master code: <b>${esc(secret.master)}</b><br>Admin link: ${SITE}#admin=${esc(secret.master)}</p><table><tr><th>Job<th>Card is hidden at<th>Card code<th>Answer<th>Reveal says<th>Cash there${rows}</table><p><b>Total cash hidden: $${total}</b></p>`));

await import('./stamp.mjs');
console.log(`Built ${inOrder.length} of ${manifest.length} jobs.`);
