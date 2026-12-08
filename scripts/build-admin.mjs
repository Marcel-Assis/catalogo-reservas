import {readFile,writeFile} from 'node:fs/promises';
const html=await readFile('dist/index.html','utf8');
if(!html.includes('href="/manifest.webmanifest"')||!html.includes('<div id="root"></div>'))throw Error('HTML de entrada inválido');
const admin=html.replace('href="/manifest.webmanifest"','href="/manifest.webmanifest?modo=admin"').replace(/<title>[^<]*<\/title>/,'<title>Minha loja — By Cris Roza</title>');
await writeFile('dist/admin.html',admin);
console.log('Entrada administrativa independente gerada.');
