import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, offer, tick, action, restore, route} from '../sim.js'
import {ruralHeight,ruralRoadDistance,ruralRoadHeight,ruralRoadCurve,surfaceHeight,riverCenter,terrainHeight,cityElevation,cityTerrainHeight} from '../rural.js'
import {regionAt,isWilderness,CITY_HUBS,WORLD_HALF} from '../regions.js'
import {interiorPoisAt,placeAt} from '../places.js'
import {interiorRoadDistance,snapToInteriorRoad} from '../interior.js'

test('a mesma seed e local reproduzem a oferta', () => {
  assert.deepEqual(offer(fresh('mundo','Ana')),offer(fresh('mundo','Bia')))
})

test('ofertas chegam a residências distantes e remuneram o percurso', () => {
  const shorter=fresh('bairros','Ana')
  const jobs=[]
  for(let i=0;i<80;i++){shorter.completed=i;jobs.push(offer(shorter))}
  const distance=job=>route(job.pickup,job.dropoff).slice(1).reduce((sum,p,index,points)=>sum+Math.hypot(p.x-(index?points[index-1].x:job.pickup.x),p.z-(index?points[index-1].z:job.pickup.z)),0)
  jobs.sort((a,b)=>distance(a)-distance(b))
  assert.ok(distance(jobs.at(-1))>distance(jobs[0])+300)
  assert.ok(jobs.at(-1).fee>jobs[0].fee)
  assert.ok(jobs.every(job=>/^(Casa|Apartamento) /.test(job.dropoff.label)))
  assert.ok(jobs.some(job=>/Cidade do Sol|Cidade de Cima/.test(job.dropoff.label)))
})

test('coleta e entrega exigem proximidade, pagam uma única vez e sobrevivem ao recarregamento', () => {
  let s = fresh('cidade','Bia')
  action(s,'accept')
  action(s,'interact')
  assert.equal(s.phase,'pickup')
  const original = JSON.stringify(s.order)
  action(s,'accept')
  assert.equal(JSON.stringify(s.order),original)
  s.x = s.target.x
  s.z = s.target.z
  action(s,'interact')
  s = restore(JSON.stringify(s))
  assert.equal(s.phase,'dropoff')
  const fee = s.order.fee
  s.x = s.target.x
  s.z = s.target.z
  action(s,'interact')
  action(s,'interact')
  assert.equal(s.balance,Math.round((100+fee)*100)/100)
  assert.equal(s.completed,1)
  assert.equal(s.target,null)
  assert.deepEqual(restore(s),s)
})

test('a bicicleta acompanha as ruas curvas sem atravessar os lotes', () => {
  const s = fresh()
  action(s,'ride')
  for (let i=0;i<240;i++) tick(s,{forward:1,turn:i>90&&i<150?.18:0},1/30)
  assert.ok(s.distance>10 && s.energy<100)
  assert.ok(interiorRoadDistance(s.seed,s.x,s.z)<=1.5)
  assert.equal(surfaceHeight(s.seed,s.x,s.z),cityTerrainHeight(s.seed,s.x,s.z)+.025)
})

test('mapa regional 16 por 16 mantém quatro cidades fixas e afastadas',()=>{
  assert.equal(CITY_HUBS.length,4)
  assert.equal(WORLD_HALF*2/480,16)
  assert.deepEqual(CITY_HUBS.map(city=>regionAt(city.x,city.z,'serra')),[5,0,4,3])
  for(let i=0;i<CITY_HUBS.length;i++)for(let j=i+1;j<CITY_HUBS.length;j++)assert.ok(Math.hypot(CITY_HUBS[i].x-CITY_HUBS[j].x,CITY_HUBS[i].z-CITY_HUBS[j].z)*60>2000)
})

test('Cidade do Sol tem pontos de interesse próprios e distribuídos',()=>{
  const points=interiorPoisAt('serra',-40,40)
  assert.ok(points.length>=9)
  assert.ok(points.some(point=>point.label.includes('Hospital')))
  assert.ok(points.some(point=>point.label.includes('Mercado')))
  assert.ok(new Set(points.map(point=>point.chunkX+','+point.chunkZ)).size===points.length)
  for(const point of points)assert.equal(placeAt('serra',point.chunkX,point.chunkZ),point.label)
})

test('ponte eleva a pista sobre o rio e veículos usam essa altura',()=>{
  const x=riverCenter(1830,0),z=3.2
  assert.ok(ruralHeight('serra',x,z)<-1)
  assert.ok(ruralRoadHeight('serra',x,z)>2)
  assert.equal(surfaceHeight('serra',x,z),ruralRoadHeight('serra',x,z))
})

test('mapa combina cidades em níveis diferentes, colinas altas e vales fluviais',()=>{
  const seed='relevo',levels=CITY_HUBS.map(city=>cityElevation(seed,city.x*60,city.z*60))
  assert.equal(new Set(levels).size,4)
  assert.ok(levels[CITY_HUBS.findIndex(city=>city.id==='cima')]>levels[CITY_HUBS.findIndex(city=>city.id==='aurora')])
  const samples=[]
  for(let x=-3600;x<=3600;x+=480)for(let z=-3600;z<=3600;z+=480)samples.push(terrainHeight(seed,x,z))
  assert.ok(Math.max(...samples)-Math.min(...samples)>55)
  const riverX=riverCenter(1800,600)
  assert.ok(terrainHeight(seed,riverX,600)<terrainHeight(seed,riverX+260,600))
})

test('rotas locais seguem a malha irregular das quatro cidades', () => {
  for(const city of CITY_HUBS){
    const seed='mapa',start=snapToInteriorRoad(seed,city.x*60,city.z*60),end=snapToInteriorRoad(seed,city.x*60+180,city.z*60+120)
    const points=route({...start,seed},end)
    assert.equal(points[0].x,start.x);assert.equal(points.at(-1).x,end.x)
    assert.ok(points.length>=3)
    for(const point of points.slice(1,-1))assert.ok(Math.abs(point.x)<WORLD_HALF&&Math.abs(point.z)<WORLD_HALF)
  }
})

test('salvamentos inválidos são rejeitados', () => {
  assert.throws(()=>restore('invalid'))
  assert.throws(()=>restore({...fresh(),balance:-2}))
  assert.throws(()=>restore({...fresh(),phase:'pickup'}))
  assert.throws(()=>restore({...fresh(),x:WORLD_HALF+100,z:0}))
})

test('salto, aterrissagem, agachamento e migração de aparência', () => {
  const s=fresh()
  tick(s,{jump:true},0.1)
  assert.ok(s.height>0 && s.verticalSpeed>0)
  tick(s,{jump:true},0.5)
  tick(s,{jump:true},0.5)
  assert.equal(s.height,0)
  tick(s,{crouch:true,forward:1,jump:true},0.5)
  assert.equal(s.crouching,true)
  assert.ok(s.speed<1.2 && s.height===0)
  s.shirt='#123abc'
  delete s.skin
  const restored=restore(s)
  assert.equal(restored.shirt,'#123abc')
  assert.equal(restored.skin,fresh().skin)
  assert.throws(()=>restore({...s,skin:'azul'}))
})

test('refeição custa saldo e sono avança o relógio na moradia', () => {
  const s=fresh()
  s.hunger=18
  action(s,'eat')
  assert.equal(s.balance,92)
  assert.equal(s.hunger,63)
  action(s,'rest')
  assert.equal(s.minutes,960)
})

test('celular compra veículos, leva à kitnet e permite salto de bicicleta', () => {
  const state=fresh('montanha','Lia')
  state.balance=6000
  assert.match(action(state,'buy-motorcycle'),/comprado/)
  assert.equal(state.balance,1500)
  assert.match(action(state,'use-motorcycle'),/selecionado/)
  assert.equal(state.vehicle,'motorcycle')
  action(state,'use-bicycle')
  tick(state,{jump:true},.1)
  assert.ok(state.height>0)
  state.height=0;state.verticalSpeed=0;state.riding=false
  assert.match(action(state,'home'),/GPS/)
  assert.equal(state.phase,'home')
  assert.equal(restore(state).phase,'home')
  assert.match(action(state,'interact'),/descansou/)
  assert.equal(state.phase,'idle')
})

test('entrega atravessa a serra até uma casa fora da montanha', () => {
  const state=fresh('serra','Lia')
  const job=offer(state)
  assert.notEqual(regionAt(Math.floor(job.dropoff.x/60),Math.floor(job.dropoff.z/60),state.seed),1)
  assert.match(job.dropoff.label,/^(Casa|Apartamento)/)
  assert.ok(route(job.pickup,job.dropoff).length>=2)
})

test('estrada rural curva, sobe no morro e permite avanço da bicicleta', () => {
  const state=fresh('serra','Lia')
  let best={rise:0,x:0,z:0}
  for(let i=-55;i<55;i+=3)for(let j=-55;j<53;j+=3){const x=i*60+ruralRoadCurve(j*60),z=j*60,rise=Math.abs(ruralHeight(state.seed,i*60+ruralRoadCurve(z+120),z+120)-ruralHeight(state.seed,x,z));if(regionAt(i,j,state.seed)===1&&regionAt(i,j+2,state.seed)===1&&rise>best.rise)best={rise,x,z}}
  assert.ok(best.rise>8)
  assert.ok(ruralRoadDistance(best.x,best.z)<.2)
  state.x=best.x;state.z=best.z;state.angle=0;state.riding=true
  tick(state,{forward:1},.5)
  assert.ok(state.z>best.z)
})
