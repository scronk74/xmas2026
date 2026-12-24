// node tools/test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { answerKey, normalize, open } from '../assets/js/crypt.js';
import { PARTS } from '../assets/js/puzzles/disguise.js';
import { COL, blocked, push } from '../assets/js/puzzles/drop.js';
import { solved, trace } from '../assets/js/puzzles/shaft.js';

const root = join(import.meta.dirname, '..');
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const everything = json('secrets/puzzles.local.json'), vault = json('data/puzzles.enc.json'), { jobs } = json('data/manifest.json');
// Only the jobs on the vault are published. The rest stay in secrets/ and must not leak either.
const secret = { ...everything, jobs: Object.fromEntries(jobs.map(({ id }) => [id, everything.jobs[id]])) };
test('the vault holds exactly the jobs in the manifest', () => assert.deepEqual(Object.keys(vault).sort(), jobs.map((j) => j.id).sort()));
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
  assert.deepEqual(fits.map((s) => s.key ?? s.name), answers);
});

const game = (id, name, fn) => { if (secret.jobs[id]) test(`${id}: ${name}`, () => fn(secret.jobs[id].puzzle, secret.jobs[id])); };
game('camera', 'every question matches the other camera', ({ rounds }) => {
  for (const r of rounds) {
    const kinds = r.cams.map((c) => new Set(c.props.map((o) => o.e)));
    r.questions.forEach((set, role) => set.forEach((q) => {
      const cam = r.cams[1 - role], n = q.q.match(/^How many (\S+)/);
      assert.ok(q.options.includes(q.a)); assert.equal(new Set(q.options).size, 4);
      assert.ok(q.q.includes(`camera ${2 - role}`), `question names the partner’s camera: ${q.q}`);
      if (n) { assert.equal(String(cam.props.filter((o) => o.e === n[1]).length), q.a); assert.notEqual(n[1], cam.props[cam.gone].e, 'never count the thing that vanished'); }
      if (q.q.includes('disappeared')) assert.equal(q.a, cam.props[cam.gone].e);
    }));
    assert.deepEqual([...kinds[0]].filter((e) => kinds[1].has(e)), [r.both.a], 'exactly one thing is on both cameras');
    assert.ok(r.both.options.includes(r.both.a)); assert.ok(r.cams.every((c) => c.props[c.gone].e !== r.both.a));
  }
});
game('shaft', 'the first room is a gentle one', ({ rooms: [r] }) => { const path = trace(r.enter, r.solution).cells; assert.ok(Object.keys(r.solution).filter((k) => !path.includes(k)).length <= 1); });
game('shaft', 'rooms solve, and don’t start solved', ({ rooms }) => { for (const r of rooms) { assert.ok(solved(r, r.solution)); assert.ok(!solved(r, r.initial)); } });
game('shaft', 'both players get the same number of turns', ({ rooms }) => assert.equal(rooms.length % 2, 0));
game('drop', 'every laser has a way past it', ({ warmup, dark }) => { assert.equal(dark.length, 2); for (const b of [warmup, ...dark].flat()) {
  if (b.blink === undefined) { assert.ok(!blocked(b, (b.col + 0.5) * COL, 0)); for (const c of [0, 1, 2, 3, 4, 5]) if (c !== b.col) assert.ok(blocked(b, (c + 0.5) * COL, 0)); }
  else assert.ok(blocked(b, 0, -b.blink * 1000 + 8500) && !blocked(b, 0, -b.blink * 1000 + 10500));
} });
test('drop: tilt pushes the right way and ignores wobbles', () => { assert.equal(push(1.5), 0); assert.ok(push(10) > 0 && push(-10) < 0); assert.equal(push(60), 1); assert.equal(push(-60), -1); });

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
  for (const p of Object.values(everything.jobs)) hidden.push(p.testing ? null : p.code, ...p.answers, ...p.reveal.spot.split('\n'), p.reveal.note, p.cardSpot, ...(p.private ?? []));
  for (const f of files.filter((n) => !/\.woff2$/.test(n) && n !== 'data/puzzles.enc.json')) {
    let text = readFileSync(join(root, f), 'utf8').toLowerCase();
    // The admin link is public on purpose, in the README only.
    if (f === 'README.md') text = text.replace(`#admin=${secret.master}`.toLowerCase(), '');
    for (const h of hidden.filter(Boolean)) assert.ok(!text.includes(h.toLowerCase()), `a secret appears in ${f}`);
  }
});

// Random text this long contains short words by chance, so look inside it instead: every part must be base64 that unpacks to noise.
test('the encrypted file holds only noise', () => {
  const hidden = [secret.master];
  for (const p of Object.values(everything.jobs)) hidden.push(p.testing ? null : p.code, ...p.answers, ...p.reveal.spot.split('\n'), p.reveal.note, p.cardSpot, ...(p.private ?? []));
  const raw = readFileSync(join(root, 'data/puzzles.enc.json'), 'utf8');
  for (const h of hidden.filter((x) => x && x.length > 7)) assert.ok(!raw.toLowerCase().includes(h.toLowerCase()), 'a secret appears in the encrypted file');
  for (const job of Object.values(JSON.parse(raw))) {
    assert.deepEqual(Object.keys(job).sort(), ['puzzle', 'puzzleMaster', 'revealMaster', 'reveals']);
    for (const box of [job.puzzle, job.puzzleMaster, job.revealMaster, ...job.reveals]) {
      assert.deepEqual(Object.keys(box).sort(), ['d', 'iv', 's']);
      for (const part of Object.values(box)) assert.match(part, /^[A-Za-z0-9+/]+=*$/);
      const bytes = Buffer.from(box.d, 'base64'), plain = bytes.filter((c) => c > 31 && c < 127).length / bytes.length;
      assert.ok(plain < 0.5, 'part of the encrypted file looks like readable text');
    }
  }
});
