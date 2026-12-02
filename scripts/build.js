import {mkdir,copyFile} from 'node:fs/promises';
const files=['index.html','style.css','main.js','sim.js','network.js','renderer.js','traffic.js','regions.js','rural.js','places.js','interior.js','regional.js','sw.js','manifest.webmanifest','icon.svg'];
await mkdir('dist',{recursive:true});
await Promise.all(files.map(f=>copyFile(f,'dist/'+f)));
console.log('Cliente produzido em dist/ ('+files.length+' arquivos).');






