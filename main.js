import {fresh,restore,tick,action,offer,route} from './sim.js';
import {draw} from './renderer.js';
import {createRoom,joinRoom,leaveRoom,syncRoom,roomInfo,resumeRoom,execRoomAction,pollSocial,sendSocial} from './network.js';
import {interiorPoisAt,mapPois} from './places.js';
import {regionAt,nearestHub,CITY_HUBS,WORLD_HALF,MAP_GRID_SIZE} from './regions.js';
import {interiorRoadNetwork,snapToInteriorRoad} from './interior.js';
import {REGIONAL_HIGHWAYS} from './regional.js';
import {terrainHeight,riverCenter,riverZCenter} from './rural.js';
const referenceMap=new Image();referenceMap.src='./assets/mapa-regional-16x16.png';
const $=s=>document.querySelector(s), panel=$('#panel'), body=$('#body');
const localAccess=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
let authenticated=localAccess,accountName='';
$('#login').hidden=localAccess;
if(!localAccess){$('#menu').hidden=true;$('#logout-button').hidden=false;document.querySelector('[data-do="worlds"]').hidden=true}else $('#logout-button').hidden=true;
const keys=new Set(), money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let slots={}, slot=localStorage.getItem('nc.slot')||'inicial', playing=false, peers=[], previous=0, lastSave=0,lastSync=0,syncing=false, toastTimer;
try{slots=JSON.parse(localStorage.getItem('nc.worlds')||'{}')||{}}catch{}
let state=fresh('aurora','Entregador');
try{if(slots[slot])state=restore(slots[slot])}catch{}
let audible=localStorage.getItem('nc.audio')!=='off', context;
function beep(f=560){if(!audible)return;try{context??=new AudioContext();context.resume();const o=context.createOscillator(),g=context.createGain();o.frequency.value=f;g.gain.setValueAtTime(.045,context.currentTime);g.gain.exponentialRampToValueAtTime(.001,context.currentTime+.1);o.connect(g).connect(context.destination);o.start();o.stop(context.currentTime+.11)}catch{}}
let trafficTone,trafficGain,lastPlaneSound=-100;
function updateAudio(){
  if(!context||!playing)return;
  if(!trafficTone){trafficTone=context.createOscillator();trafficGain=context.createGain();trafficTone.type='sawtooth';trafficGain.gain.value=0;trafficTone.connect(trafficGain).connect(context.destination);trafficTone.start()}
  trafficTone.frequency.setTargetAtTime(78+Math.abs(state.speed)*6,context.currentTime,.2);
  trafficGain.gain.setTargetAtTime(audible?.004:0,context.currentTime,.2);
  if(audible&&state.worldSeconds-lastPlaneSound>30&&Math.floor(state.worldSeconds)%31===0){
    lastPlaneSound=state.worldSeconds;
    const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length);
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=buffer;filter.type='lowpass';filter.frequency.value=500;gain.gain.value=.016;
    source.connect(filter).connect(gain).connect(context.destination);source.start();
  }
}
function horn(){if(!state.riding||!['car','motorcycle'].includes(state.vehicle)){toast('A buzina está disponível na moto ou no carro.');return}beep(310);setTimeout(()=>beep(285),130)}
function audioLabel(){$('#sound').textContent=audible?'♪ Áudio ligado':'♪ Áudio desligado'}audioLabel();
function save(){slots[slot]=structuredClone(state);try{localStorage.setItem('nc.worlds',JSON.stringify(slots));localStorage.setItem('nc.slot',slot)}catch{toast('Armazenamento indisponível. Exporte seu mundo.')} }
function toast(msg){$('#toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',3300)}
function open(title){keys.clear();$('#panel h2').textContent=title;body.replaceChildren();if(!panel.open)panel.showModal()}
function element(tag,text){const el=document.createElement(tag);el.textContent=text;body.append(el);return el}
function button(text,fn,id){const b=element('button',text);if(id)b.dataset.do=id;else b.onclick=fn;return b}
function field(label,value){const l=element('label',label),i=document.createElement('input');i.value=value;i.maxLength=48;l.append(i);return i}
function enter(){if(!authenticated)return;if(panel.open)panel.close();playing=true;$('#menu').hidden=true;$('#hud').hidden=false;save();refresh();toast(state.phase==='idle'?'Uma nova oferta chegou ao celular.':state.phase==='home'?'A rota da kitnet está no celular.':'Seu pedido continua ativo.')}
async function enterPublic(){
  if(!roomInfo()){
    const r=await joinRoom('PUBLICO',accountName||state.name);
    slot='sala-'+r.code+'-'+r.id;
    state=slots[slot]?restore(slots[slot]):fresh(r.seed,r.name);
  }
  enter();
}
async function resumeExistingRoom(){
  const r=await resumeRoom();
  if(r){slot='sala-'+r.code+'-'+r.id;state=slots[slot]?restore(slots[slot]):fresh(r.seed,r.name);const position=snapToInteriorRoad(state.seed,r.x,r.z);Object.assign(state,{x:position.x,z:position.z,angle:Number.isFinite(r.angle)?r.angle:position.heading,riding:r.riding,vehicle:r.vehicle||state.vehicle});refresh()}
}
async function checkLogin(){
  if(localAccess){resumeExistingRoom().catch(()=>{});return}
  try{
    const response=await fetch('/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store'});
    if(!response.ok)return;
    const account=await response.json();authenticated=true;accountName=account.name;$('#login').hidden=true;$('#menu').hidden=false;
    resumeExistingRoom().catch(()=>{});
  }catch{}
}
$('#login-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const button=$('#login-form button'),error=$('#login-error');button.disabled=true;error.textContent='';
  try{
    const response=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('#login-email').value,password:$('#login-password').value}),cache:'no-store'});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Não foi possível entrar.');
    $('#login-password').value='';authenticated=true;accountName=result.name;$('#login').hidden=true;$('#menu').hidden=false;
    await resumeExistingRoom().catch(()=>{});
  }catch(cause){error.textContent=cause.message}finally{button.disabled=false}
});
function refresh(){const dist=Math.round(route(state,state.target).reduce((a,p,i,pts)=>a+(i?Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z):0),0));$('#wallet').textContent=money(state.balance);$('#objective').textContent=state.target?(state.target.shared?'Localização · ':state.phase==='pickup'?'Coleta · ':state.phase==='home'?'Destino · ':'Entrega · ')+state.target.label:'Busque uma oferta no celular';$('#detail').textContent=(state.target?dist+' m  ·  ':'')+Math.round(Math.abs(state.speed)*3.6)+' km/h  ·  '+(state.riding?({bicycle:'Bicicleta','bicycle-pro':'Bicicleta nova',motorcycle:'Moto',car:'Carro'}[state.vehicle]):'A pé');$('#mode').textContent=roomInfo()?'SALA '+roomInfo().code:'MODO LOCAL';$('#speedometer').hidden=!state.riding;$('#speed-value').textContent=Math.round(Math.abs(state.speed)*3.6);$('#hunger-bar').value=state.hunger;$('#thirst-bar').value=state.thirst;$('#sleep-bar').value=state.energy;if(state.notice){toast(state.notice);state.notice=''}}
function oldPhone(){open('Celular');if(state.phase==='idle'){const job=offer(state);element('p',job.restaurant+' → '+job.dropoff.label);button('Aceitar por '+money(job.fee),null,'accept').className='primary'}else{element('p',$('#objective').textContent);button('Interagir no destino',null,'interact')}button('Carteira e estatísticas',null,'stats');button('Garagem',null,'garage');button('Personagem',null,'character');button('Comprar lanche · R$ 8',null,'eat');button('Dormir na kitnet',null,'rest')}
let phoneTab='apps', phoneApp='home',lastPhoneView='',socialRevision=0,socialCursor=0,lastSocial=0,socialBusy=false;
let socialMessages=[],contactNumber='',incomingCall=null,activeCall=null,recording=null;
const drafts={near:'',text:'',post:'',bankAmount:''};
function togglePhone(){const phone=$('#phone');phone.classList.remove('collapsed');phoneTab='apps';phoneApp='home';lastPhoneView='';renderPhone()}
document.querySelectorAll('[data-phone-tab]').forEach(button=>button.addEventListener('click',()=>{phoneTab=button.dataset.phoneTab;renderPhone()}));
function renderPhone(){
  if(!playing)return;
  const phone=$('#phone'), content=$('#phone-content');
  if(phone.classList.contains('collapsed'))return;
  $('#phone-time').textContent=String(Math.floor(state.minutes/60)%24).padStart(2,'0')+':'+String(Math.floor(state.minutes)%60).padStart(2,'0');
  document.querySelectorAll('[data-phone-tab]').forEach(button=>button.classList.toggle('active',button.dataset.phoneTab===phoneTab));
  phone.classList.toggle('on-home',phoneTab==='apps'&&phoneApp==='home');
  const view=phoneTab+'|'+phoneApp+'|'+socialRevision+'|'+state.phase+'|'+state.completed+'|'+(phoneTab==='route'?Math.floor(state.x/3)+'|'+Math.floor(state.z/3):'')+'|'+Math.round(state.balance*100)+'|'+state.vehicle+'|'+Math.floor(state.thirst);
  if(view===lastPhoneView)return;
  lastPhoneView=view;content.replaceChildren();
  const add=(tag,text,className)=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;content.append(node);return node};
  const act=(label,verb)=>{const node=add('button',label,'phone-action');node.dataset.do=verb};
  if(phoneTab==='orders'){
    if(state.phase==='idle'){
      const job=offer(state);
      add('h3','Nova oferta');add('p','Pedido recebido de '+job.restaurant,'phone-muted');
      add('div','Coleta · '+job.pickup.label,'place');add('div','Entrega · '+job.dropoff.label,'place');
      add('p','Percurso aproximado · '+(route(job.pickup,job.dropoff).slice(1).reduce((sum,p,i,points)=>sum+Math.hypot(p.x-(i?points[i-1].x:job.pickup.x),p.z-(i?points[i-1].z:job.pickup.z)),0)/1000).toFixed(1)+' km','phone-muted');
      add('p',money(job.fee),'phone-fee');act('Aceitar pedido','accept');
    }else if(state.phase==='home'){
      add('h3','Voltar para casa');add('div',state.target.label,'place');
      add('p','Siga o GPS e toque em Dormir quando chegar.');act('Dormir na kitnet','interact');
    }else{
      add('h3',state.phase==='pickup'?'Ir para coleta':'Levar ao cliente');
      add('div','Loja · '+state.order.restaurant,'place');add('div','Coleta · '+state.order.pickup.label,'place');
      add('div','Entrega · '+state.order.dropoff.label,'place');
      add('p','Pagamento '+money(state.order.fee),'phone-fee');
      add('p','Destino atual · '+state.target.label);act(state.phase==='pickup'?'Coletar pedido':'Concluir entrega','interact');
    }
  }else if(phoneTab==='route'){
    add('h3','Navegação');add('p',state.target?state.target.label:'Aceite um pedido para ver a rota.');
    const canvas=add('canvas','','phone-map');canvas.width=canvas.height=320;map(canvas,1.5,true);
    const hereX=Math.floor(state.x/60),hereZ=Math.floor(state.z/60),interiorPois=regionAt(hereX,hereZ,state.seed)===3?interiorPoisAt(state.seed,hereX,hereZ):[];
    if(interiorPois.length)add('p',interiorPois.map(point=>point.icon+' '+point.label).join(' · '),'phone-poi-list');
    if(state.target)add('p','Siga a linha verde até o marcador laranja.','phone-muted');
  }else if(phoneTab==='apps'){
    renderApps(content,add);
  }else{
    add('h3','Minha conta');add('p','Saldo '+money(state.balance),'phone-fee');
    add('p',state.completed+' entregas concluídas');add('p','Receita '+money(state.earned));
    add('p','Energia '+Math.round(state.energy)+'% · Fome '+Math.round(state.hunger)+'% · Sede '+Math.round(state.thirst)+'%');add('p','Multas '+money(state.fines||0)+' · Infrações '+(state.violations||0));
    act('Comprar lanche · R$ 8','eat');act('Comprar água · R$ 4','drink');act('GPS para a kitnet','home');
    add('h3','Garagem');
    add('p','Veículo atual · '+state.vehicle+(['motorcycle','car'].includes(state.vehicle)?' · Placa '+state.vehiclePlates[state.vehicle]:''),'phone-muted');
    for(const [vehicle,label,price] of [['bicycle','Bicicleta usada',0],['bicycle-pro','Bicicleta nova',650],['motorcycle','Moto',4500],['car','Carro',18000]]){
      const owned=state.ownedVehicles.includes(vehicle);
      act((owned?'Usar ':'Comprar ')+label+(owned?'':' · '+money(price)),(owned?'use-':'buy-')+vehicle);
    }
    act('Personagem','character');
  }
}
function renderApps(content,add){
  const session=roomInfo();
  const button=(label,action,className='phone-action')=>{const node=add('button',label,className);node.dataset.appAction=action;return node};
  const field=(label,key,value,tag='input')=>{
    const wrap=add('label',label,'app-field'),input=document.createElement(tag);
    input.value=value;input.dataset.appField=key;input.maxLength=key==='contact'?8:500;
    if(key==='contact'){input.type='tel';input.inputMode='numeric';input.placeholder='Número de 8 dígitos'}
    wrap.append(input);return input;
  };
  if(phoneApp==='home'){
    add('p','NA CORRERIA','phone-brand');
    add('p',session?'Seu número · '+session.phone:'Modo local · entre em uma sala para conversar','phone-number');
    const grid=add('div','','app-grid');
    for(const [name,icon,label,color,destination] of [
      ['orders','▣','Pedidos','orders','orders'],['route','➤','GPS','route','route'],['bank','R$','Banco','bank',''],
      ['calls','☎','Telefone','calls',''],['messages','◉','Mensagens','messages',''],['social','✦','Social','social',''],
      ['near','♧','Por perto','near',''],['account','◈','Conta','account','account'],['multi','♧','Multiplayer','multi','']]){
      const item=document.createElement('button');item.className='app-icon';item.dataset.app=destination?'':name;if(destination)item.dataset.phoneDestination=destination;
      const glyph=document.createElement('span');glyph.className='app-glyph app-'+color;glyph.textContent=icon;
      const caption=document.createElement('span');caption.textContent=label;item.append(glyph,caption);grid.append(item);
    }
    return;
  }
  button('← Aplicativos','back','app-back');
  if(phoneApp==='bank'){
    add('h3','Banco');add('p','Saldo disponível','phone-muted');add('p',money(state.balance),'phone-fee');
    if(!session){add('p','Entre em uma sala multiplayer para transferir pelo número.','phone-muted');button('Entrar no multiplayer','multiplayer');return}
    add('p','Seu número · '+session.phone,'phone-muted');
    field('Transferir para o número','contact',contactNumber);
    field('Valor em reais','bankAmount',drafts.bankAmount);
    button('Transferir','transfer');
  }else if(!session){add('p','Entre em uma sala multiplayer para usar este aplicativo.','phone-muted');button('Entrar no multiplayer','multiplayer');return
  }else if(phoneApp==='calls'){
    add('h3','Ligações');add('p','Meu número · '+session.phone,'phone-muted');
    if(incomingCall){add('p','Chamada de '+incomingCall.from,'place');button('Atender','answer');button('Recusar','reject')}
    else if(activeCall){add('p',(activeCall.pc.connectionState==='connected'?'Em chamada com ':'Chamando ')+activeCall.to,'place');add('p',activeCall.pc.connectionState==='connected'?'Microfone ligado · áudio em tempo real':'Aguardando conexão de áudio…','phone-muted');button('Encerrar','hangup')}
    else{field('Ligar para','contact',contactNumber);button('Ligar','call')}
  }else if(phoneApp==='messages'){
    add('h3','Mensagens');add('p','Meu número · '+session.phone,'phone-muted');field('Conversa com o número','contact',contactNumber);
    const selected=socialMessages.filter(m=>['text','photo','audio','location'].includes(m.kind)&&(!contactNumber||m.phone===contactNumber||m.toPhone===contactNumber)).slice(-18);
    for(const message of selected)messageCard(content,message,add,session.id);
    field('Mensagem','text',drafts.text,'textarea');button('Enviar texto','send-text');
    const actions=add('div','','app-actions');
    for(const [label,action] of [['📷 Foto','photo'],['🎙 Áudio','audio'],['⌖ Local','location']]){const item=document.createElement('button');item.textContent=label;item.dataset.appAction=action;actions.append(item)}
    if(recording)add('p','Gravando áudio… toque novamente para enviar.','phone-muted');
  }else if(phoneApp==='social'){
    add('h3','Rede social');field('Publicação para a sala','post',drafts.post,'textarea');button('Publicar','post');
    for(const message of socialMessages.filter(m=>m.kind==='post').slice(-20).reverse())messageCard(content,message,add,session.id);
  }else if(phoneApp==='near'){
    add('h3','Chat de proximidade');add('p','Jogadores a até 35 m na mesma sala.','phone-muted');
    for(const message of socialMessages.filter(m=>m.kind==='near').slice(-16))messageCard(content,message,add,session.id);
    field('Falar por perto','near',drafts.near,'textarea');button('Enviar para quem está perto','send-near');
  }
}
function messageCard(content,message,add,myId){
  const card=add('div','','app-message'+(message.sender===myId?' mine':''));
  const meta=document.createElement('small');meta.textContent=(message.sender===myId?'Você':message.name+' · '+message.phone)+' · '+new Date(message.created).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});card.append(meta);
  if(message.kind==='photo'){const image=document.createElement('img');image.src=message.body;image.alt='Foto da cena enviada no jogo';card.append(image)}
  else if(message.kind==='audio'){const player=document.createElement('audio');player.controls=true;player.src=message.body;card.append(player)}
  else if(message.kind==='location'){
    const loc=JSON.parse(message.body),label=document.createElement('span');label.textContent='Localização · '+loc.x+', '+loc.z;card.append(label);
    if(loc.room===roomInfo()?.code){const b=document.createElement('button');b.textContent='Abrir no GPS';b.dataset.appAction='waypoint';b.dataset.messageId=message.id;card.append(b)}
  }else{const text=document.createElement('span');text.textContent=message.body;card.append(text)}
}
let socialSessionId='',remoteAudio;
async function refreshSocial(){
  const session=roomInfo();
  if(!session||socialBusy)return;
  if(socialSessionId!==session.id){socialSessionId=session.id;socialCursor=0;socialMessages=[];socialRevision++}
  socialBusy=true;
  try{
    const result=await pollSocial(socialCursor);
    for(const message of result.messages){
      socialCursor=message.id;
      if(message.kind.startsWith('call-'))await handleCallSignal(message);
      else{socialMessages.push(message);if(message.kind==='near'&&message.sender!==session.id)toast(message.name+': '+message.body)}
    }
    if(result.messages.length){socialMessages=socialMessages.slice(-100);socialRevision++;renderPhone()}
  }catch(error){if(error.status===401)toast('Sessão do telefone expirada.')}finally{socialBusy=false}
}
function closeCall(notify=true){
  if(!activeCall){incomingCall=null;return;}
  const {to,pc,stream}=activeCall;activeCall=null;
  pc.close();stream.getTracks().forEach(track=>track.stop());
  if(remoteAudio)remoteAudio.srcObject=null;
  if(notify)sendSocial('call-end','',to).catch(()=>{});
  socialRevision++;renderPhone();
}
async function makeCallPeer(to){
  if(!navigator.mediaDevices?.getUserMedia||!globalThis.RTCPeerConnection)throw new Error('Ligação de áudio indisponível neste navegador.');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
  const connection={to,pc,stream,ice:[],pendingIce:[],remoteReady:false,signaled:false};activeCall=connection;
  for(const track of stream.getTracks())pc.addTrack(track,stream);
  remoteAudio??=new Audio();remoteAudio.autoplay=true;
  pc.ontrack=event=>{remoteAudio.srcObject=event.streams[0];remoteAudio.play().catch(()=>{})};
  pc.onicecandidate=event=>{if(!event.candidate)return;const candidate=JSON.stringify(event.candidate);if(connection.signaled)sendSocial('call-ice',candidate,to).catch(()=>{});else connection.pendingIce.push(candidate)};
  pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState)&&activeCall===connection)closeCall(false);else{socialRevision++;renderPhone()}};
  return connection;
}
async function handleCallSignal(message){
  if(message.sender===roomInfo()?.id)return;
  if(message.kind==='call-offer'){
    if(activeCall||incomingCall){sendSocial('call-end','ocupado',message.phone).catch(()=>{});return}
    try{incomingCall={from:message.phone,offer:JSON.parse(message.body),ice:[]};phoneApp='calls';phoneTab='apps';$('#phone').classList.remove('collapsed');socialRevision++;renderPhone();toast('Ligação de '+message.phone)}catch{}
  }else if(message.kind==='call-answer'&&activeCall?.to===message.phone){
    try{await activeCall.pc.setRemoteDescription(JSON.parse(message.body));activeCall.remoteReady=true;for(const ice of activeCall.ice)await activeCall.pc.addIceCandidate(ice);activeCall.ice=[]}catch{closeCall(false)}
  }else if(message.kind==='call-ice'){
    try{const ice=JSON.parse(message.body);if(activeCall?.to===message.phone){if(activeCall.remoteReady)await activeCall.pc.addIceCandidate(ice);else activeCall.ice.push(ice)}else if(incomingCall?.from===message.phone)incomingCall.ice.push(ice)}catch{}
  }else if(message.kind==='call-end'){
    if(incomingCall?.from===message.phone)incomingCall=null;
    if(activeCall?.to===message.phone)closeCall(false);
    socialRevision++;renderPhone();
  }
}
async function appAction(action,id){
  try{
    const session=roomInfo();
    if(action==='back'){phoneTab='apps';phoneApp='home';socialRevision++;renderPhone();return}
    if(action==='multiplayer'){multiplayer();return}
    if(!session)throw new Error('Entre no multiplayer para usar este aplicativo.');
    if(action==='transfer'){
      const amount=Number(drafts.bankAmount.replace(',','.'));
      if(!/^\d{8}$/.test(contactNumber)||!Number.isFinite(amount)||amount<=0)throw new Error('Informe número e valor válidos.');
      toast(await execRoomAction('transfer',state,contactNumber,amount));drafts.bankAmount='';refresh();socialRevision++;
    }else if(action==='send-text'||action==='send-near'||action==='post'){
      const kind=action==='send-text'?'text':action==='send-near'?'near':'post';
      const value=drafts[kind].trim();if(!value)throw new Error('Escreva uma mensagem.');
      await sendSocial(kind,value,kind==='text'?contactNumber:'');drafts[kind]='';await refreshSocial();socialRevision++;
    }else if(action==='photo'){
      if(!/^\d{8}$/.test(contactNumber))throw new Error('Informe o número para enviar a foto.');
      draw(world,{...state,peers},performance.now());
      const shot=document.createElement('canvas'),ratio=Math.min(1,480/world.width);shot.width=Math.max(1,Math.round(world.width*ratio));shot.height=Math.max(1,Math.round(world.height*ratio));
      shot.getContext('2d').drawImage(world,0,0,shot.width,shot.height);
      const photo=shot.toDataURL('image/jpeg',.55);
      await sendSocial('photo',photo,contactNumber);toast('Foto da cena enviada sem HUD.');await refreshSocial();
    }else if(action==='location'){
      await sendSocial('location','',contactNumber);toast('Localização enviada.');await refreshSocial();
    }else if(action==='audio'){
      if(recording){recording.stop();return}
      if(!/^\d{8}$/.test(contactNumber))throw new Error('Informe o número para enviar o áudio.');
      if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)throw new Error('Gravação indisponível neste navegador.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[];
      const recorder=new MediaRecorder(stream);recording=recorder;
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
      recorder.onstop=async()=>{
        recording=null;stream.getTracks().forEach(track=>track.stop());
        try{
          const blob=new Blob(chunks,{type:recorder.mimeType.split(';')[0]||'audio/webm'});
          const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});
          await sendSocial('audio',data,contactNumber);toast('Áudio enviado.');await refreshSocial();
        }catch(error){toast(error.message)}socialRevision++;renderPhone();
      };
      recorder.start();setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},8000);socialRevision++;
    }else if(action==='call'){
      if(!/^\d{8}$/.test(contactNumber))throw new Error('Informe o número para ligar.');
      if(activeCall||incomingCall)throw new Error('Já existe uma ligação em andamento.');
      const connection=await makeCallPeer(contactNumber);
      try{const offer=await connection.pc.createOffer();await connection.pc.setLocalDescription(offer);await sendSocial('call-offer',JSON.stringify(connection.pc.localDescription),contactNumber);connection.signaled=true;for(const ice of connection.pendingIce)await sendSocial('call-ice',ice,contactNumber);connection.pendingIce=[];toast('Chamando '+contactNumber)}catch(error){closeCall(false);throw error}
      socialRevision++;
    }else if(action==='answer'){
      const incoming=incomingCall;if(!incoming)return;
      const connection=await makeCallPeer(incoming.from);
      try{await connection.pc.setRemoteDescription(incoming.offer);connection.remoteReady=true;for(const ice of incoming.ice)await connection.pc.addIceCandidate(ice);const answer=await connection.pc.createAnswer();await connection.pc.setLocalDescription(answer);await sendSocial('call-answer',JSON.stringify(connection.pc.localDescription),incoming.from);connection.signaled=true;for(const ice of connection.pendingIce)await sendSocial('call-ice',ice,incoming.from);connection.pendingIce=[];incomingCall=null;socialRevision++}catch(error){closeCall(false);throw error}
    }else if(action==='reject'){await sendSocial('call-end','recusada',incomingCall.from);incomingCall=null;socialRevision++}
    else if(action==='hangup')closeCall();
    else if(action==='waypoint'){
      const message=socialMessages.find(item=>item.id===id);if(!message)return;
      const location=JSON.parse(message.body);if(location.room!==session.code)throw new Error('Localização de outra sala.');
      state.target={x:location.x,z:location.z,label:'Localização de '+message.name,shared:true};phoneTab='route';save();refresh();socialRevision++;
    }
    renderPhone();
  }catch(error){toast(error.message)}
}
function character() {
  open('Personagem');
  const name=field('Nome',state.name);
  const skin=field('Tom de pele',state.skin||'#a7694a');
  const shirt=field('Camiseta',state.shirt||'#ef8e44');
  skin.type=shirt.type='color';
  button('Salvar personagem',()=>{
    state.name=name.value.trim().slice(0,32)||'Entregador';
    state.skin=skin.value;
    state.shirt=shirt.value;
    save();
    panel.close();
  });
}
function garage() {
  open('Garagem');
  element('p','Bicicleta usada · Veículo inicial');
  element('p','Distância percorrida no mundo: '+(state.distance/1000).toFixed(2)+' km');
  button('Sair de bicicleta',()=>{state.vehicle='bicycle';state.riding=true;enter()});
}
function worlds(){open('Meus mundos');for(const [id,s] of Object.entries(slots)){button(s.name+' · '+s.seed+' · '+money(s.balance),()=>{state=restore(s);slot=id;enter()});button('Excluir mundo de '+s.name,()=>{if(!confirm('Excluir este mundo e todo o progresso?'))return;delete slots[id];localStorage.setItem('nc.worlds',JSON.stringify(slots));if(id===slot){slot=crypto.randomUUID?.()||String(Date.now());state=fresh('aurora','Entregador')}worlds()})}
const name=field('Nome do personagem',''),seed=field('Seed do mundo','Vila Aurora');button('Criar mundo',()=>{slot='w'+Date.now();state=fresh(seed.value.trim()||'Vila Aurora',name.value.trim()||'Entregador');enter()});
button('Importar backup',()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const s=restore(await i.files[0].text());slot='w'+Date.now();state=s;enter()}catch{alert('Arquivo de mundo inválido.')}};i.click()})}
function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='na-correria-mundo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function map(canvas,scale,regional=false){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const chunkX=Math.floor(state.x/60),chunkZ=Math.floor(state.z/60),interior=regionAt(chunkX,chunkZ,state.seed)===3;
  const hub=nearestHub(chunkX,chunkZ),centerX=regional?0:interior?hub.x*60+30:state.x,centerZ=regional?0:interior?hub.z*60+30:state.z;
  if(regional)scale=(Math.min(w,h)-12)/(WORLD_HALF*2);
  if(interior&&!regional)scale=.46;
  const X=x=>w/2+(x-centerX)*scale,Y=z=>h/2-(z-centerZ)*scale;
  c.fillStyle=regional?'#75966a':interior?'#c7a866':'#82916f';c.fillRect(0,0,w,h);
  if(regional){
    if(referenceMap.complete&&referenceMap.naturalWidth){
      c.drawImage(referenceMap,0,0,w,h);
      const mapLeft=30,mapTop=24,mapSize=canvas.width===320?260:canvas.width-48;
      const mapX=x=>mapLeft+(x+WORLD_HALF)/(WORLD_HALF*2)*mapSize;
      const mapY=z=>mapTop+(z+WORLD_HALF)/(WORLD_HALF*2)*mapSize;
      c.save();c.beginPath();c.rect(mapLeft,mapTop,mapSize,mapSize);c.clip();
      if(state.target){c.strokeStyle='#d7ff43';c.lineWidth=canvas.width===320?2:4;c.lineCap='round';c.lineJoin='round';c.beginPath();route(state,state.target).forEach((point,index)=>index?c.lineTo(mapX(point.x),mapY(point.z)):c.moveTo(mapX(point.x),mapY(point.z)));c.stroke();c.fillStyle='#fd633f';c.beginPath();c.arc(mapX(state.target.x),mapY(state.target.z),canvas.width===320?4:7,0,Math.PI*2);c.fill()}
      for(const peer of peers){c.fillStyle='#4ee9ff';c.beginPath();c.arc(mapX(peer.x),mapY(peer.z),canvas.width===320?3:6,0,Math.PI*2);c.fill()}
      c.fillStyle='#fff';c.strokeStyle='#16221d';c.lineWidth=2;c.beginPath();c.arc(mapX(state.x),mapY(state.z),canvas.width===320?4:8,0,Math.PI*2);c.fill();c.stroke();c.restore();return;
    }
    const terrainStep=WORLD_HALF*2/32;
    for(let ix=0;ix<32;ix++)for(let iz=0;iz<32;iz++){
      const x=-WORLD_HALF+(ix+.5)*terrainStep,z=-WORLD_HALF+(iz+.5)*terrainStep,height=terrainHeight(state.seed,x,z);
      c.fillStyle=height>50?'#8a745d':height>30?'#78805d':height>12?'#6f9464':height>1?'#78a372':'#63958a';
      c.fillRect(X(x-terrainStep/2),Y(z+terrainStep/2),terrainStep*scale+1,terrainStep*scale+1);
    }
    c.strokeStyle='#4e9fae';c.lineWidth=3;
    for(const line of [-1,0,1]){c.beginPath();for(let z=-WORLD_HALF;z<=WORLD_HALF;z+=80){const x=riverCenter(1830+line*3600,z);z===-WORLD_HALF?c.moveTo(X(x),Y(z)):c.lineTo(X(x),Y(z))}c.stroke()}
    for(const line of [-1,0,1]){c.beginPath();for(let x=-WORLD_HALF;x<=WORLD_HALF;x+=80){const z=riverZCenter(x,1260+line*3000);x===-WORLD_HALF?c.moveTo(X(x),Y(z)):c.lineTo(X(x),Y(z))}c.stroke()}
    c.strokeStyle='#9db08b';c.lineWidth=.6;
    const cell=WORLD_HALF*2/MAP_GRID_SIZE;
    for(let n=0;n<=MAP_GRID_SIZE;n++){const at=-WORLD_HALF+n*cell;c.beginPath();c.moveTo(X(at),Y(-WORLD_HALF));c.lineTo(X(at),Y(WORLD_HALF));c.stroke();c.beginPath();c.moveTo(X(-WORLD_HALF),Y(at));c.lineTo(X(WORLD_HALF),Y(at));c.stroke()}
    c.strokeStyle='#343a38';c.lineWidth=7;c.lineCap='round';c.lineJoin='round';
    for(const road of REGIONAL_HIGHWAYS){c.beginPath();road.points.forEach((point,index)=>index?c.lineTo(X(point.x),Y(point.z)):c.moveTo(X(point.x),Y(point.z)));c.stroke()}
    for(const city of CITY_HUBS){const network=interiorRoadNetwork(state.seed,city.x,city.z);if(!network)continue;for(const road of network.roads){c.strokeStyle=road.kind==='highway'?'#3d4341':road.kind==='avenue'?'#545650':'#65645b';c.lineWidth=Math.max(1.1,road.width*2*scale);c.beginPath();road.points.forEach((point,index)=>index?c.lineTo(X(point.x),Y(point.z)):c.moveTo(X(point.x),Y(point.z)));c.stroke()}c.fillStyle='#fff5d6';c.font='bold 11px Segoe UI';c.textAlign='center';c.fillText(city.name,X(network.centerX),Y(network.centerZ)-12)}
    for(const poi of mapPois(state.seed)){c.fillStyle='#f4c13e';c.beginPath();c.arc(X(poi.x),Y(poi.z),2.4,0,Math.PI*2);c.fill()}
    if(state.target){c.strokeStyle='#dff35e';c.lineWidth=2;c.beginPath();route(state,state.target).forEach((point,index)=>index?c.lineTo(X(point.x),Y(point.z)):c.moveTo(X(point.x),Y(point.z)));c.stroke()}
    for(const peer of peers){c.fillStyle='#79ddff';c.fillRect(X(peer.x)-2,Y(peer.z)-2,4,4)}
    c.fillStyle='white';c.beginPath();c.arc(X(state.x),Y(state.z),3.2,0,Math.PI*2);c.fill();return;
  }
  c.strokeStyle='#4b4d48';c.lineWidth=16*scale;c.lineCap='round';c.lineJoin='round';
  const left=centerX-w/2/scale-60,right=centerX+w/2/scale+60,top=centerZ-h/2/scale-60,bottom=centerZ+h/2/scale+60;
  if(interior){
    const network=interiorRoadNetwork(state.seed,chunkX,chunkZ);
    c.strokeStyle='#8f7b58';c.lineWidth=.5;
    for(let n=-8;n<=8;n++){c.beginPath();c.moveTo(X(centerX+n*60),Y(network.bounds.top));c.lineTo(X(centerX+n*60),Y(network.bounds.bottom));c.stroke();c.beginPath();c.moveTo(X(network.bounds.left),Y(centerZ+n*60));c.lineTo(X(network.bounds.right),Y(centerZ+n*60));c.stroke()}
    for(const road of network.roads){c.strokeStyle=road.kind==='highway'?'#343a38':road.kind==='avenue'?'#4b4d48':'#5b5850';c.lineWidth=road.width*2*scale;c.beginPath();road.points.forEach((point,index)=>index?c.lineTo(X(point.x),Y(point.z)):c.moveTo(X(point.x),Y(point.z)));c.stroke()}
  }else{
    for(let x=Math.floor(left/60)*60;x<right;x+=60){c.beginPath();c.moveTo(X(x),Y(top));c.lineTo(X(x),Y(bottom));c.stroke()}
    for(let z=Math.floor(top/60)*60;z<bottom;z+=60){c.beginPath();c.moveTo(X(left),Y(z));c.lineTo(X(right),Y(z));c.stroke()}
  }
  if(interior){
    c.font='bold 8px Segoe UI';c.textAlign='center';c.textBaseline='top';
    for(const poi of interiorPoisAt(state.seed,chunkX,chunkZ)){
      const px=X(poi.x),py=Y(poi.z);c.fillStyle='#f3bd3f';c.beginPath();c.arc(px,py,7,0,Math.PI*2);c.fill();
      c.fillStyle='#25291f';c.fillText(poi.icon,px,py-4);c.fillStyle='#fff8dc';c.fillText(poi.label,px,py+9);
    }
  }
  if(state.target){c.strokeStyle='#deef60';c.lineWidth=3;c.beginPath();route(state,state.target).forEach((p,i)=>i?c.lineTo(X(p.x),Y(p.z)):c.moveTo(X(p.x),Y(p.z)));c.stroke();c.fillStyle='#ff975b';c.beginPath();c.arc(X(state.target.x),Y(state.target.z),5,0,7);c.fill()}
  for(const p of peers){c.fillStyle='#89e0fd';c.fillRect(X(p.x)-3,Y(p.z)-3,6,6)}
  c.save();c.translate(X(state.x),Y(state.z));c.rotate(state.angle);c.fillStyle='white';c.beginPath();c.moveTo(0,-8);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.closePath();c.fill();c.restore();
}
async function multiplayer(){open('Mundo público');if(roomInfo()){element('p','Todos os jogadores compartilham o mesmo mapa. Seu número: '+roomInfo().phone);for(const friend of peers){button('Transferir R$ 5 para '+friend.name,async()=>{try{alert(await execRoomAction('transfer',state,friend.id,5));refresh()}catch(err){alert(err.message)}})}button('Voltar para a cidade',enter);button('Sair do mundo',async()=>{closeCall(false);await leaveRoom();peers=[];refresh();panel.close()});return}const name=field('Seu nome',state.name);button('Entrar no mundo público',async()=>{try{const r=await joinRoom('PUBLICO',name.value);save();slot='sala-'+r.code+'-'+r.id;state=slots[slot]?restore(slots[slot]):fresh(r.seed,r.name);enter();toast('Mundo público · Nº '+r.phone)}catch(err){element('p',err.message)}})}
async function command(v){if(v!=='horn')beep();switch(v){
case 'play':try{if(localAccess)enter();else await enterPublic()}catch(error){toast(error.message)}break;case 'logout':if(!localAccess){try{if(roomInfo())await leaveRoom()}catch{}try{await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})}catch{}sessionStorage.removeItem('na-correria.room.v1');authenticated=false;accountName='';playing=false;peers=[];slot='inicial';state=fresh('aurora','Entregador');if(panel.open)panel.close();$('#hud').hidden=true;$('#menu').hidden=true;$('#login').hidden=false}break;case 'horn':horn();break;case 'hidephone':$('#phone').classList.add('collapsed');break;case 'phonehome':if($('#phone').classList.contains('collapsed'))togglePhone();else{phoneTab='apps';phoneApp='home';lastPhoneView='';renderPhone()}break;case 'worlds':worlds();break;case 'character':character();break;case 'garage':garage();break;case 'phone':togglePhone();break;case 'multi':multiplayer();break;
case 'map':phoneTab='route';renderPhone();break;case 'unused-map':open('Mapa da região');{const c=element('canvas','');c.className='map';c.width=c.height=430;map(c,1.6)}break;
case 'stats':open('Seu turno');element('p',state.name+' · '+state.seed);element('p','Saldo '+money(state.balance)+' · Receita '+money(state.earned));element('p',state.completed+' entregas · '+(state.distance/1000).toFixed(2)+' km · Avaliação '+state.reputation);element('p','Energia '+Math.round(state.energy)+'% · Saciedade '+Math.round(state.hunger)+'%');break;
case 'help':open('Como jogar');element('p','Abra o celular, aceite uma oferta e siga a linha no mapa. No ponto de coleta, pressione E ou toque em Agir. Repita no endereço de entrega para receber.');element('p','W/S aceleram e freiam. A/D ou as setas esquerda e direita viram a bicicleta. Arraste a cena para girar. Espaço pula e Ctrl agacha. F monta ou desmonta, Shift corre, V troca a câmera, M abre o mapa, Tab abre o celular e Esc pausa.');break;
case 'settings':open('Configurações');button(audible?'Desligar áudio':'Ligar áudio',()=>{$('#sound').click();command('settings')});button('Alternar câmera',()=>{toast(action(state,'camera'));save()});button('Exportar mundo',backup);break;
case 'pause':open('Turno pausado');button('Continuar',enter);button('Salvar e voltar ao início',async()=>{save();closeCall(false);if(roomInfo())await leaveRoom();peers=[];playing=false;panel.close();$('#menu').hidden=false;$('#hud').hidden=true;refresh()});button('Multiplayer',null,'multi');button('Configurações',null,'settings');button('Como jogar',null,'help');if(!localAccess)button('Sair da conta',null,'logout');break;
default:if(!playing)return;try{toast(roomInfo()&& !['ride','camera'].includes(v)?await execRoomAction(v,state):action(state,v))}catch(err){toast(err.message)}save();refresh();lastPhoneView='';renderPhone();if(panel.open)panel.close()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)command(b.dataset.do)});$('#close').onclick=()=>panel.close();$('#sound').onclick=()=>{audible=!audible;localStorage.setItem('nc.audio',audible?'on':'off');audioLabel();beep()};
document.addEventListener('click',e=>{const destination=e.target.closest('[data-phone-destination]');if(destination){phoneTab=destination.dataset.phoneDestination;phoneApp='home';lastPhoneView='';renderPhone();return}const app=e.target.closest('[data-app]');if(app){if(app.dataset.app==='multi'){multiplayer();return}phoneTab='apps';phoneApp=app.dataset.app;socialRevision++;renderPhone();return}const item=e.target.closest('[data-app-action]');if(item)appAction(item.dataset.appAction,Number(item.dataset.messageId))});
document.addEventListener('input',e=>{const key=e.target.dataset.appField;if(!key)return;if(key==='contact'){contactNumber=e.target.value.replace(/\D/g,'').slice(0,8);e.target.value=contactNumber}else drafts[key]=e.target.value});
const shortcuts={tab:'phone',m:'map',v:'camera',e:'interact',f:'ride',h:'horn',escape:'pause',i:'stats'};
onkeydown=e=>{if(!playing||panel.open||e.target.closest('input,textarea,[contenteditable]'))return;const k=e.key.toLowerCase();if(shortcuts[k]||['w','s','a','d','arrowleft','arrowright','shift',' ','control'].includes(k)){e.preventDefault();if(shortcuts[k]&&!e.repeat)command(shortcuts[k]);else keys.add(k)}};onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>{keys.clear();if(playing&&!panel.open)command('pause')};addEventListener('pagehide',()=>{if(playing)save();closeCall(false)});
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
const world=$('#world');let drag=null;world.onpointerdown=e=>{if(playing){drag=e.clientX;world.setPointerCapture(e.pointerId)}};world.onpointermove=e=>{if(drag!==null){state.angle+=(e.clientX-drag)*.009;drag=e.clientX}};world.onlostpointercapture=()=>drag=null;
function frame(t){const dt=Math.min(.08,(t-previous)/1000);previous=t;if(playing&&!panel.open){tick(state,{forward:Number(keys.has('w'))-Number(keys.has('s')),turn:Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),sprint:keys.has('shift'),jump:keys.has(' '),crouch:keys.has('control')},dt);if(t-lastSave>3000){save();lastSave=t}if(t-lastSync>240&&roomInfo()&&!syncing){lastSync=t;syncing=true;syncRoom(state).then(p=>peers=p).catch(()=>{}).finally(()=>syncing=false)}refresh();renderPhone()}
if(playing&&roomInfo()&&t-lastSocial>1400){lastSocial=t;refreshSocial()}
updateAudio();draw(world,playing?{...state,peers}:{...state,x:1,z:-7,angle:-.48,cameraYaw:.72+.08*Math.sin(t/14000),firstPerson:false,riding:true},t);requestAnimationFrame(frame)}
requestAnimationFrame(frame);checkLogin();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});





