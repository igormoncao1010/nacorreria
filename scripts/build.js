import {mkdir,copyFile} from 'node:fs/promises';
import {cp} from 'node:fs/promises';
const files=['index.html','style.css','main.js','sim.js','network.js','renderer.js','traffic.js','regions.js','rural.js','places.js','interior.js','regional.js','sw.js','manifest.webmanifest','icon.svg'];
await mkdir('dist',{recursive:true});
await Promise.all(files.map(f=>copyFile(f,'dist/'+f)));
await mkdir('dist/assets',{recursive:true});
await cp('assets/mapa-regional-16x16.png','dist/assets/mapa-regional-16x16.png');
console.log('Cliente produzido em dist/ ('+(files.length+1)+' arquivos).');






