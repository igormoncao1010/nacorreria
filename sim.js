import {trafficAt, signalAt, radarAt} from './traffic.js'
import {regionAt,REGION_NAMES,nearestHub,isWilderness,HUB_RADIUS,HUB_SPACING,CITY_HUBS,WORLD_HALF} from './regions.js'
import {PLACES,placeAt} from './places.js'
import {ruralAt,ruralRoadDistance,ruralRoadCurve} from './rural.js'
import {interiorRoadDistance,interiorRoute,snapToInteriorRoad} from './interior.js'
import {regionalHighwayDistance} from './regional.js'
const BLOCK = 60
const HALF_ROAD = 8
const RESTAURANTS = PLACES
const VEHICLES = {bicycle: {price:0,speed:8.8}, 'bicycle-pro': {price:650,speed:11}, motorcycle: {price:4500,speed:17}, car: {price:18000,speed:22}}
export function plateFor(seed,vehicle){return 'NC'+String(hash(seed+'|'+vehicle)%10000).padStart(4,'0')}
const STREETS = ['das Mangueiras', 'da Estação', 'do Ipê', 'das Palmeiras', 'do Mercado']
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const grid = value => Math.round(value / BLOCK) * BLOCK
const onStreet = (x, z, seed) => Math.abs(x)<WORLD_HALF-2&&Math.abs(z)<WORLD_HALF-2&&(ruralAt(seed,x,z) ? Math.min(ruralRoadDistance(x,z)-7.5,regionalHighwayDistance(x,z))<=1.4 : interiorRoadDistance(seed,x,z)<=1.4)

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
    if (onStreet(x, oldZ,state.seed)) state.x = x
    if (onStreet(state.x, z,state.seed)) state.z = z
    state.worldSeconds = (state.worldSeconds || 0) + step
    state.collisionCooldown = Math.max(0,(state.collisionCooldown || 0)-step)
    const traffic = trafficAt(state.seed,state.x,state.z,state.worldSeconds)
    const hitCar = traffic.cars.some(car => Math.abs(state.x-car.x)<(['bus','truck','firetruck','ambulance'].includes(car.kind)?2.25:1.8) && Math.abs(state.z-car.z)<(car.kind==='bus'?4.6:['truck','firetruck','ambulance'].includes(car.kind)?3.8:2.4))
    const hitWalker = traffic.pedestrians.some(person => Math.hypot(state.x-person.x,state.z-person.z)<1.05)
    if ((hitCar || hitWalker) && state.collisionCooldown===0) {
      state.x=oldX; state.z=oldZ; state.speed=0; state.collisionCooldown=2
      state.energy=Math.max(0,state.energy-(hitCar?12:5))
      state.notice=hitCar?'Colisão com veículo. Energia reduzida.':'Colisão com pedestre. Energia reduzida.'
      if(hitWalker && state.riding && ['motorcycle','car'].includes(state.vehicle)) state.policeAttention=Math.max(state.policeAttention,20)
    }
    if (state.riding && ['motorcycle','car'].includes(state.vehicle) && Math.abs(state.speed)>0.5 && !ruralAt(state.seed,state.x,state.z)) {
      const signal=signalAt(state.x,state.z,state.worldSeconds)
      const crossed=oldZ<signal.z-5 && state.z>=signal.z-5 && Math.abs(state.x-signal.x-3)<3
      if(crossed && !signal.verticalGreen) issueFine(state,45,'Avanço de sinal vermelho')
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
      return 'Veículo comprado e pronto para usar.'
    }
    case 'use-bicycle': case 'use-bicycle-pro': case 'use-motorcycle': case 'use-car': {
      const vehicle=verb.slice(4)
      if(!state.ownedVehicles.includes(vehicle))return 'Compre este veículo primeiro.'
      state.vehicle=vehicle;state.riding=true;state.speed=0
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
  if(ruralAt(state.seed,state.x,state.z)&&!onStreet(state.x,state.z,state.seed)){
    const roadX=Math.round(state.x/BLOCK)*BLOCK+ruralRoadCurve(state.z)
    const roadZ=Math.round(state.z/BLOCK)*BLOCK+ruralRoadCurve(state.x)
    if(Math.abs(state.x-roadX)<Math.abs(state.z-roadZ))state.x=roadX
    else state.z=roadZ
  }
  if(!ruralAt(state.seed,state.x,state.z)&&!onStreet(state.x,state.z,state.seed)){
    const migrated=snapToInteriorRoad(state.seed,state.x,state.z);state.x=migrated.x;state.z=migrated.z;state.angle=migrated.heading
  }
  if (['balance','distance','minutes','earned','expenses','completed','hunger','energy','reputation'].some(f => state[f]<0)
    || !Number.isInteger(state.completed) || state.hunger>100 || state.energy>100 || state.reputation>5 || !onStreet(state.x,state.z,state.seed)) invalid()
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
