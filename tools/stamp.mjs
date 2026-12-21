// Stamps each page's asset URLs with a hash of the public files, so pushed fixes aren't stuck in caches.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const hash = createHash('sha256');
for (const dir of ['assets/css', 'assets/js', 'data'])
  for (const f of readdirSync(join(root, dir), { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name)).sort())
    hash.update(readFileSync(f));
const v = hash.digest('hex').slice(0, 8);
for (const f of readdirSync(root).filter((n) => n.endsWith('.html'))) {
  const page = join(root, f);
  writeFileSync(page, readFileSync(page, 'utf8').replace(/\?v=\w+/g, `?v=${v}`));
}
console.log(`Stamped v=${v}`);
