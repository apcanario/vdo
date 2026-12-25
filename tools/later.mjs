// The offline shell takes every file of dist/ at the first visit. A recording is large and wanted only when its sound is on: this takes the
// recordings out of that list. They stay in dist/, and the page asks for one when it needs it. Runs between build.mjs and onefile.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SW = join(fileURLToPath(new URL('..', import.meta.url)), 'dist', 'sw.js'), sw = readFileSync(SW, 'utf8'), line = sw.match(/^const FILES = (\[.*\]);$/m);
if (!line) throw new Error('dist/sw.js has no list of files: tools/sw.js has changed');
const files = JSON.parse(line[1]), later = files.filter(f => f.endsWith('.mp3'));
writeFileSync(SW, sw.replace(line[0], () => `const FILES = ${JSON.stringify(files.filter(f => !later.includes(f)))};`));
console.log(`later: ${later.length} recordings are loaded when they are wanted`);
