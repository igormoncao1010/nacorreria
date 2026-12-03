import http from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { dirname, extname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = dirname(fileURLToPath(import.meta.url));
import { fresh, action } from './sim.js';
import { attachSockets } from './socket-server.js';
const assets = new Set(['index.html','style.css','main.js','sim.js','renderer.js','traffic.js','regions.js','rural.js','places.js','interior.js','regional.js','network.js','sw.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','assets/city-models.json','assets/city-models.bin']);
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.png':'image/png', '.json':'application/json', '.bin':'application/octet-stream' };
const fail = (status, message) => Object.assign(new Error(message), {status});
const secretHash = token => createHash('sha256').update(token).digest('hex');
const clean = (s, max) => typeof s === 'string' ? [...s.normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim()].slice(0,max).join('') : '';
const publicName = name => clean(name,32) || 'Entregador';
const maxPlayers = Math.min(16, Math.max(1, Number(process.env.ROOM_CAPACITY) || 16));

async function jsonBody(req, max = 2048) {
  let length = 0;
  const parts = [];
  for await (const part of req) {
    length += part.length;
    if (length > max) throw fail(413,'Mensagem muito grande.');
    parts.push(part);
  }
  try {
    const body = JSON.parse(Buffer.concat(parts).toString());
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw fail(400,'Mensagem inválida.');
}

export function makeServer(dbPath = ':memory:') {
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, seed TEXT NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES rooms(code), token TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL, x REAL DEFAULT 0, z REAL DEFAULT 0, angle REAL DEFAULT 0, riding INTEGER DEFAULT 0, seen INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS player_room ON players(room);
    CREATE TABLE IF NOT EXISTS careers(id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS receipts(id TEXT REFERENCES players(id) ON DELETE CASCADE, nonce TEXT,message TEXT, PRIMARY KEY(id,nonce));
    CREATE TABLE IF NOT EXISTS social_messages(id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, sender TEXT NOT NULL, recipient TEXT,
      kind TEXT NOT NULL, body TEXT NOT NULL, x REAL NOT NULL, z REAL NOT NULL, created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS social_room ON social_messages(room,id);
    CREATE INDEX IF NOT EXISTS social_recipient ON social_messages(recipient,id);`);
  if(!db.prepare('PRAGMA table_info(players)').all().some(column=>column.name==='phone'))db.exec('ALTER TABLE players ADD COLUMN phone TEXT');
  if(!db.prepare('PRAGMA table_info(players)').all().some(column=>column.name==='vehicle'))db.exec("ALTER TABLE players ADD COLUMN vehicle TEXT NOT NULL DEFAULT 'bicycle'");
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS player_phone ON players(phone)');
  db.prepare('INSERT OR IGNORE INTO rooms(code,seed,created) VALUES(?,?,?)').run('PUBLICO','aurora',Date.now());
  for(const old of db.prepare('SELECT id FROM players WHERE phone IS NULL').all()){
    let phone;
    do{phone=String(90000000+randomBytes(4).readUInt32BE(0)%10000000)}while(db.prepare('SELECT 1 FROM players WHERE phone=?').get(phone));
    db.prepare('UPDATE players SET phone=? WHERE id=?').run(phone,old.id);
  }
  const rates = new Map();
  function limit(key, max, windowMs) {
    const now = Date.now();
    let bucket = rates.get(key);
    if (!bucket || now >= bucket.until) {
      bucket = {count:0, until:now+windowMs}; rates.set(key,bucket);
    }
    if (++bucket.count > max) throw fail(429,'Aguarde um instante.');
  }
  const sweep = setInterval(() => { for (const [k,v] of rates) if (v.until <= Date.now()) rates.delete(k); },60000);
  sweep.unref();
  function register(room,name) {
    if (db.prepare('SELECT count(*) AS n FROM players WHERE room=? AND seen>?').get(room.code,Date.now()-12000).n >= maxPlayers) throw fail(409,'Sala lotada.');
    const id = randomBytes(8).toString('hex'), token = randomBytes(32).toString('base64url');
    let phone;
    do{phone=String(90000000+randomBytes(4).readUInt32BE(0)%10000000)}while(db.prepare('SELECT 1 FROM players WHERE phone=?').get(phone));
    db.prepare('INSERT INTO players(id,room,token,name,phone,seen) VALUES(?,?,?,?,?,?)').run(id,room.code,secretHash(token),name,phone,Date.now());
    return {code:room.code,seed:room.seed,id,name,phone,token};
  }
  function career(p) {
    const stored = db.prepare('SELECT state FROM careers WHERE id=?').get(p.id);
    if (stored) return JSON.parse(stored.state);
    const room = db.prepare('SELECT seed FROM rooms WHERE code=?').get(p.room);
    return fresh(room.seed,p.name);
  }
  function commitCareer(id,state) {
    db.prepare('INSERT OR REPLACE INTO careers(id,state) VALUES(?,?)').run(id,JSON.stringify(state));
  }
  function command(p,data) {
    const nonce = clean(data.nonce,50);
    if (!/^[a-zA-Z0-9-]{8,50}$/.test(nonce)) throw fail(400,'Identificador inválido.');
    const previous = db.prepare('SELECT message FROM receipts WHERE id=? AND nonce=?').get(p.id,nonce);
    const state = career(p);
    if (previous) return {message:previous.message, state};
    state.x=p.x; state.z=p.z;
    db.exec('BEGIN IMMEDIATE');
    try {
      let message;
      if (data.verb === 'transfer') {
        const amount=data.amount;
        if (typeof amount!=='number' || !Number.isFinite(amount) || amount<=0 || Math.abs(amount*100-Math.round(amount*100))>1e-8 || amount>state.balance) throw fail(400,'Valor de transferência inválido.');
        const recipient=clean(data.recipient,16);
        const other=db.prepare('SELECT * FROM players WHERE (id=? AND room=?) OR phone=?').get(recipient,p.room,recipient);
        if(other?.id===p.id)throw fail(400,'Não é possível transferir para si mesmo.');
        if (!other) throw fail(404,'Amigo indisponível.');
        const received=career(other);
        received.balance=Math.round((received.balance+amount)*100)/100;
        state.balance=Math.round((state.balance-amount)*100)/100;
        commitCareer(other.id,received);
        message='Transferência concluída.';
      } else {
        if (!['accept','interact','eat','drink','rest','home','buy-bicycle-pro','buy-motorcycle','buy-car','use-bicycle','use-bicycle-pro','use-motorcycle','use-car'].includes(data.verb)) throw fail(400,'Ação inválida.');
        message=action(state,data.verb);
      }
      commitCareer(p.id,state);
      db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(p.id,nonce,message);
      db.exec('COMMIT');
      return {message,state};
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  function social(p,data){
    if(data.op==='poll'){
      const after=Number(data.after)||0;
      if(!Number.isSafeInteger(after)||after<0)throw fail(400,'Cursor inválido.');
      const rows=db.prepare(`SELECT m.id,m.kind,m.body,m.x,m.z,m.created,m.sender,m.recipient,s.name,s.phone,r.phone AS toPhone
        FROM social_messages m JOIN players s ON s.id=m.sender LEFT JOIN players r ON r.id=m.recipient WHERE m.id>? AND
        ((m.kind='near' AND m.room=? AND abs(m.x-?)<=35 AND abs(m.z-?)<=35 AND (m.x-?)*(m.x-?)+(m.z-?)*(m.z-?)<=1225)
        OR (m.kind='post' AND m.room=?) OR (m.kind NOT IN ('near','post') AND (m.sender=? OR m.recipient=?)))
        ORDER BY m.id LIMIT 50`).all(after,p.room,p.x,p.z,p.x,p.x,p.z,p.z,p.room,p.id,p.id);
      return {messages:rows};
    }
    if(data.op!=='send')throw fail(400,'Ação social inválida.');
    const kind=clean(data.kind,20);
    if(!['near','text','photo','audio','location','post','call-offer','call-answer','call-ice','call-end'].includes(kind))throw fail(400,'Tipo de mensagem inválido.');
    limit('social:'+p.id+(kind==='call-ice'?':ice':':message'),kind==='call-ice'?80:30,60000);
    const publicMessage=kind==='near'||kind==='post';
    let recipient=null;
    if(!publicMessage){
      if(!/^\d{8}$/.test(data.to||''))throw fail(400,'Número inválido.');
      recipient=db.prepare('SELECT id FROM players WHERE phone=?').get(data.to)?.id;
      if(!recipient||recipient===p.id)throw fail(404,'Destinatário indisponível.');
    }
    let body=typeof data.body==='string'?data.body:'';
    if(kind==='location')body=JSON.stringify({x:Math.round(p.x),z:Math.round(p.z),room:p.room});
    else if(kind==='photo'){
      if(body.length>130000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body))throw fail(400,'Foto inválida.');
    }else if(kind==='audio'){
      if(body.length>130000||!/^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(body))throw fail(400,'Áudio inválido.');
    }else if(kind.startsWith('call-')){
      if(body.length>7000)throw fail(400,'Sinal de ligação inválido.');
    }else if(!body.trim()||body.length>(kind==='near'?300:500))throw fail(400,'Mensagem inválida.');
    if(kind==='near'&&p.seen<Date.now()-12000)throw fail(409,'Entre na sala para conversar por perto.');
    const result=db.prepare('INSERT INTO social_messages(room,sender,recipient,kind,body,x,z,created) VALUES(?,?,?,?,?,?,?,?)')
      .run(p.room,p.id,recipient,kind,body,p.x,p.z,Date.now());
    return {id:Number(result.lastInsertRowid)};
  }
  function api(route, data, req) {
    if (route === '/api/create' || route === '/api/join') {
      limit('lobby:'+req.socket.remoteAddress,40,60000);
      const name = publicName(data.name);
      if (route === '/api/create') {
        const code = randomBytes(6).toString('hex').toUpperCase();
        const seed = clean(String(data.seed ?? ''),80) || code;
        db.prepare('INSERT INTO rooms VALUES(?,?,?)').run(code,seed,Date.now());
        return register({code,seed},name);
      }
      const room = db.prepare('SELECT code, seed FROM rooms WHERE code=?').get(clean(data.code,12).toUpperCase());
      if (!room) throw fail(404,'Sala não encontrada.');
      return register(room,name);
    }
    const token = (req.headers.authorization || '').slice(7);
    if (token.length !== 43) throw fail(401,'Sessão expirada.');
    const p = db.prepare('SELECT * FROM players WHERE token=?').get(secretHash(token));
    if (!p) throw fail(401,'Sessão expirada.');
    limit('move:'+p.id,22,1000);
    if (route === '/api/leave') {
      db.prepare('UPDATE players SET seen=0 WHERE id=?').run(p.id);
      return {};
    }
    if (p.seen<Date.now()-12000 && db.prepare('SELECT count(*) AS n FROM players WHERE room=? AND id<>? AND seen>?').get(p.room,p.id,Date.now()-12000).n>=maxPlayers) throw fail(409,'Sala lotada.');
    if (route === '/api/resume') {
      const {seed} = db.prepare('SELECT seed FROM rooms WHERE code=?').get(p.room);
      db.prepare('UPDATE players SET seen=? WHERE id=?').run(Date.now(),p.id);
      return {code:p.room, seed, id:p.id,name:p.name,phone:p.phone,x:p.x,z:p.z,angle:p.angle,riding:!!p.riding,vehicle:p.vehicle};
    }
    if(route==='/api/social')return social(p,data);
    if (route === '/api/action') return command(p,data);
    if (route !== '/api/sync') throw fail(404,'Rota desconhecida.');
    const {x,z,angle,riding,vehicle='bicycle'} = data;
    if (![x,z,angle].every(Number.isFinite) || Math.abs(x)>1e7 || Math.abs(z)>1e7 || typeof riding !== 'boolean' || !['bicycle','bicycle-pro','motorcycle','car'].includes(vehicle)) throw fail(400,'Posição inválida.');
    const now = Date.now();
    const budget = Math.min(8,Math.max(0,(now-p.seen)/1000))*48 + 0.1;
    const length = Math.hypot(x-p.x,z-p.z);
    const fraction = length > budget ? budget/length : 1;
    const px = p.x+(x-p.x)*fraction, pz = p.z+(z-p.z)*fraction;
    db.prepare('UPDATE players SET x=?,z=?,angle=?,riding=?,vehicle=?,seen=? WHERE id=?').run(px,pz,angle%(2*Math.PI),Number(riding),vehicle,now,p.id);
    const peers = db.prepare('SELECT id,name,x,z,angle,riding,vehicle FROM players WHERE room=? AND id<>? AND seen>? AND abs(x-?)<500 AND abs(z-?)<500').all(p.room,p.id,now-12000,px,pz);
    const state = career(p);
    const meters=Math.hypot(px-p.x,pz-p.z);
    state.distance+=meters;
    state.hunger=Math.max(0,state.hunger-meters*.001-Math.min(10,(now-p.seen)/1000)*.008);
    state.energy=Math.max(0,state.energy-meters*.003);
    commitCareer(p.id,state);
    const {created}=db.prepare('SELECT created FROM rooms WHERE code=?').get(p.room);
    state.minutes=480+(now-created)/2000;
    return {state,peers:peers.map(v=>({...v,riding:!!v.riding})),x:px,z:pz};
  }

  const server = http.createServer(async (req,res) => {
    try {
      const path = new URL(req.url,'http://game.local').pathname;
      res.setHeader('X-Content-Type-Options','nosniff');
      if (path.startsWith('/api/')) {
        res.setHeader('Cache-Control','no-store');
        if (req.method !== 'POST') throw fail(405,'Método inválido.');
        if (!req.headers['content-type']?.startsWith('application/json')) throw fail(415,'Use JSON.');
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw fail(403,'Origem inválida.');
        const result = api(path,await jsonBody(req,path==='/api/social'?150000:2048),req);
        res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result)); return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405,'Método inválido.');
      const asset = path === '/' ? 'index.html' : path.slice(1);
      if (!/^[\w./-]+$/.test(asset) || asset.split('/').some(part=>!part||part.startsWith('.')) || !mime[extname(asset)] || ['server.js','package.json','package-lock.json'].includes(asset) || asset.endsWith('.test.js')) throw fail(404,'Arquivo não encontrado.');
      if (!assets.has(asset)) throw fail(404,'Arquivo não encontrado.');
      const body = await readFile(resolve(root,asset)).catch(()=>{throw fail(404,'Arquivo não encontrado.');});
      res.writeHead(200,{'Content-Type':mime[extname(asset)],'Cache-Control':'no-cache'}).end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      if (!res.headersSent) res.writeHead(error.status || 500,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({error:error.status ? error.message : 'Falha no servidor.'}));
    }
  });
  const shutdownSockets = attachSockets(server,(p,req)=>api('/api/'+p.route,p.data,{socket:req.socket,headers:{authorization:'Bearer '+p.token}}));
  const closeHTTP=server.close.bind(server);
  server.close=callback=>{shutdownSockets();return closeHTTP(callback);};
  server.on('close',()=>{clearInterval(sweep);db.close();});
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dataDir = resolve(process.env.DATA_DIR || resolve(root,'data'));
  await mkdir(dataDir,{recursive:true});
  const port = Number(process.env.PORT || 5173);
  const server = makeServer(resolve(dataDir,'salas.sqlite'));
  server.listen(port,process.env.HOST || '0.0.0.0',()=>console.log('NA CORRERIA em http://localhost:'+port));
  process.once('SIGTERM',()=>server.close());
}








