import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, offer, tick, action, restore, route} from '../sim.js'
import {ruralHeight,ruralRoadDistance,ruralRoadHeight,surfaceHeight,riverCenter} from '../rural.js'
import {regionAt,isWilderness} from '../regions.js'
import {interiorPoisAt,placeAt} from '../places.js'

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
  assert.ok(jobs.some(job=>/Interior do Sol|Morro da Vila/.test(job.dropoff.label)))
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

test('a bicicleta sobe na calçada sem atravessar os lotes', () => {
  const s = fresh()
  action(s,'ride')
  for (let i=0;i<75;i++) tick(s,{forward:1},1/30)
  assert.ok(s.z>10)
  s.angle = Math.PI/2
  for (let i=0;i<300;i++) tick(s,{forward:1},1/30)
  assert.ok(s.x<=10.8 && s.x>10.6)
  assert.equal(surfaceHeight(s.seed,s.x,s.z),.26)
  assert.ok(s.distance>20 && s.energy<100)
})

test('cidades têm corredores rurais de mais de dois quilômetros',()=>{
  let nearest=Infinity
  for(let a=-8;a<=8;a++)for(let b=52;b<=68;b++)if(!isWilderness(regionAt(a,0,'serra'))&&!isWilderness(regionAt(b,0,'serra')))nearest=Math.min(nearest,(b-a)*60)
  assert.ok(nearest>=2000)
  assert.equal(regionAt(60,0,'serra'),3)
})

test('Interior do Sol tem pontos de interesse próprios e distribuídos',()=>{
  const points=interiorPoisAt('serra',60,0)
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

test('rotas conectam pontos alcançáveis em 200 regiões positivas e negativas', () => {
  for(let i=-100;i<100;i++) {
    const s = fresh(i)
    s.x=i*60
    s.z=-i*60+11
    const {pickup,dropoff} = offer(s)
    for(const [a,b] of [[s,pickup],[pickup,dropoff]]) {
      const points = route(a,b)
      assert.equal(points[0],a)
      assert.equal(points.at(-1),b)
      for(let k=1;k<points.length;k++) {
        const p=points[k-1],q=points[k]
        for(let j=0;j<=32;j++) {
          const x=p.x+(q.x-p.x)*j/32,z=p.z+(q.z-p.z)*j/32
          assert.ok(Math.min(Math.abs(x-Math.round(x/60)*60),Math.abs(z-Math.round(z/60)*60))<=8)
        }
      }
    }
  }
})

test('salvamentos inválidos são rejeitados', () => {
  assert.throws(()=>restore('invalid'))
  assert.throws(()=>restore({...fresh(),balance:-2}))
  assert.throws(()=>restore({...fresh(),phase:'pickup'}))
  assert.throws(()=>restore({...fresh(),x:20,z:20}))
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
  const job=offer(state)
  let x=0,z=0
  outer:for(let i=-24;i<=24;i++)for(let j=-24;j<=24;j++)if(regionAt(i,j,state.seed)===1){x=i*60;z=j*60;break outer}
  assert.ok(x||z)
  assert.ok(ruralHeight(state.seed,x,z+30)>ruralHeight(state.seed,x,z)+5)
  assert.ok(ruralRoadDistance(x+3.2,z+30)<.2)
  state.x=x+3.2;state.z=z+30;state.angle=0;state.riding=true
  tick(state,{forward:1},.5)
  assert.ok(state.z>z+30)
})
