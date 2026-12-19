import {mkdir, copyFile} from 'node:fs/promises';
await mkdir('dist/data', {recursive:true});
for (const file of ['index.html','game.js']) await copyFile(file, `dist/${file}`);
for (const file of ['emulators.js','wdosbox.js','wdosbox.wasm','wlibzip.js','wlibzip.wasm']) {
  await copyFile(`node_modules/emulators/dist/${file}`, `dist/${file}`);
}
await copyFile('node_modules/emulators/LICENSE','dist/LICENSE');
