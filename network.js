const key = 'na-correria.room.v1';
let session = null;
let pending = null;
let channel=null, sequence=0, retryAt=0;
const requests=new Map();

function currentSocket() {
  if (!channel && Date.now()>=retryAt && typeof WebSocket!=='undefined') {
    const url=new URL('/api/socket',location.href);
    url.protocol=url.protocol==='https:'?'wss:':'ws:';
    const socket=new WebSocket(url);
    channel=socket;
    socket.onmessage=event=>{
      let packet;
      try { packet=JSON.parse(event.data); } catch { socket.close(); return; }
      const settle=requests.get(packet.seq);
      if (!settle) return;
      requests.delete(packet.seq);
      settle(packet);
    };
    socket.onclose=()=>{
      if (channel===socket) channel=null;
      retryAt=Date.now()+2000;
      for(const settle of requests.values()) settle({status:503,body:{error:'Conexão interrompida.'}});
      requests.clear();
    };
  }
  return channel?.readyState===1 ? channel : null;
}
const playerKey=(code,name)=>key+'.'+code+'.'+name;

function remember(value) {
  session = value;
  try {
    if (value) {
      sessionStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem(playerKey(value.code,value.name),value.token);
    }
    else sessionStorage.removeItem(key);
  } catch {}
}
function info(record) {
  if (!record) return null;
  const {token, ...visible} = record;
  return visible;
}
async function call(route, data, token) {
  const socket=(route==='sync' || route==='action') && currentSocket();
  if (socket) {
    const seq=++sequence;
    const packet=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{requests.delete(seq);reject(new Error('Servidor sem resposta.'));socket.close();},7000);
      requests.set(seq,result=>{clearTimeout(timer);resolve(result);});
      socket.send(JSON.stringify({seq,route,data,token}));
    });
    if(packet.status!==200) throw Object.assign(new Error(packet.body.error),{status:packet.status});
    return packet.body;
  }
  const headers = {'Content-Type':'application/json'};
  if (token) headers.Authorization = 'Bearer '+token;
  const response = await fetch('/api/'+route,{
    method:'POST', headers, body:JSON.stringify(data), cache:'no-store',
    signal:AbortSignal.timeout(7000)
  });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error || 'Falha de conexão.'),{status:response.status});
  return body;
}
export function roomInfo() { return info(session); }
export async function pollSocial(after=0){
  if(!session)return {messages:[]};
  return call('social',{op:'poll',after},session.token);
}
export async function sendSocial(kind,body='',to=''){
  if(!session)throw new Error('Entre no multiplayer para usar a rede social e o telefone.');
  return call('social',{op:'send',kind,body,to},session.token);
}
export async function createRoom(name,seed) {
  const result = await call('create',{name,seed});
  remember(result);
  return roomInfo();
}
export async function joinRoom(code,name) {
  code=code.trim().toUpperCase();
  let saved;
  try { saved=localStorage.getItem(playerKey(code,name.trim())); } catch {}
  if (saved) {
    try {
      const resumed=await call('resume',{},saved);
      remember({...resumed,token:saved});
      return roomInfo();
    } catch (error) { if (error.status!==401) throw error; }
  }
  const result = await call('join',{code:code.trim().toUpperCase(),name});
  remember(result);
  return roomInfo();
}
export async function resumeRoom() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
  if (!saved?.token) return null;
  try {
    const resumed = await call('resume',{},saved.token);
    remember({...resumed,token:saved.token});
    return roomInfo();
  } catch (error) {
    if (error.status === 401) { remember(null); return null; }
    throw error;
  }
}
export async function leaveRoom() {
  if (session) await call('leave',{},session.token);
  channel?.close();
  remember(null);
}
export async function syncRoom(state) {
  if (!session) return [];
  if (pending) return pending;
  const active = session;
  const {x,z,angle,riding,vehicle} = state;
  pending = call('sync',{x,z,angle,riding:!!riding,vehicle},active.token)
    .then(result=>{ if (session!==active) return []; reconcile(state,result.state); return result.peers; })
    .finally(()=>{pending=null;});
  return pending;
}
function reconcile(local, remote) {
  for (const field of ['balance','earned','expenses','completed','reputation','order','target','phase','hunger','thirst','energy','minutes','vehicle','ownedVehicles','vehiclePlates']) {
    local[field] = remote[field];
  }
}
let unconfirmed;
export async function execRoomAction(verb,state,recipient,amount) {
  if (!session) throw new Error('Entre em uma sala.');
  const active=session;
  await syncRoom(state);
  if (active!==session) throw new Error('Sessão encerrada.');
  const signature=JSON.stringify([active.id,verb,recipient,amount]);
  if (!unconfirmed || unconfirmed.signature!==signature) {
    const bits=new Uint32Array(4);
    crypto.getRandomValues(bits);
    unconfirmed={signature, nonce:Array.from(bits,n=>n.toString(16).padStart(8,'0')).join('')};
  }
  const result=await call('action',{verb,recipient,amount,nonce:unconfirmed.nonce},active.token);
  if (active===session) {
    reconcile(state,result.state);
    if (verb.startsWith('buy-') || verb.startsWith('use-')) state.riding=!!result.state.riding;
  }
  unconfirmed=null;
  return result.message;
}

