// node tools/test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { answerKey, normalize, open } from '../assets/js/crypt.js';
import { PARTS } from '../assets/js/puzzles/disguise.js';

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
  const fits = suspects.filter((s) => shared.every((k) => s.face[k] === a[k]));
  assert.deepEqual(fits.map((s) => s.name), answers);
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
  for (const p of Object.values(secret.jobs)) hidden.push(p.testing ? null : p.code, ...p.answers, p.reveal.spot, p.reveal.note, p.cardSpot, ...(p.private ?? []));
  for (const f of files.filter((n) => !/\.woff2$/.test(n))) {
    const text = readFileSync(join(root, f), 'utf8').toLowerCase();
    for (const h of hidden.filter(Boolean)) assert.ok(!text.includes(h.toLowerCase()), `a secret appears in ${f}`);
  }
});
