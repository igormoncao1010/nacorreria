import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {makeServer} from '../server.js';

async function host(t, db) {
  const server=makeServer(db);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  const close=()=>new Promise(resolve=>server.close(resolve));
  t.after(()=>server.listening && close());
  async function post(route,data={},token) {
    const response=await fetch('http://127.0.0.1:'+port+'/api/'+route,{
      method:'POST',headers:{'Content-Type':'application/json',...(token ? {Authorization:'Bearer '+token} : {})},
      body:JSON.stringify(data)
    });
    return {status:response.status,...await response.json()};
  }
  return {post,close,port};
}
test('16 vagas por sala, presença conjunta e isolamento entre convites', async t=>{
  const {post}=await host(t);
  const first=await post('create',{name:'Ana',seed:'serra'});
  const friends=await Promise.all(Array.from({length:15},(_,i)=>post('join',{code:first.code,name:'Pessoa '+i})));
  assert.ok(friends.every(f=>f.status===200 && f.seed==='serra'));
  assert.equal((await post('join',{code:first.code})).status,409);
  const other=await post('create',{name:'Visitante'});
  const pos={x:0,z:0,angle:0,riding:false};
  const snapshot=await post('sync',pos,first.token);
  assert.equal(snapshot.peers.length,15);
  assert.ok(!snapshot.peers.some(v=>v.id===other.id || v.token));
  assert.equal((await post('sync',pos)).status,401);
  await post('leave',{},friends[0].token);
  assert.equal((await post('join',{code:first.code})).status,200);
});
test('mundo público aceita jogadores no mesmo mapa sem criar convite',async t=>{
  const {post}=await host(t);
  const a=await post('join',{code:'PUBLICO',name:'Ana'});
  const b=await post('join',{code:'PUBLICO',name:'Bia'});
  assert.equal(a.status,200);
  assert.equal(b.status,200);
  assert.equal(a.seed,b.seed);
  assert.equal(a.code,'PUBLICO');
  const snapshot=await post('sync',{x:0,z:0,angle:0,riding:false},a.token);
  assert.ok(snapshot.peers.some(peer=>peer.id===b.id));
  await post('sync',{x:0,z:0,angle:0,riding:true,vehicle:'motorcycle'},b.token);
  const mounted=await post('sync',{x:0,z:0,angle:0,riding:false},a.token);
  assert.equal(mounted.peers.find(peer=>peer.id===b.id).vehicle,'motorcycle');
  assert.equal(mounted.peers.find(peer=>peer.id===b.id).riding,true);
});
test('transferência atômica, recibos idempotentes e progresso após reabertura do SQLite',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'correria-rede-'));
  const file=join(dir,'mundo.db');
  try {
    const origin=await host(t,file);
    const a=await origin.post('create',{name:'Ana',seed:'mar'});
    const b=await origin.post('join',{name:'Bia',code:a.code});
    const v={verb:'transfer',amount:20.19,recipient:b.id,nonce:'operacao-01'};
    const results=await Promise.all([origin.post('action',v,a.token),origin.post('action',v,a.token)]);
    assert.ok(results.every(r=>r.state.balance===79.81));
    assert.equal((await origin.post('action',{...v,nonce:'operacao-02',amount:888},a.token)).status,400);
    const accepted=await origin.post('action',{verb:'accept',nonce:'pedido-01'},a.token);
    assert.equal(accepted.state.phase,'pickup');
    await origin.close();
    const resumed=await host(t,file);
    assert.equal((await resumed.post('resume',{},a.token)).seed,'mar');
    const pos={x:0,z:0,angle:0,riding:false,balance:999999};
    assert.equal((await resumed.post('sync',pos,b.token)).state.balance,120.19);
    assert.equal((await resumed.post('sync',pos,a.token)).state.phase,'pickup');
    await resumed.close();
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('WebSocket entrega snapshots e utiliza a mesma autorização de comandos HTTP',async t=>{
  const {post,port}=await host(t);
  const member=await post('create',{name:'Dani',seed:'porto'});
  const socket=new WebSocket('ws://127.0.0.1:'+port+'/api/socket');
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  try {
    let seq=0;
    function exchange(route,data,token=member.token) {
      return new Promise((resolve,reject)=>{
        socket.onmessage=e=>resolve(JSON.parse(e.data));
        socket.onerror=reject;
        socket.send(JSON.stringify({seq:++seq,route,data,token}));
      });
    }
    assert.equal((await exchange('sync',{x:0,z:0,riding:false,angle:0})).body.state.balance,100);
    assert.equal((await exchange('action',{nonce:'aceitar-001',verb:'accept'})).body.state.phase,'pickup');
    assert.equal((await exchange('sync',{},'sem acesso')).status,401);
  } finally {socket.close();}
});

test('números persistentes, chat próximo, mensagens privadas e localização',async t=>{
  const {post}=await host(t);
  const a=await post('create',{name:'Ana',seed:'cidade'});
  const b=await post('join',{name:'Bia',code:a.code});
  const c=await post('create',{name:'Caio',seed:'outra'});
  assert.match(a.phone,/^9\d{7}$/);assert.notEqual(a.phone,b.phone);
  assert.equal((await post('resume',{},a.token)).phone,a.phone);
  await post('social',{op:'send',kind:'near',body:'Oi, praça!'},a.token);
  assert.ok((await post('social',{op:'poll',after:0},b.token)).messages.some(m=>m.kind==='near'&&m.body==='Oi, praça!'));
  assert.ok(!(await post('social',{op:'poll',after:0},c.token)).messages.some(m=>m.kind==='near'));
  await post('social',{op:'send',kind:'text',body:'Mensagem direta',to:c.phone},a.token);
  assert.ok((await post('social',{op:'poll',after:0},c.token)).messages.some(m=>m.kind==='text'&&m.body==='Mensagem direta'));
  assert.ok(!(await post('social',{op:'poll',after:0},b.token)).messages.some(m=>m.kind==='text'));
  await post('social',{op:'send',kind:'location',body:'0,0',to:b.phone},a.token);
  const location=(await post('social',{op:'poll',after:0},b.token)).messages.find(m=>m.kind==='location');
  assert.deepEqual(JSON.parse(location.body),{x:0,z:0,room:a.code});
  const moved=await post('action',{verb:'transfer',amount:5,recipient:b.phone,nonce:'telefone-01'},a.token);
  assert.equal(moved.state.balance,95);
  assert.equal((await post('social',{op:'send',kind:'photo',body:'http://site-externo',to:b.phone},a.token)).status,400);
  assert.equal((await post('social',{op:'send',kind:'photo',body:'data:image/jpeg;base64,/9j/AA==',to:b.phone},a.token)).status,200);
  assert.equal((await post('social',{op:'send',kind:'audio',body:'data:audio/webm;base64,AA==',to:b.phone},a.token)).status,200);
  await post('social',{op:'send',kind:'call-offer',body:JSON.stringify({type:'offer',sdp:'teste'}),to:b.phone},a.token);
  assert.ok((await post('social',{op:'poll',after:0},b.token)).messages.some(m=>m.kind==='call-offer'));
});
