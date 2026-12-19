import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { join } from './engine.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let files;
if (args.length > 0) {
  files = args.map(f => path.resolve(f));
} else {
  const partsDir = path.join(HERE, 'parts');
  files = (await fs.readdir(partsDir))
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => path.join(partsDir, f));
}

const parts = await Promise.all(files.map(async f => JSON.parse(await fs.readFile(f, 'utf8'))));
const db = join(parts);
process.stdout.write(JSON.stringify(db, null, 2) + '\n');
