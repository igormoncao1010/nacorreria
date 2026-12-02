import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {makeServer} from '../server.js';
import {fresh} from '../sim.js';

const executable=process.env.CHROME_PATH||[
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
if(!executable)throw Error('Chrome indisponível.');
const profile=await mkdtemp(join(tmpdir(),'correria-visual-'));
const server=makeServer(':memory:');
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const chrome=spawn(executable,['--headless=new','--disable-extensions','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--window-size=1280,720','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let socket,seq=0;const pending=new Map();
try{
  let port;
  for(let i=0;i<100;i++){
    const file=await readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>null);
    if(file){port=file.split(/\r?\n/)[0];break}await delay(100);
  }
  if(!port)throw Error('Chrome não iniciou.');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await once(socket,'open');
  socket.onmessage=event=>{const response=JSON.parse(event.data);if(response.method==='Runtime.exceptionThrown')console.error('browser',response.params.exceptionDetails.exception?.description||response.params.exceptionDetails.text);pending.get(response.id)?.(response);pending.delete(response.id)};
  const call=(method,params={})=>new Promise(resolve=>{const id=++seq;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}))});
  await call('Runtime.enable');
  const evalJs=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.result.value;
  const load=async state=>{
    await call('Page.navigate',{url});
    for(let i=0;i<100;i++){if(await evalJs("document.readyState==='complete'"))break;await delay(100)}
    const encoded=JSON.stringify({visual:state});
    await evalJs('localStorage.setItem("nc.worlds",'+JSON.stringify(encoded)+');localStorage.setItem("nc.slot","visual");');
    await call('Page.reload');
    for(let i=0;i<100;i++){if(await evalJs("document.querySelector('[data-do=play]') && document.readyState==='complete'"))break;await delay(100)}
    await evalJs("document.querySelector('[data-do=play]').click()");await delay(500);
  };
  await mkdir('artifacts',{recursive:true});
  await call('Page.navigate',{url});
  for(let i=0;i<100;i++){if(await evalJs("document.readyState==='complete'"))break;await delay(100)}
  const moduleError=await evalJs("import('./main.js').then(()=>null).catch(error=>String(error.stack||error))");
  if(moduleError)throw Error('Módulo principal falhou: '+moduleError);
  const menuBounds=await evalJs("(()=>{const menu=document.querySelector('#menu').getBoundingClientRect(),last=document.querySelector('#menu nav').getBoundingClientRect();return {viewport:innerHeight,menuBottom:menu.bottom,buttonsBottom:last.bottom,allVisible:last.bottom<=menu.bottom}})()");
  if(!menuBounds.allVisible)throw Error('Botões do menu cortados: '+JSON.stringify(menuBounds));
  const menuPicture=(await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).result.data;
  await writeFile('artifacts/menu.png',Buffer.from(menuPicture,'base64'));
  console.log('menu',menuBounds);
  for(const [name,x,z,angle] of [['phone-home',0,0,0],['regional-map',0,0,0],['bridge',-1776,-1639,Math.PI/2],['mountain',-2400,-2400,0]]){
    const state=fresh('serra','Visual');Object.assign(state,{x,z,angle,riding:true,vehicle:'bicycle'});
    await load(state);
    if(name==='regional-map'){await evalJs("document.querySelector('[data-phone-destination=route]').click()");await delay(250)}
    const picture=(await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).result.data;
    await writeFile('artifacts/'+name+'.png',Buffer.from(picture,'base64'));
    console.log(name,await evalJs("document.querySelector('#detail')?.textContent"));
  }
}finally{
  socket?.close();chrome.kill();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
