import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {makeServer} from '../server.js'

const executable = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(existsSync)
assert.ok(executable,'Defina CHROME_PATH com o caminho do Chrome ou Chromium.')
const profile = await mkdtemp(join(tmpdir(),'na-correria-e2e-'))
const server = makeServer(':memory:')
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url = 'http://127.0.0.1:'+server.address().port
const chrome = spawn(executable,[
  '--headless=new','--disable-extensions','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'})
const closed = once(chrome,'exit').catch(()=>{})
let launchError
chrome.on('error', error=>{launchError=error})
let socket
async function until(work, message) {
  const deadline = Date.now()+15000
  while (Date.now()<deadline) {
    if (launchError) throw launchError
    if (chrome.exitCode !== null) throw new Error('Chrome terminou com código '+chrome.exitCode)
    const value = await work()
    if (value) return value
    await delay(100)
  }
  throw new Error(message)
}
try {
  const port = await until(async()=>{
    const file = await readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>null)
    return file?.split(/\r?\n/)[0]
  },'Chrome não disponibilizou o protocolo de depuração.')
  const pages = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  socket = new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
  await once(socket,'open')
  let seq = 0
  const pending = new Map(), errors = []
  socket.addEventListener('message',({data})=>{
    const msg=JSON.parse(data)
    if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text)
    if(msg.id) pending.get(msg.id)?.(msg)
  })
  function call(method,params={}) {
    const id=++seq
    return new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>{pending.delete(id);reject(new Error('Sem resposta: '+method))},10000)
      pending.set(id,msg=>{
        clearTimeout(timer)
        pending.delete(id)
        if(msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      })
      socket.send(JSON.stringify({id,method,params}))
    })
  }
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(result.exceptionDetails) throw new Error(result.exceptionDetails.text)
    return result.result.value
  }
  const visible = selector => evaluate('!!document.querySelector('+JSON.stringify(selector)+')?.getClientRects().length')
  async function click(selector) {
    await until(()=>visible(selector),'Controle indisponível: '+selector)
    await evaluate('document.querySelector('+JSON.stringify(selector)+').click()')
  }
  const button = name=>'[data-do="'+name+'"]'
  await call('Runtime.enable')
  await call('Page.navigate',{url})
  const ready = ()=>evaluate("document.readyState==='complete' && document.querySelector('#sound')?.textContent.includes('ligado')")
  await until(ready,'Inicialização da aplicação falhou.')
  await click(button('play'))
  await until(()=>visible('#hud'),'HUD não abriu.')
  await click('[data-phone-destination="orders"]')
  await until(()=>visible(button('accept')),'Pedidos não abriu.')
  await click(button('phonehome'))
  await click('[data-app="bank"]')
  assert.equal(await evaluate("document.querySelector('#phone-content')?.textContent.includes('Saldo disponível')"),true)
  await click(button('phonehome'))
  await click('[data-phone-destination="orders"]')
  await click(button('hidephone'))
  assert.equal(await evaluate("document.querySelector('#phone').classList.contains('collapsed')"),true)
  await click(button('phone'))
  await click('[data-phone-destination="orders"]')
  await until(()=>visible(button('accept')),'O celular não reabriu com a oferta.')
  const initial = await evaluate("document.querySelector('#objective').textContent")
  await click(button('accept'))
  const active = await until(async()=>{
    const objective=await evaluate("document.querySelector('#objective').textContent")
    return objective && objective !== initial && objective
  },'Aceitar não alterou o objetivo da entrega.')
  await call('Page.reload')
  await until(ready,'A aplicação não reiniciou.')
  await click(button('play'))
  await until(()=>visible('#hud'),'HUD não reabriu.')
  await until(()=>evaluate("document.querySelector('#objective').textContent === "+JSON.stringify(active)),'O pedido não persistiu após recarregar.')
  await until(()=>evaluate('!!navigator.serviceWorker.controller'),'O cache offline não assumiu o controle da página.')
  await call('Network.enable')
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  const priorNavigation=await evaluate('performance.timeOrigin')
  await call('Page.reload')
  await until(()=>evaluate('performance.timeOrigin !== '+priorNavigation+' && document.readyState === "complete"'),'A navegação offline não terminou.')
  await until(ready,'Aplicação indisponível após recarga offline.')
  await click(button('play'))
  await until(()=>evaluate("document.querySelector('#objective').textContent === "+JSON.stringify(active)),'Pedido não retomado offline.')
  assert.deepEqual(errors,[],'Exceções no navegador')
  console.log('Chrome: menu → turno → celular → aceitar → retomar após recarga online e offline.')
} finally {
  socket?.close()
  chrome.kill()
  await Promise.race([closed,delay(2000)])
  server.closeAllConnections()
  await new Promise(resolve=>server.close(resolve))
  await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:150})
}
