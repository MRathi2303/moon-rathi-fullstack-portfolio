import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { query, closePool } from './store.js';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');

for (const file of ['schema.sql', 'seed.sql']) {
  const sql = await readFile(join(root, 'db', file), 'utf8');
  await query(sql);
  console.log(`applied ${file}`);
}

await closePool();
