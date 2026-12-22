// node tools/test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { answerKey, normalize, open } from '../assets/js/crypt.js';
import { live, pos } from '../assets/js/puzzles/control.js';
import { PARTS } from '../assets/js/puzzles/disguise.js';
import { COLUMNS, wireToCut } from '../assets/js/puzzles/fruitcake.js';
import { solved, trace } from '../assets/js/puzzles/shaft.js';

const root = join(import.meta.dirname, '..');
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const secret = json('secrets/puzzles.local.json'), vault = json('data/puzzles.enc.json');
const master = normalize(secret.master);

test('answers are normalized', () => {
  assert.equal(normalize('  the Dryer! '), 'THEDRYER');
  assert.equal(normalize('Café №9'), 'CAFENO9');
});

for (const [id, p] of Object.entries(secret.jobs)) {
  test(`${id}: every key opens the right box, wrong keys open nothing`, async () => {
    const box = vault[id], puzzle = { ...p.puzzle, code: p.code };
    assert.deepEqual(await open(normalize(p.code.toLowerCase()), box.puzzle), puzzle);
    assert.deepEqual(await open(master, box.puzzleMaster), puzzle);
    assert.deepEqual(await open(master, box.revealMaster), p.reveal);
    for (const [i, a] of p.answers.entries()) {
      assert.deepEqual(await open(answerKey(p.code, `${a.toLowerCase()}!`), box.reveals[i]), p.reveal);
      assert.equal(await open(normalize(a), box.reveals[i]), null, 'the answer alone must not be enough');
    }
    assert.equal(await open('WRONG', box.puzzle), null);
    assert.equal(await open(answerKey(p.code, 'WRONG'), box.reveals[0]), null);
  });
}

if (secret.jobs.disguise) test('disguise: exactly one suspect fits', () => {
  const { answers, puzzle: { rounds, suspects } } = secret.jobs.disguise, keys = Object.keys(PARTS);
  for (const f of [...rounds.flatMap((r) => r.faces ?? [r.face]), ...suspects.map((s) => s.face)])
    for (const k of keys) assert.ok(PARTS[k].v[f[k]], `${k} ${f[k]} exists`);
  const [a, b] = rounds.at(-1).faces, shared = keys.filter((k) => a[k] === b[k]);
  assert.equal(shared.length, 3);
  // Parts that aren't shared mustn't look shared: bent or tall hats, mustaches or full beards, bow ties or scarves.
  const looks = { hat: (i) => i > 2, beard: (i) => i > 3, neck: (i) => i > 1 };
  for (const k in looks) assert.ok(a[k] === b[k] || looks[k](a[k]) !== looks[k](b[k]), `${k} looks alike but isn’t shared`);
  const fits = suspects.filter((s) => shared.every((k) => s.face[k] === a[k]));
  assert.deepEqual(fits.map((s) => s.name), answers);
});

const game = (id, name, fn) => { if (secret.jobs[id]) test(`${id}: ${name}`, () => fn(secret.jobs[id].puzzle, secret.jobs[id])); };
game('camera', 'every question matches the other camera', ({ rounds }) => {
  for (const r of rounds) r.questions.forEach((set, role) => set.forEach((q) => {
    assert.ok(q.options.includes(q.a)); assert.equal(new Set(q.options).size, 4);
    const cam = r.cams[1 - role], n = q.q.match(/^How many (\S+)/);
    assert.ok(q.q.includes(`camera ${2 - role}`), `question names the partner’s camera: ${q.q}`);
    if (n) assert.equal(String(cam.props.filter((o) => o.e === n[1]).length), q.a);
  }));
});
game('loot', 'sixteen different items, four letters', ({ groups, order }, job) => {
  assert.equal(new Set(order).size, 16);
  assert.deepEqual([...order].sort(), groups.flatMap((g) => g.words).sort());
  assert.deepEqual(groups.map((g) => g.letter).sort(), [...job.answers[0]].sort());
});
game('control', 'every room can be reached', ({ rooms, doors, steps }) => {
  assert.equal(new Set(rooms.map((r) => r.symbol)).size, rooms.length);
  for (const st of steps.filter((x) => x.target !== undefined)) {
    const seen = new Set([st.start]), todo = [st.start];
    while (todo.length) { const at = todo.pop(); for (const d of doors) if ((d.a === at || d.b === at) && (!live(d, 0) || !live(d, 1))) { const to = d.a === at ? d.b : d.a; if (!seen.has(to)) { seen.add(to); todo.push(to); } } }
    assert.ok(seen.has(st.target) && st.target !== st.start);
  }
});
game('control', 'no doorway or staircase is hidden behind another room', ({ rooms, doors }) => {
  for (const d of doors) { const a = pos(rooms[d.a]), b = pos(rooms[d.b]);
    for (let i = 0; i <= 40; i++) { const x = a.x + (b.x - a.x) * i / 40, y = a.y + (b.y - a.y) * i / 40;
      rooms.forEach((r, k) => { const c = pos(r); assert.ok(k === d.a || k === d.b || Math.abs(x - c.x) > 46 || Math.abs(y - c.y) > 27, `${rooms[d.a].name} to ${rooms[d.b].name} runs behind ${r.name}`); }); } }
});
game('control', 'freezing always opens a way out of every room', ({ rooms, doors }) => rooms.forEach((r, i) => assert.ok(doors.some((d) => (d.a === i || d.b === i) && d.laser !== 3), r.name)));
game('control', 'counting questions say where to look', ({ steps }) => { for (const st of steps) if (st.count) assert.ok(!/\b(this|that|here|there)\b/i.test(st.count.q), st.count.q); });
game('shaft', 'the first room is a gentle one', ({ rooms: [r] }) => { const path = trace(r.enter, r.solution).cells; assert.ok(Object.keys(r.solution).filter((k) => !path.includes(k)).length <= 1); });
game('shaft', 'rooms solve, and don’t start solved', ({ rooms }) => { for (const r of rooms) { assert.ok(solved(r, r.solution)); assert.ok(!solved(r, r.initial)); } });
test('fruitcake: the manual has one answer for every cake', () => {
  assert.equal(wireToCut(['gold', 'green', 'white', 'gold']), 1); assert.equal(wireToCut(['red', 'green', 'white']), 2);
  assert.equal(wireToCut(['green', 'red', 'green', 'gold']), 2); assert.equal(wireToCut(['green', 'red', 'gold', 'gold']), 0);
  for (const a of COLUMNS) for (const b of COLUMNS) if (a !== b) assert.ok(a.filter((x) => b.includes(x)).length < 4);
});

test('public test codes only ever guard stand-in content', () => {
  const testing = Object.values(secret.jobs).filter((p) => p.testing);
  for (const p of testing) assert.match(p.reveal.spot, /^Stand-in/);
  for (const p of Object.values(secret.jobs)) assert.equal(p.code.startsWith('TEST-'), !!p.testing);
  if (!testing.length) assert.ok(!readFileSync(join(root, 'README.md'), 'utf8').includes('#u='), 'remove the test links from the README');
});

test('no secrets in public files', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
  assert.ok(!files.some((f) => /^(secrets|print)\//.test(f)));
  const hidden = [secret.master];
  for (const p of Object.values(secret.jobs)) hidden.push(p.testing ? null : p.code, ...p.answers, ...p.reveal.spot.split('\n'), p.reveal.note, p.cardSpot, ...(p.private ?? []));
  for (const f of files.filter((n) => !/\.woff2$/.test(n))) {
    const text = readFileSync(join(root, f), 'utf8').toLowerCase();
    for (const h of hidden.filter(Boolean)) assert.ok(!text.includes(h.toLowerCase()), `a secret appears in ${f}`);
  }
});
