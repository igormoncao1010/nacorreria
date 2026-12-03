import {signalAt, radarAt} from './traffic.js'
import {regionAt,REGION_NAMES,nearestHub,isWilderness,HUB_RADIUS,HUB_SPACING,CITY_HUBS,WORLD_HALF,landscapeAt,CITY_PLAZAS} from './regions.js'
import {PLACES,placeAt} from './places.js'
import {ruralAt,ruralRoadDistance,riverDistance} from './rural.js'
import {interiorRoadDistance,interiorRoute,interiorRoadNetwork,interiorJunctions,snapToInteriorRoad,centerUrbanLots} from './interior.js'
import {regionalHighwayDistance,REGIONAL_HIGHWAYS} from './regional.js'
const BLOCK = 60
const HALF_ROAD = 8
const RESTAURANTS = PLACES
const VEHICLES = {bicycle: {price:0,speed:8.8}, 'bicycle-pro': {price:650,speed:11}, motorcycle: {price:4500,speed:17}, car: {price:18000,speed:22}}
export function plateFor(seed,vehicle){return 'NC'+String(hash(seed+'|'+vehicle)%10000).padStart(4,'0')}
const STREETS = ['das Mangueiras', 'da Estação', 'do Ipê', 'das Palmeiras', 'do Mercado']
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const grid = value => Math.round(value / BLOCK) * BLOCK
const onStreet = (x, z, seed) => Math.abs(x)<WORLD_HALF-2&&Math.abs(z)<WORLD_HALF-2&&(ruralAt(seed,x,z) ? Math.min(ruralRoadDistance(x,z)-7.5,regionalHighwayDistance(x,z))<=1.4 : interiorRoadDistance(seed,x,z)<=1.4)
const inWorld=(x,z)=>Math.abs(x)<WORLD_HALF-2&&Math.abs(z)<WORLD_HALF-2
function onCarRoad(x,z,seed){return inWorld(x,z)&&(ruralAt(seed,x,z)?regionalHighwayDistance(x,z)<=1.4:interiorRoadDistance(seed,x,z)<=1.4)}
function seededHash(x,z,seed){let n=Math.imul(x^seed,1597334677)^Math.imul(z+seed,3812015801);n=Math.imul(n^(n>>>16),2246822507);return ((n^(n>>>13))>>>0)/4294967296}
function seedNumber(seed){let n=0;for(const c of String(seed))n=Math.imul(n,31)+c.charCodeAt(0)|0;return n}
const sceneryCache=new Map();
function sceneryAtChunk(seed,i,j){
  const key=`${seed}:${i}:${j}`;if(sceneryCache.has(key))return sceneryCache.get(key);
  const obstacles=[],numericSeed=seedNumber(seed),region=regionAt(i,j,seed),ox=i*BLOCK,oz=j*BLOCK;
  if(isWilderness(region)){
    const zone=landscapeAt(i,j,seed),count=zone==='mountains'?9:zone==='wetland'?16:['farmland','industrial','quarry','airport'].includes(zone)?5:30;
    for(let n=0;n<count;n+=4){
      const x=ox+9+seededHash(i*31+n,j*17,numericSeed)*45,z=oz+9+seededHash(i*13,j*41+n,numericSeed)*45;
      if(ruralRoadDistance(x,z)>=10&&riverDistance(x,z)>=14)obstacles.push({x,z,r:.92,label:'árvore'});
    }
    if(seededHash(i,j,numericSeed)>.72){const x=ox+6+seededHash(j,i,numericSeed)*48,z=oz+6+seededHash(i,j+4,numericSeed)*48;if(ruralRoadDistance(x,z)>12&&riverDistance(x,z)>16)obstacles.push({x,z,r:.65,label:'poste'})}
  }else if([0,3,4,5].includes(region)){
    const hub=nearestHub(i,j),plaza=CITY_PLAZAS.find(item=>item.city===hub.id&&i===hub.x+item.dx&&j===hub.z+item.dz);
    for(const point of interiorJunctions(seed,i,j)){
      const x=point.x+Math.cos(point.angle)*(point.width+2.5),z=point.z-Math.sin(point.angle)*(point.width+2.5);
      if(Math.floor(x/BLOCK)===i&&Math.floor(z/BLOCK)===j)obstacles.push({x,z,r:.65,label:'poste'});
    }
    if(plaza){for(const [dx,dz] of [[18,18],[42,42]])obstacles.push({x:ox+dx,z:oz+dz,r:1.05,label:'árvore'})}
    else if(region===5){for(const lot of centerUrbanLots(seed,i,j))obstacles.push({x:ox+lot.x,z:oz+lot.z,w:lot.width+1.2,d:lot.depth+1.2,label:lot.kind==='house'?'casa':'prédio'})}
    else for(let iz=0;iz<2;iz++)for(let ix=0;ix<2;ix++){
      const rnd=(a,b)=>seededHash(i*53+a,j*61+b,numericSeed),landmark=placeAt(seed,i,j).toUpperCase();
      if(['HOSPITAL','AEROPORTO','BOMBEIROS','DELEGACIA'].some(name=>landmark.includes(name))){obstacles.push({x:ox+30,z:oz+30,w:40,d:38,label:'prédio'});break}
      const id=ix+iz*2,x=ox+20+ix*20+(rnd(id,31)-.5)*9,z=oz+20+iz*20+(rnd(id,32)-.5)*8,w=10+rnd(id,1)*9,d=9+rnd(id,2)*10;
      if(interiorRoadDistance(seed,x,z)<Math.max(w,d)*.62+4||region===3&&id>1&&rnd(id,33)>.42||region===5&&id>1)continue;
      obstacles.push({x,z,w:w+1.1,d:d+1.1,label:'prédio'});
    }
  }
  sceneryCache.set(key,obstacles);if(sceneryCache.size>8192)sceneryCache.delete(sceneryCache.keys().next().value);return obstacles;
}
function blockedByScenery(seed,x,z){
  for(let j=Math.floor(z/BLOCK)-1;j<=Math.floor(z/BLOCK)+1;j++)for(let i=Math.floor(x/BLOCK)-1;i<=Math.floor(x/BLOCK)+1;i++){
    for(const obstacle of sceneryAtChunk(seed,i,j)){
      if(obstacle.r&&Math.hypot(x-obstacle.x,z-obstacle.z)<obstacle.r)return obstacle.label;
      if(obstacle.w&&Math.abs(x-obstacle.x)<obstacle.w/2&&Math.abs(z-obstacle.z)<obstacle.d/2)return obstacle.label;
    }
  }
  return '';
}
function nearestCarRoad(seed,x,z){
  const hub=nearestHub(x/BLOCK,z/BLOCK),cityDistance=Math.hypot(x/BLOCK-hub.x,z/BLOCK-hub.z);
  let lines=[];
  if(cityDistance<=HUB_RADIUS+3){const network=interiorRoadNetwork(seed,Math.floor(x/BLOCK),Math.floor(z/BLOCK));if(network)lines=network.roads}
  if(!lines.length)lines=REGIONAL_HIGHWAYS;
  let best={distance:Infinity,x:0,z:0,angle:0};
  for(const road of lines)for(let k=1;k<road.points.length;k++){
    const a=road.points[k-1],b=road.points[k],dx=b.x-a.x,dz=b.z-a.z,size=dx*dx+dz*dz,t=size?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/size)):0,px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(px-x,pz-z);
    if(d<best.distance&&inWorld(px,pz))best={distance:d,x:px,z:pz,angle:Math.atan2(dx,dz)};
  }
  return best;
}

function hash(key) {
  let value = 2166136261
  for (const character of String(key)) value = Math.imul(value ^ character.charCodeAt(0), 16777619)
  return value >>> 0
}

export function fresh(seed = 'primavera', name = 'Entregador') {
  const normalizedSeed=String(seed).trim().slice(0,80)||'primavera',spawn=snapToInteriorRoad(normalizedSeed,0,0)
  return {
    version: 1, seed: normalizedSeed,
    name: String(name).trim().slice(0, 32) || 'Entregador',
    x: spawn.x, z: spawn.z, angle: spawn.heading, speed: 0, riding: false, firstPerson: false,
    balance: 100, completed: 0, distance: 0, phase: 'idle', target: null,
    hunger: 100, thirst: 100, energy: 100, minutes: 480, earned: 0, expenses: 0,
    order: null, reputation: 0, skin: '#a66c48', shirt: '#c5e543',
    height: 0, verticalSpeed: 0, crouching: false, jumpHeld: false, steer: 0,
    worldSeconds: 0, collisionCooldown: 0, fines: 0, violations: 0,
    notice: '', policeAttention: 0, policeFineTime: -100,
    vehicle: 'bicycle', ownedVehicles: ['bicycle'], vehiclePlates: {}
  }
}

function roadCorners({x, z}) {
  const gx = grid(x), gz = grid(z)
  const vertical = Math.abs(x - gx) <= Math.abs(z - gz)
  const axis = vertical ? z : x
  return [Math.floor(axis / BLOCK), Math.ceil(axis / BLOCK)].map(i =>
    vertical ? {x: gx, z: i * BLOCK} : {x: i * BLOCK, z: gz})
}

const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z)
function nearestSettled(seed,cx,cz){
  if(!isWilderness(regionAt(cx,cz,seed)))return {x:cx,z:cz}
  const hub=nearestHub(cx,cz),dx=cx-hub.x,dz=cz-hub.z,length=Math.hypot(dx,dz)||1;
  const x=hub.x+Math.round(dx/length*(HUB_RADIUS-1)),z=hub.z+Math.round(dz/length*(HUB_RADIUS-1));
  return {x,z}
}

export function route(start, end) {
  if (!end) return []
  const cityPath=interiorRoute(start.seed||end.seed||'',start,end)
  if(cityPath)return cityPath
  const paths = []
  if (grid(start.x) === grid(end.x) && Math.max(Math.abs(start.x-grid(start.x)), Math.abs(end.x-grid(end.x))) <= HALF_ROAD)
    paths.push([start, {x: start.x, z: end.z}, end])
  if (grid(start.z) === grid(end.z) && Math.max(Math.abs(start.z-grid(start.z)), Math.abs(end.z-grid(end.z))) <= HALF_ROAD)
    paths.push([start, {x: end.x, z: start.z}, end])
  for (const a of roadCorners(start)) for (const b of roadCorners(end)) {
    paths.push([start, a, {x: b.x, z: a.z}, b, end])
  }
  const length = path => path.slice(1).reduce((total, point, i) => total + manhattan(path[i], point), 0)
  const shortest = paths.sort((a,b) => length(a) - length(b))[0]
  const points = shortest.filter((p,i) => !i || manhattan(p,shortest[i-1]) > 0)
  points[points.length - 1] = end
  return points
}

export function offer(state) {
  if (state.order) return state.order
  const gx = grid(state.x), gz = grid(state.z)
  const key = hash([state.seed, state.completed, gx, gz].join('|'))
  const collection=nearestSettled(state.seed,gx/BLOCK,gz/BLOCK)
  const restaurant = placeAt(state.seed,collection.x,collection.z)
  const pickup = {x: collection.x*BLOCK + 40, z: collection.z*BLOCK + 7, label: restaurant}
  const span=3+(key%12)
  const dropoff = {
    x: gx + (key & 32 ? BLOCK : -BLOCK)*span + 7,
    z: gz + (key & 64 ? BLOCK : -BLOCK)*(span+1) + 19,
    label: ''
  }
  if(state.completed%4===0){
    const far=CITY_HUBS[(key>>>9)%CITY_HUBS.length];
    dropoff.x=(far.x+2)*BLOCK+7;dropoff.z=(far.z+2)*BLOCK+19;
  }
  if(!ruralAt(state.seed,pickup.x,pickup.z))Object.assign(pickup,snapToInteriorRoad(state.seed,pickup.x,pickup.z))
  if(!ruralAt(state.seed,dropoff.x,dropoff.z))Object.assign(dropoff,snapToInteriorRoad(state.seed,dropoff.x,dropoff.z))
  if(ruralAt(state.seed,dropoff.x,dropoff.z)){
    const settled=nearestSettled(state.seed,Math.floor(dropoff.x/BLOCK),Math.floor(dropoff.z/BLOCK))
    dropoff.x=settled.x*BLOCK+7;dropoff.z=settled.z*BLOCK+19
  }
  const region=regionAt(Math.floor(dropoff.x/BLOCK),Math.floor(dropoff.z/BLOCK),state.seed)
  dropoff.label=(region===0 && (key&128) ? 'Apartamento ' + (1 + key%24) + ' · Bloco ' + String.fromCharCode(65 + key%3) : 'Casa ' + (10+key%200)) + ' · Rua '+STREETS[(key>>>8)%STREETS.length]+' · '+REGION_NAMES[region]
  const distance=route({...pickup,seed:state.seed},dropoff).slice(1).reduce((sum,point,index,points)=>sum+Math.hypot(point.x-(index?points[index-1].x:pickup.x),point.z-(index?points[index-1].z:pickup.z)),0)
  return {pickup, dropoff, fee: Math.round((12+distance*.045+(region===3||region===4?8:0))*100)/100, restaurant}
}

export function tick(state, input = {}, dt = 0) {
  if (!Number.isFinite(dt) || dt <= 0) return
  let remaining = Math.min(dt, 0.5)
  while (remaining > 0.000001) {
    const step = Math.min(remaining, 1/30)
    remaining -= step
    const forward = clamp(Number(input.forward) || 0, -1, 1)
    const turn = clamp(Number(input.turn) || 0, -1, 1)
    state.crouching = !!input.crouch && !state.riding && state.height === 0
    if (input.jump && !state.jumpHeld && (!state.riding || state.vehicle.startsWith('bicycle')) && !state.crouching && state.height===0) {
      state.verticalSpeed = 4.8
    }
    state.jumpHeld = !!input.jump
    if (state.height > 0 || state.verticalSpeed > 0) {
      state.height = Math.max(0,state.height + state.verticalSpeed*step - 4.905*step*step)
      state.verticalSpeed = state.height ? state.verticalSpeed - 9.81*step : 0
    }
    const running = input.sprint && state.energy > 2 && !state.crouching
    const maximum = state.riding ? VEHICLES[state.vehicle].speed : state.crouching ? 1.15 : running ? 4.7 : 2.6
    const desired = maximum * forward * (forward < 0 ? 0.55 : 1)
    const acceleration = state.riding ? 4.8 : 16
    state.speed += clamp(desired - state.speed, -acceleration * step, acceleration * step)
    state.steer += clamp(turn-state.steer,-step*4,step*4)
    state.angle = (state.angle + (state.riding ? state.steer*Math.min(1,Math.abs(state.speed)/2)*1.85 : turn*2.7) * step) % (2*Math.PI)
    const oldX = state.x, oldZ = state.z
    const x = oldX + Math.sin(state.angle) * state.speed * step
    const z = oldZ + Math.cos(state.angle) * state.speed * step
    const carMode=state.riding&&state.vehicle==='car';
    const canOccupy=(px,pz)=>inWorld(px,pz)&&(!carMode||onCarRoad(px,pz,state.seed))&&!blockedByScenery(state.seed,px,pz);
    const blockedX=!canOccupy(x,oldZ);if(!blockedX)state.x=x;
    const blockedZ=!canOccupy(state.x,z);if(!blockedZ)state.z=z;
    if((blockedX||blockedZ)&&state.collisionCooldown===0&&Math.abs(state.speed)>1){
      state.speed=0;state.collisionCooldown=1.1;
      const obstacle=blockedByScenery(state.seed,blockedX?x:state.x,blockedZ?z:state.z);
      if(obstacle)state.notice='O caminho está bloqueado por '+obstacle+'.';
    }
    state.worldSeconds = (state.worldSeconds || 0) + step
    state.collisionCooldown = Math.max(0,(state.collisionCooldown || 0)-step)
    if (state.riding && ['motorcycle','car'].includes(state.vehicle) && Math.abs(state.speed)>0.5 && !ruralAt(state.seed,state.x,state.z)) {
      const signal=signalAt(state.x,state.z,state.worldSeconds,state.seed)
      const beforeSignal=Math.hypot(oldX-signal.x,oldZ-signal.z),atSignal=Math.hypot(state.x-signal.x,state.z-signal.z)
      if(signal.valid&&beforeSignal>6&&atSignal<=6&&!signal.verticalGreen)issueFine(state,45,'Avanço de sinal vermelho')
      const radar=radarAt(state.x,state.z)
      if(oldZ<radar && state.z>=radar && Math.abs(state.x-grid(state.x)-3)<3 && state.speed>30/3.6) issueFine(state,30,'Excesso de velocidade no radar')
    }
    state.policeAttention=Math.max(0,state.policeAttention-step)
    if(state.policeAttention>0 && state.riding && ['motorcycle','car'].includes(state.vehicle) && state.collisionCooldown===0 && Math.abs(state.speed)>6 && state.worldSeconds-state.policeFineTime>17) {issueFine(state,25,'Direção perigosa observada pela polícia');state.policeFineTime=state.worldSeconds}
    const moved = Math.hypot(state.x-oldX, state.z-oldZ)
    if (moved < 0.0001 && Math.abs(state.speed) > 0.2) state.speed = 0
    state.distance += moved
    state.energy = clamp(state.energy - step * 0.018 - moved * (running ? 0.011 : 0.003), 0, 100)
    state.hunger = clamp(state.hunger - step * 0.008 - moved * 0.001, 0, 100)
    state.thirst = clamp(state.thirst - step * 0.013 - moved * 0.002, 0, 100)
    state.minutes += step / 2
  }
}

function issueFine(state, amount, reason) {
  state.balance=Math.max(0,Math.round((state.balance-amount)*100)/100)
  state.expenses=Math.round((state.expenses+amount)*100)/100
  state.fines=(state.fines||0)+amount
  state.violations=(state.violations||0)+1
  state.notice=reason+' · Multa de R$ '+amount+',00.'
  state.policeAttention=Math.max(state.policeAttention,8)
  state.policeFineTime=state.worldSeconds
}

export function action(state, verb) {
  switch (verb) {
    case 'accept':
      if (state.order) return 'Você já tem uma entrega em andamento.'
      state.order = offer(state)
      state.phase = 'pickup'
      state.target = state.order.pickup
      return 'Pedido aceito. Siga até ' + state.target.label + '.'
    case 'home':
      if(state.order)return 'Conclua sua entrega antes de ir dormir.'
      state.phase='home'
      state.target={...snapToInteriorRoad(state.seed,0,0),label:'Sua kitnet · Centro Novo'}
      return 'Rota para a kitnet marcada no GPS.'
    case 'interact':
      if (!state.target) return 'Abra o celular para encontrar uma entrega.'
      if (Math.hypot(state.x-state.target.x, state.z-state.target.z) > 6) return 'Chegue mais perto do ponto marcado.'
      if(state.phase==='home'){
        state.phase='idle';state.target=null
        return action(state,'rest')
      }
      if (state.phase === 'pickup') {
        state.phase = 'dropoff'
        state.target = state.order.dropoff
        return 'Pedido coletado. Siga até ' + state.target.label + '.'
      }
      {
        const fee = state.order.fee
        state.balance = Math.round((state.balance + fee)*100)/100
        state.earned = Math.round((state.earned + fee)*100)/100
        state.completed++
        state.reputation = 5
        state.phase = 'idle'
        state.target = state.order = null
        return 'Entrega concluída! Você recebeu ' + fee.toLocaleString('pt-BR', {style:'currency', currency:'BRL'}) + '.'
      }
    case 'ride':
      if (state.height > 0) return 'Aguarde a aterrissagem para montar.'
      state.riding = !state.riding
      state.crouching = false
      state.speed = 0
      if(state.riding&&state.vehicle==='car'&&!onCarRoad(state.x,state.z,state.seed)){const road=nearestCarRoad(state.seed,state.x,state.z);state.x=road.x;state.z=road.z;state.angle=road.angle}
      return state.riding ? 'Você entrou no veículo.' : 'Você saiu do veículo.'
    case 'buy-bicycle-pro': case 'buy-motorcycle': case 'buy-car': {
      const vehicle=verb.slice(4), price=VEHICLES[vehicle].price
      if(state.ownedVehicles.includes(vehicle))return 'Você já possui este veículo.'
      if(state.balance<price)return 'Saldo insuficiente.'
      state.balance=Math.round((state.balance-price)*100)/100
      state.expenses=Math.round((state.expenses+price)*100)/100
      state.ownedVehicles.push(vehicle)
      if(['motorcycle','car'].includes(vehicle))state.vehiclePlates[vehicle]=plateFor(state.seed,vehicle)
      state.vehicle=vehicle;state.riding=true;state.speed=0
      if(vehicle==='car'&&!onCarRoad(state.x,state.z,state.seed)){const road=nearestCarRoad(state.seed,state.x,state.z);state.x=road.x;state.z=road.z;state.angle=road.angle}
      return 'Veículo comprado e pronto para usar.'
    }
    case 'use-bicycle': case 'use-bicycle-pro': case 'use-motorcycle': case 'use-car': {
      const vehicle=verb.slice(4)
      if(!state.ownedVehicles.includes(vehicle))return 'Compre este veículo primeiro.'
      state.vehicle=vehicle;state.riding=true;state.speed=0
      if(vehicle==='car'&&!onCarRoad(state.x,state.z,state.seed)){const road=nearestCarRoad(state.seed,state.x,state.z);state.x=road.x;state.z=road.z;state.angle=road.angle}
      return 'Veículo selecionado.'
    }
    case 'camera':
      state.firstPerson = !state.firstPerson
      return state.firstPerson ? 'Câmera em primeira pessoa.' : 'Câmera em terceira pessoa.'
    case 'eat':
      if (state.hunger >= 99) return 'Você já está sem fome.'
      if (state.balance < 8) return 'Saldo insuficiente para o lanche.'
      state.balance = Math.round((state.balance - 8)*100)/100
      state.expenses += 8
      state.hunger = Math.min(100,state.hunger+45)
      return 'Lanche comprado por R$ 8,00.'
    case 'drink':
      if(state.thirst>=99)return 'Você já está hidratado.'
      if(state.balance<4)return 'Saldo insuficiente para a água.'
      state.balance=Math.round((state.balance-4)*100)/100
      state.expenses=Math.round((state.expenses+4)*100)/100
      state.thirst=Math.min(100,state.thirst+50)
      return 'Água comprada por R$ 4,00.'
    case 'rest':
      {const home=snapToInteriorRoad(state.seed,0,0);if (Math.hypot(state.x-home.x,state.z-home.z) > 8) return 'Volte à sua kitnet no ponto inicial para descansar.'}
      state.energy = 100
      state.thirst=Math.max(0,state.thirst-8)
      state.minutes += 480
      state.hunger = Math.max(0, state.hunger-12)
      state.speed = 0
      return 'Você descansou por oito horas.'
    default: return 'Ação indisponível.'
  }
}

export function restore(raw) {
  const value = typeof raw === 'string' ? JSON.parse(raw) : raw
  const invalid = () => { throw new Error('Salvamento inválido ou incompatível.') }
  if (!value || value.version !== 1 || typeof value.seed !== 'string' || typeof value.name !== 'string') invalid()
  const state = fresh(value.seed,value.name)
  for (const key of ['skin','shirt']) {
    if(value[key]===undefined) continue
    if(typeof value[key]!=='string' || !/^#[a-f0-9]{6}$/i.test(value[key])) invalid()
    state[key] = value[key]
  }
  for (const key of ['height','verticalSpeed']) {
    if(value[key]===undefined) continue
    if(!Number.isFinite(value[key]) || Math.abs(value[key])>10 || (key==='height' && value[key]<0)) invalid()
    state[key] = value[key]
  }
  if(value.thirst!==undefined){if(!Number.isFinite(value.thirst)||value.thirst<0||value.thirst>100)invalid();state.thirst=value.thirst}
  if(value.vehicle!==undefined){if(!Object.hasOwn(VEHICLES,value.vehicle))invalid();state.vehicle=value.vehicle}
  if(value.ownedVehicles!==undefined){if(!Array.isArray(value.ownedVehicles)||value.ownedVehicles.some(v=>!Object.hasOwn(VEHICLES,v)))invalid();state.ownedVehicles=[...new Set(value.ownedVehicles)];if(!state.ownedVehicles.includes(state.vehicle))invalid()}
  state.vehiclePlates=Object.fromEntries(state.ownedVehicles.filter(vehicle=>['motorcycle','car'].includes(vehicle)).map(vehicle=>[vehicle,plateFor(state.seed,vehicle)]))
  if(value.steer!==undefined){if(!Number.isFinite(value.steer)||Math.abs(value.steer)>1)invalid();state.steer=value.steer}
  for (const key of ['crouching','jumpHeld']) {
    if(value[key]===undefined) continue
    if(typeof value[key]!=='boolean') invalid()
    state[key] = value[key]
  }
  for (const key of ['worldSeconds','collisionCooldown','fines','violations','policeAttention','policeFineTime']) {
    if(value[key]===undefined) continue
    if(!Number.isFinite(value[key]) || Math.abs(value[key])>Number.MAX_SAFE_INTEGER) invalid()
    state[key]=value[key]
  }
  for (const field of ['x','z','angle','speed','balance','distance','hunger','energy','minutes','earned','expenses','completed','reputation']) {
    if (!Number.isFinite(value[field]) || Math.abs(value[field]) > Number.MAX_SAFE_INTEGER) invalid()
    state[field] = value[field]
  }
  if(!inWorld(state.x,state.z))invalid()
  if(state.vehicle==='car'&&!onCarRoad(state.x,state.z,state.seed)){const road=nearestCarRoad(state.seed,state.x,state.z);state.x=road.x;state.z=road.z;state.angle=road.angle}
  if (['balance','distance','minutes','earned','expenses','completed','hunger','energy','reputation'].some(f => state[f]<0)
    || !Number.isInteger(state.completed) || state.hunger>100 || state.energy>100 || state.reputation>5) invalid()
  for (const field of ['firstPerson','riding']) {
    if (typeof value[field] !== 'boolean') invalid()
    state[field] = value[field]
  }
  if (!['idle','home','pickup','dropoff'].includes(value.phase)) invalid()
  state.phase = value.phase
  if(state.phase==='home')state.target={...snapToInteriorRoad(state.seed,0,0),label:'Sua kitnet · Centro Novo'}
  if (state.phase === 'pickup' || state.phase === 'dropoff') {
    const order = value.order
    if (!order || !Number.isFinite(order.fee) || order.fee < 14.5 || order.fee > 500 || typeof order.restaurant!=='string' || order.restaurant.length>60) invalid()
    for (const point of [order.pickup,order.dropoff]) {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z) || !onStreet(point.x,point.z,state.seed) || typeof point.label !== 'string' || point.label.length > 100) invalid()
    }
    state.order = {restaurant: order.restaurant, fee: order.fee, pickup: {...order.pickup}, dropoff: {...order.dropoff}}
    for(const kind of ['pickup','dropoff']){
      const point=state.order[kind]
      if(!ruralAt(state.seed,point.x,point.z))continue
      const settled=nearestSettled(state.seed,Math.floor(point.x/BLOCK),Math.floor(point.z/BLOCK))
      point.x=settled.x*BLOCK+(kind==='pickup'?40:7)
      point.z=settled.z*BLOCK+(kind==='pickup'?7:19)
      const region=regionAt(settled.x,settled.z,state.seed)
      point.label=kind==='pickup'?placeAt(state.seed,settled.x,settled.z):'Casa · '+REGION_NAMES[region]
    }
    state.target = state.order[state.phase]
  }
  return state
}
