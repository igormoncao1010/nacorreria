import {mkdir,copyFile,rm} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const files=['index.html','style.css','main.js','sim.js','network.js','renderer.js','traffic.js','regions.js','rural.js','places.js','interior.js','regional.js','sw.js','manifest.webmanifest','icon.svg'];
const output=resolve('dist'),workspace=resolve('.');
if(output!==workspace+sep+'dist')throw new Error('Diretório dist fora do workspace.');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await Promise.all(files.map(f=>copyFile(f,'dist/'+f)));
await mkdir('dist/assets',{recursive:true});
await Promise.all(['city-models.json','city-models.bin'].map(f=>copyFile('assets/'+f,'dist/assets/'+f)));
console.log('Cliente produzido em dist/ ('+(files.length+2)+' arquivos).');






