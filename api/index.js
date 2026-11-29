import {randomBytes, createHash, scryptSync, timingSafeEqual} from 'node:crypto';
import postgres from 'postgres';
import {fresh,action} from '../sim.js';

const fail=(status,message)=>Object.assign(new Error(message),{status});
const hash=token=>createHash('sha256').update(token).digest('hex');
const clean=(value,max)=>typeof value==='string'?[...value.normalize('NFC').replace(/[\u0000-\u001f<>]/g,'').trim()].slice(0,max).join(''):'';
const publicName=name=>clean(name,32)||'Entregador';
const world='PUBLICO';
const cookieName='nc_session';
const week=7*24*60*60*1000;
let client;
function verifyPassword(password,encoded){
  if(typeof password!=='string'||password.length>128)return false;
  const [scheme,salt,expected]=String(encoded||'').split('$');
  if(scheme!=='scrypt'||!/^([0-9a-f]{32})$/.test(salt||'')||!/^([0-9a-f]{128})$/.test(expected||''))return false;
  const actual=scryptSync(password,salt,64),target=Buffer.from(expected,'hex');
  return timingSafeEqual(actual,target);
}
function sessionToken(req){
  const raw=req.headers.cookie||'';
  const match=raw.match(/(?:^|;\s*)nc_session=([^;]+)/);
  return match?.[1]||'';
}
async function loginAccount(sql,token){
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw fail(401,'Entre na sua conta para jogar.');
  const [account]=await sql`select a.id,a.email,a.display_name from correria.login_sessions s
    join correria.login_accounts a on a.id=s.account_id
    where s.token_hash=${hash(token)} and s.expires_at>${Date.now()}`;
  if(!account)throw fail(401,'Sessão encerrada. Entre novamente.');
  return account;
}
async function signIn(sql,data){
  const email=clean(data.email,120).toLowerCase(),password=data.password;
  if(!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string')throw fail(400,'Informe e-mail e senha.');
  const now=Date.now();
  const [attempt]=await sql`select failures,reset_at from correria.login_attempts where email=${email}`;
  if(attempt&&attempt.reset_at>now&&attempt.failures>=5)throw fail(429,'Muitas tentativas. Aguarde 15 minutos.');
  const [record]=await sql`select id,email,display_name,password_hash from correria.login_accounts where email=${email}`;
  if(!record||!verifyPassword(password,record.password_hash)){
    await sql`insert into correria.login_attempts(email,failures,reset_at) values(${email},1,${now+900000})
      on conflict(email) do update set failures=case when correria.login_attempts.reset_at<${now} then 1 else correria.login_attempts.failures+1 end,
      reset_at=case when correria.login_attempts.reset_at<${now} then ${now+900000} else correria.login_attempts.reset_at end`;
    throw fail(401,'E-mail ou senha incorretos.');
  }
  await sql`delete from correria.login_attempts where email=${email}`;
  const token=randomBytes(32).toString('base64url');
  await sql`insert into correria.login_sessions(token_hash,account_id,expires_at) values(${hash(token)},${record.id},${now+week})`;
  return {token,account:{email:record.email,name:record.display_name}};
}
function db(){
  if(!process.env.DATABASE_URL)throw fail(503,'Configure DATABASE_URL do Supabase na Vercel.');
  return client??=postgres(process.env.DATABASE_URL,{prepare:false,max:3,idle_timeout:20,connect_timeout:8});
}
async function career(sql,player){
  const [stored]=await sql`select state from correria.careers where id=${player.id}`;
  if(stored)return stored.state;
  const [room]=await sql`select seed from correria.rooms where code=${player.room}`;
  return fresh(room.seed,player.name);
}
async function saveCareer(sql,id,state){
  await sql`insert into correria.careers(id,state) values(${id},${sql.json(state)})
    on conflict(id) do update set state=excluded.state`;
}
async function register(sql,account){
  const [existing]=await sql`select id,name,phone from correria.players where account_id=${account.id}`;
  if(existing){
    const token=randomBytes(32).toString('base64url');
    await sql`update correria.players set token=${hash(token)},seen=${Date.now()} where id=${existing.id}`;
    const [room]=await sql`select seed from correria.rooms where code=${world}`;
    return {code:world,seed:room.seed,id:existing.id,name:existing.name,phone:existing.phone,token};
  }
  const name=account.display_name;
  const [capacity]=await sql`select count(*)::int as total from correria.players where room=${world} and seen>${Date.now()-12000}`;
  if(capacity.total>=128)throw fail(409,'Mundo público lotado.');
  const id=randomBytes(8).toString('hex'),token=randomBytes(32).toString('base64url');
  let phone;
  for(let attempt=0;attempt<12;attempt++){
    phone=String(90000000+randomBytes(4).readUInt32BE(0)%10000000);
    const [taken]=await sql`select 1 from correria.players where phone=${phone}`;
    if(!taken)break;
  }
  const [room]=await sql`select code,seed from correria.rooms where code=${world}`;
  if(!room)throw fail(503,'Mundo público indisponível.');
  await sql`insert into correria.players(id,room,token,name,phone,seen,account_id)
    values(${id},${world},${hash(token)},${name},${phone},${Date.now()},${account.id})`;
  return {code:world,seed:room.seed,id,name,phone,token};
}
async function getPlayer(sql,token,account){
  if(typeof token!=='string'||token.length!==43)throw fail(401,'Sessão expirada.');
  const [player]=await sql`select * from correria.players where token=${hash(token)} and account_id=${account.id}`;
  if(!player)throw fail(401,'Sessão expirada.');
  return player;
}
async function command(sql,player,data){
  const nonce=clean(data.nonce,50);
  if(!/^[a-zA-Z0-9-]{8,50}$/.test(nonce))throw fail(400,'Identificador inválido.');
  return sql.begin(async tx=>{
    const [locked]=await tx`select * from correria.players where id=${player.id} for update`;
    const [previous]=await tx`select message from correria.receipts where id=${player.id} and nonce=${nonce}`;
    const state=await career(tx,locked);
    if(previous)return {message:previous.message,state};
    state.x=locked.x;state.z=locked.z;
    let message;
    if(data.verb==='transfer'){
      const amount=data.amount,recipient=clean(data.recipient,16);
      if(typeof amount!=='number'||!Number.isFinite(amount)||amount<=0||Math.abs(amount*100-Math.round(amount*100))>1e-8||amount>state.balance)
        throw fail(400,'Valor de transferência inválido.');
      const [other]=await tx`select * from correria.players where (id=${recipient} and room=${world}) or phone=${recipient} for update`;
      if(!other)throw fail(404,'Destinatário indisponível.');
      if(other.id===player.id)throw fail(400,'Não é possível transferir para si mesmo.');
      const received=await career(tx,other);
      received.balance=Math.round((received.balance+amount)*100)/100;
      state.balance=Math.round((state.balance-amount)*100)/100;
      await saveCareer(tx,other.id,received);
      message='Transferência concluída.';
    }else{
      if(!['accept','interact','eat','drink','rest','home','buy-bicycle-pro','buy-motorcycle','buy-car','use-bicycle','use-bicycle-pro','use-motorcycle','use-car'].includes(data.verb))
        throw fail(400,'Ação inválida.');
      message=action(state,data.verb);
    }
    await saveCareer(tx,player.id,state);
    await tx`insert into correria.receipts(id,nonce,message) values(${player.id},${nonce},${message})`;
    return {message,state};
  });
}
async function social(sql,player,data){
  if(data.op==='poll'){
    const after=Number(data.after)||0;
    if(!Number.isSafeInteger(after)||after<0)throw fail(400,'Cursor inválido.');
    const rows=await sql`select m.id,m.kind,m.body,m.x,m.z,m.created,m.sender,m.recipient,s.name,s.phone,r.phone as "toPhone"
      from correria.social_messages m join correria.players s on s.id=m.sender
      left join correria.players r on r.id=m.recipient
      where m.id>${after} and ((m.kind='near' and m.room=${world} and
        abs(m.x-${player.x})<=35 and abs(m.z-${player.z})<=35 and
        (m.x-${player.x})^2+(m.z-${player.z})^2<=1225)
        or (m.kind='post' and m.room=${world})
        or (m.kind not in ('near','post') and (m.sender=${player.id} or m.recipient=${player.id})))
      order by m.id limit 50`;
    return {messages:rows.map(row=>({...row,id:Number(row.id),created:Number(row.created)}))};
  }
  if(data.op!=='send')throw fail(400,'Ação social inválida.');
  const kind=clean(data.kind,20);
  if(!['near','text','photo','audio','location','post','call-offer','call-answer','call-ice','call-end'].includes(kind))throw fail(400,'Tipo de mensagem inválido.');
  let recipient=null;
  if(kind!=='near'&&kind!=='post'){
    if(!/^\d{8}$/.test(data.to||''))throw fail(400,'Número inválido.');
    const [other]=await sql`select id from correria.players where phone=${data.to}`;
    if(!other||other.id===player.id)throw fail(404,'Destinatário indisponível.');
    recipient=other.id;
  }
  let body=typeof data.body==='string'?data.body:'';
  if(kind==='location')body=JSON.stringify({x:Math.round(player.x),z:Math.round(player.z),room:world});
  else if(kind==='photo'){
    if(body.length>130000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body))throw fail(400,'Foto inválida.');
  }else if(kind==='audio'){
    if(body.length>130000||!/^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(body))throw fail(400,'Áudio inválido.');
  }else if(kind.startsWith('call-')){
    if(body.length>7000)throw fail(400,'Sinal de ligação inválido.');
  }else if(!body.trim()||body.length>(kind==='near'?300:500))throw fail(400,'Mensagem inválida.');
  const [row]=await sql`insert into correria.social_messages(room,sender,recipient,kind,body,x,z,created)
    values(${world},${player.id},${recipient},${kind},${body},${player.x},${player.z},${Date.now()}) returning id`;
  return {id:Number(row.id)};
}
async function dispatch(route,data,token,account){
  const sql=db();
  if(route==='create'||route==='join')return register(sql,account);
  const player=await getPlayer(sql,token,account);
  if(route==='leave'){
    await sql`update correria.players set seen=0 where id=${player.id}`;
    return {};
  }
  if(route==='resume'){
    await sql`update correria.players set seen=${Date.now()} where id=${player.id}`;
    const [room]=await sql`select seed from correria.rooms where code=${world}`;
    return {code:world,seed:room.seed,id:player.id,name:player.name,phone:player.phone,x:player.x,z:player.z,angle:player.angle,riding:player.riding,vehicle:player.vehicle};
  }
  if(route==='social')return social(sql,player,data);
  if(route==='action')return command(sql,player,data);
  if(route!=='sync')throw fail(404,'Rota desconhecida.');
  const {x,z,angle,riding,vehicle='bicycle'}=data;
  if(![x,z,angle].every(Number.isFinite)||Math.abs(x)>1e7||Math.abs(z)>1e7||typeof riding!=='boolean'||!['bicycle','bicycle-pro','motorcycle','car'].includes(vehicle))throw fail(400,'Posição inválida.');
  return sql.begin(async tx=>{
    const [p]=await tx`select * from correria.players where id=${player.id} for update`;
    const now=Date.now(),budget=Math.min(8,Math.max(0,(now-p.seen)/1000))*48+.1;
    const length=Math.hypot(x-p.x,z-p.z),fraction=length>budget?budget/length:1;
    const px=p.x+(x-p.x)*fraction,pz=p.z+(z-p.z)*fraction;
    await tx`update correria.players set x=${px},z=${pz},angle=${angle%(2*Math.PI)},riding=${riding},vehicle=${vehicle},seen=${now} where id=${p.id}`;
    const peers=await tx`select id,name,x,z,angle,riding,vehicle from correria.players
      where room=${world} and id<>${p.id} and seen>${now-12000} and abs(x-${px})<500 and abs(z-${pz})<500
      order by (x-${px})^2+(z-${pz})^2 limit 48`;
    const state=await career(tx,p),meters=Math.hypot(px-p.x,pz-p.z);
    state.distance+=meters;
    state.hunger=Math.max(0,state.hunger-meters*.001-Math.min(10,(now-p.seen)/1000)*.008);
    state.energy=Math.max(0,state.energy-meters*.003);
    const [room]=await tx`select created from correria.rooms where code=${world}`;
    state.minutes=480+(now-room.created)/2000;
    await saveCareer(tx,p.id,state);
    return {state,peers,x:px,z:pz};
  });
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
    if(req.method!=='POST')throw fail(405,'Método inválido.');
    if(Number(req.headers['content-length']||0)>150000)throw fail(413,'Mensagem muito grande.');
    const requestUrl=new URL(req.url,'https://game.local');
    const route=req.query?.route||requestUrl.searchParams.get('route')||requestUrl.pathname.split('/').pop();
    let data;
    try{data=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{throw fail(400,'Mensagem inválida.')}
    if(!data||typeof data!=='object'||Array.isArray(data))throw fail(400,'Mensagem inválida.');
    const sql=db();
    if(route==='login'){
      const result=await signIn(sql,data);
      res.setHeader('Set-Cookie',`${cookieName}=${result.token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${week/1000}`);
      res.status(200).json(result.account);return;
    }
    const account=await loginAccount(sql,sessionToken(req));
    if(route==='me'){res.status(200).json({email:account.email,name:account.display_name});return}
    if(route==='logout'){
      await sql`delete from correria.login_sessions where token_hash=${hash(sessionToken(req))}`;
      res.setHeader('Set-Cookie',`${cookieName}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
      res.status(200).json({ok:true});return;
    }
    const token=(req.headers.authorization||'').replace(/^Bearer /i,'');
    res.status(200).json(await dispatch(route,data,token,account));
  }catch(error){
    res.status(error.status||500).json({error:error.status?error.message:'Falha no servidor.'});
  }
}
