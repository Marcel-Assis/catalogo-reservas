import {readFile,writeFile} from 'node:fs/promises';
const html=await readFile('dist/index.html','utf8');
if(!html.includes('href="/manifest.webmanifest"')||!html.includes('<div id="root"></div>'))throw Error('HTML de entrada inválido');
// Compatibility only: old /admin shortcuts load the same app and normalize to /#/admin.
await writeFile('dist/admin.html',html);
console.log('Compatibilidade de atalhos antigos gerada.');
