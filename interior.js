import {nearestHub,regionAt,CITY_PLAZAS,CITY_HUBS} from './regions.js';
import {placeAt,PLACES} from './places.js';

const BLOCK=60,HALF=480;
const definitions=[
  {kind:'highway',width:13,points:[[-530,168],[-420,150],[-305,122],[-190,112],[-70,126],[55,152],[185,160],[315,142],[435,105],[530,72]]},
  {kind:'highway',width:13,points:[[72,-530],[58,-410],[72,-295],[104,-175],[118,-52],[102,74],[70,195],[52,320],[61,430],[88,530]]},
  {kind:'avenue',width:10,points:[[-438,-292],[-330,-245],[-220,-228],[-112,-246],[-8,-292],[88,-345],[186,-370],[302,-354],[414,-302]]},
  {kind:'avenue',width:10,points:[[-430,330],[-320,286],[-206,278],[-104,312],[-12,365],[92,392],[205,376],[318,320],[425,238]]},
  {kind:'avenue',width:10,points:[[-380,-430],[-354,-320],[-370,-208],[-338,-92],[-276,8],[-258,116],[-282,226],[-342,330],[-372,430]]},
  {kind:'avenue',width:10,points:[[352,-430],[320,-318],[334,-202],[382,-96],[398,20],[370,126],[318,220],[292,330],[314,430]]},
  {kind:'street',width:7,points:[[-330,-245],[-290,-150],[-218,-83],[-125,-55],[-36,-72],[55,-118],[104,-175]]},
  {kind:'street',width:7,points:[[-338,-92],[-242,-112],[-148,-104],[-36,-72],[40,-18],[118,-52]]},
  {kind:'street',width:7,points:[[-276,8],[-180,28],[-82,22],[40,-18],[126,-5],[222,38],[318,104],[370,126]]},
  {kind:'street',width:7,points:[[-258,116],[-166,104],[-78,125],[-8,185],[52,250],[92,392]]},
  {kind:'street',width:7,points:[[-282,226],[-202,196],[-112,205],[-24,252],[52,320],[92,392]]},
  {kind:'street',width:7,points:[[104,-175],[196,-210],[274,-194],[334,-202]]},
  {kind:'street',width:7,points:[[118,-52],[206,-92],[296,-74],[382,-96]]},
  {kind:'street',width:7,points:[[126,-5],[188,82],[250,126],[318,104]]},
  {kind:'street',width:7,points:[[52,250],[140,246],[224,220],[318,220]]},
  {kind:'street',width:7,points:[[-220,-228],[-175,-326],[-112,-390]]},
  {kind:'street',width:7,points:[[-148,-104],[-185,-164],[-228,-180]]},
  {kind:'street',width:7,points:[[-180,28],[-212,82],[-226,146]]},
  {kind:'street',width:7,points:[[-166,104],[-122,48],[-72,58]]},
  {kind:'street',width:7,points:[[-202,196],[-168,262],[-110,286]]},
  {kind:'street',width:7,points:[[-104,312],[-62,276],[-18,284]]},
  {kind:'street',width:7,points:[[196,-210],[226,-284],[282,-306]]},
  {kind:'street',width:7,points:[[206,-92],[248,-142],[302,-144]]},
  {kind:'street',width:7,points:[[188,82],[220,22],[276,4]]},
  {kind:'street',width:7,points:[[250,126],[242,176],[210,194]]},
  {kind:'street',width:7,points:[[140,246],[166,304],[218,326]]},
  {kind:'street',width:7,points:[[224,220],[276,266],[292,330]]}
];
// Centro Novo uses compact urban blocks inspired by the supplied references:
// connected avenues, local streets and a few short service streets.
const centerDefinitions=[];
for(let index=-3;index<=3;index++){
  const offset=index*120,arterial=index===0||Math.abs(index)===2,width=arterial?10:6.6;
  const points=[-420,-315,-210,-105,0,105,210,315,420].map((x,step)=>[
    x,
    offset+(index===-1&&step>5?12:index===2&&step<2?-10:0)+(step===4?(index%2?5:-5):0)
  ]);
  centerDefinitions.push({kind:arterial?'avenue':'street',width,points});
}
for(let index=-3;index<=3;index++){
  const offset=index*120,arterial=index===0||Math.abs(index)===2,width=arterial?10:6.6;
  const points=[-420,-315,-210,-105,0,105,210,315,420].map((z,step)=>[
    offset+(index===-2&&step>5?-11:index===1&&step<2?9:0)+(step===4?(index%2?4:-4):0),
    z
  ]);
  centerDefinitions.push({kind:arterial?'avenue':'street',width,points});
}
centerDefinitions.push(
  {kind:'street',width:6.2,points:[[-420,-55],[-348,-70],[-300,-62]]},
  {kind:'street',width:6.2,points:[[420,68],[350,78],[300,66]]},
  {kind:'avenue',width:8,points:[[-405,390],[-318,325],[-238,266],[-172,185]]},
  {kind:'avenue',width:8,points:[[405,-390],[318,-325],[238,-266],[172,-185]]}
);
const junctionsByCity=new Map();
const urbanPlans=new Map();

const split=(road,centerX,centerZ)=>{
  const segments=[];
  for(let i=1;i<road.points.length;i++){
    const [ax,az]=road.points[i-1],[bx,bz]=road.points[i],length=Math.hypot(bx-ax,bz-az),parts=Math.ceil(length/42);
    for(let part=0;part<parts;part++){
      const t=part/parts,u=(part+1)/parts;
      segments.push({kind:road.kind,width:road.width,ax:centerX+ax+(bx-ax)*t,az:centerZ+az+(bz-az)*t,bx:centerX+ax+(bx-ax)*u,bz:centerZ+az+(bz-az)*u});
    }
  }
  return segments;
};

export function interiorRoadNetwork(seed,chunkX,chunkZ){
  const hub=nearestHub(chunkX,chunkZ);
  if(regionAt(chunkX,chunkZ,seed)!==hub.region)return null;
  const centerX=hub.x*BLOCK+30,centerZ=hub.z*BLOCK+30;
  const scale=hub.scale||1,cos=Math.cos(hub.rotation||0),sin=Math.sin(hub.rotation||0);
  const point=([x,z])=>({x:centerX+(x*cos-z*sin)*scale,z:centerZ+(x*sin+z*cos)*scale});
  const selectedDefinitions=hub.id==='centro'?centerDefinitions:definitions;
  const roads=selectedDefinitions.map(road=>({...road,width:road.width*scale,points:road.points.map(point)}));
  const segments=[];
  for(const road of roads)for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],length=Math.hypot(b.x-a.x,b.z-a.z),parts=Math.ceil(length/42);
    for(let part=0;part<parts;part++){const t=part/parts,u=(part+1)/parts;segments.push({kind:road.kind,width:road.width,ax:a.x+(b.x-a.x)*t,az:a.z+(b.z-a.z)*t,bx:a.x+(b.x-a.x)*u,bz:a.z+(b.z-a.z)*u})}
  }
  const half=HALF*scale;
  return {hub,centerX,centerZ,size:16,bounds:{left:centerX-half,right:centerX+half,top:centerZ-half,bottom:centerZ+half},roads,segments};
}

export function interiorJunctions(seed,chunkX,chunkZ){
  const network=interiorRoadNetwork(seed,chunkX,chunkZ);if(!network)return [];
  const key=`${seed}:${network.hub.id}`;if(junctionsByCity.has(key))return junctionsByCity.get(key);
  const result=[];
  for(let r=0;r<network.roads.length;r++)for(let q=r+1;q<network.roads.length;q++){
    const roadA=network.roads[r],roadB=network.roads[q];
    for(let i=1;i<roadA.points.length;i++)for(let j=1;j<roadB.points.length;j++){
      const a=roadA.points[i-1],b=roadA.points[i],c=roadB.points[j-1],d=roadB.points[j],rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;
      if(Math.abs(den)<.001)continue;
      const qx=c.x-a.x,qz=c.z-a.z,t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;
      if(t<0||t>1||u<0||u>1)continue;
      const point={x:a.x+t*rx,z:a.z+t*rz,angle:Math.atan2(rx,rz),crossAngle:Math.atan2(sx,sz),width:Math.max(roadA.width,roadB.width),widthA:roadA.width,widthB:roadB.width};
      if(result.some(other=>Math.hypot(point.x-other.x,point.z-other.z)<18))continue;
      result.push(point);
    }
  }
  junctionsByCity.set(key,result);return result;
}

function segmentDistance(x,z,{ax,az,bx,bz}){
  const dx=bx-ax,dz=bz-az,length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/length)):0;
  return Math.hypot(x-(ax+dx*t),z-(az+dz*t));
}

export function interiorRoadDistance(seed,x,z){
  const network=interiorRoadNetwork(seed,Math.floor(x/BLOCK),Math.floor(z/BLOCK));
  if(!network)return Infinity;
  return network.segments.reduce((best,segment)=>Math.min(best,segmentDistance(x,z,segment)-segment.width),Infinity);
}

export function interiorSegmentsAt(seed,chunkX,chunkZ){
  const network=interiorRoadNetwork(seed,chunkX,chunkZ);
  if(!network)return [];
  return network.segments.filter(segment=>Math.floor(((segment.ax+segment.bx)/2)/BLOCK)===chunkX&&Math.floor(((segment.az+segment.bz)/2)/BLOCK)===chunkZ);
}

export function snapToInteriorRoad(seed,x,z){
  const network=interiorRoadNetwork(seed,Math.floor(x/BLOCK),Math.floor(z/BLOCK));
  if(!network)return {x,z};
  let nearest={x,z,distance:Infinity,heading:0};
  for(const segment of network.segments){
    const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((x-segment.ax)*dx+(z-segment.az)*dz)/length)):0;
    const px=segment.ax+dx*t,pz=segment.az+dz*t,distance=Math.hypot(x-px,z-pz);
    if(distance<nearest.distance)nearest={x:px,z:pz,distance,heading:Math.atan2(dx,dz)};
  }
  return {x:nearest.x,z:nearest.z,heading:nearest.heading};
}

export function interiorRoute(seed,start,end){
  const a=interiorRoadNetwork(seed,Math.floor(start.x/BLOCK),Math.floor(start.z/BLOCK));
  const b=interiorRoadNetwork(seed,Math.floor(end.x/BLOCK),Math.floor(end.z/BLOCK));
  if(!a||!b||a.hub.id!==b.hub.id)return null;
  const nodes=[],edges=new Map(),key=point=>`${point.x.toFixed(2)},${point.z.toFixed(2)}`;
  const add=(point)=>{const id=key(point);if(!edges.has(id)){edges.set(id,[]);nodes.push({...point,id})}return id};
  for(const road of a.roads)for(let i=1;i<road.points.length;i++){
    const p=road.points[i-1],q=road.points[i],pId=add(p),qId=add(q),cost=Math.hypot(q.x-p.x,q.z-p.z);
    edges.get(pId).push([qId,cost]);edges.get(qId).push([pId,cost]);
  }
  const closest=point=>nodes.reduce((best,node)=>Math.hypot(point.x-node.x,point.z-node.z)<best.distance?{id:node.id,distance:Math.hypot(point.x-node.x,point.z-node.z)}:best,{id:nodes[0].id,distance:Infinity}).id;
  const source=closest(start),target=closest(end),distance=new Map([[source,0]]),previous=new Map(),open=new Set([source]);
  while(open.size){let current=[...open].reduce((best,id)=>(distance.get(id)??Infinity)<(distance.get(best)??Infinity)?id:best);open.delete(current);if(current===target)break;for(const [next,cost] of edges.get(current)){const total=distance.get(current)+cost;if(total<(distance.get(next)??Infinity)){distance.set(next,total);previous.set(next,current);open.add(next)}}}
  if(!distance.has(target))return null;
  const ids=[];for(let at=target;at;at=previous.get(at)){ids.push(at);if(at===source)break}ids.reverse();
  const byId=new Map(nodes.map(node=>[node.id,node]));return [start,...ids.map(id=>({x:byId.get(id).x,z:byId.get(id).z})),end];
}

function planHash(x,z,seed){let n=Math.imul(x^seed,1597334677)^Math.imul(z+seed,3812015801);n=Math.imul(n^(n>>>16),2246822507);return ((n^(n>>>13))>>>0)/4294967296}
function centerUrbanPlan(seed){
  const key=String(seed);if(urbanPlans.has(key))return urbanPlans.get(key);
  let numericSeed=0;for(const character of key)numericSeed=Math.imul(numericSeed,31)+character.charCodeAt(0)|0;
  const plan=new Map(),campus=['HOSPITAL','AEROPORTO','BOMBEIROS','DELEGACIA','ESTÁDIO','ESTADIO'];
  const positions=[8,22,38,52];
  const quotas={centro:{homes:300,buildings:148},aurora:{homes:150,buildings:300},cima:{homes:275,buildings:70},sol:{homes:275,buildings:70}};
  for(const hub of CITY_HUBS){
    const candidates=[];
    for(let j=hub.z-8;j<=hub.z+8;j++)for(let i=hub.x-8;i<=hub.x+8;i++){
      if(regionAt(i,j,seed)!==hub.region||nearestHub(i,j).id!==hub.id||CITY_PLAZAS.some(plaza=>plaza.city===hub.id&&plaza.dx===i-hub.x&&plaza.dz===j-hub.z))continue;
      const label=placeAt(seed,i,j),upper=label.toUpperCase();
      if(campus.some(name=>upper.includes(name)))continue;
      const poi=!PLACES.includes(label);
      for(let iz=0;iz<positions.length;iz++)for(let ix=0;ix<positions.length;ix++){
        const id=ix+iz*positions.length,rnd=(a,b)=>planHash(i*53+a,j*61+b,numericSeed);
        const x=positions[ix]+(rnd(id,31)-.5)*.7,z=positions[iz]+(rnd(id,32)-.5)*.7;
        const width=10.8+rnd(id,1)*1.4,depth=10.8+rnd(id,2)*1.4;
        if(interiorRoadDistance(seed,i*60+x,j*60+z)<Math.max(width,depth)*.62+4)continue;
        if([[9.5,30],[30,9.5],[50.5,30],[30,50.5]].some(([tx,tz])=>Math.hypot(x-tx,z-tz)<8))continue;
        const radius=Math.hypot((i-hub.x)*60+x-30,(j-hub.z)*60+z-30)/(hub.scale||1);
        const cluster=`Conjunto_${Math.floor((i-hub.x+8)/3)+1}_${Math.floor((j-hub.z+8)/3)+1}`;
        candidates.push({chunkX:i,chunkZ:j,id,x,z,width,depth,radius,label:poi?label:'',rank:rnd(id,47),cluster,city:hub.id});
      }
    }
    const quota=quotas[hub.id],siteKey=lot=>`${lot.chunkX}:${lot.chunkZ}:${lot.id}`;
    const business=[],used=new Set(),labeledChunks=new Set();
    const takeBusiness=lot=>{const key=siteKey(lot);if(used.has(key))return;used.add(key);business.push(lot)};
    for(const lot of candidates.filter(item=>item.label).sort((a,b)=>a.radius-b.radius||a.rank-b.rank)){
      const chunk=`${lot.chunkX}:${lot.chunkZ}`;if(labeledChunks.has(chunk))continue;labeledChunks.add(chunk);takeBusiness(lot);
    }
    for(const lot of [...candidates].sort((a,b)=>a.radius-b.radius||a.rank-b.rank)){if(business.length>=quota.buildings)break;takeBusiness(lot)}
    const homes=[...candidates].sort((a,b)=>b.radius-a.radius||a.rank-b.rank).filter(lot=>!used.has(siteKey(lot))).slice(0,quota.homes);
    for(const lot of business){const chunk=`${lot.chunkX}:${lot.chunkZ}`;if(!plan.has(chunk))plan.set(chunk,[]);plan.get(chunk).push({...lot,kind:'building'})}
    for(const lot of homes){const chunk=`${lot.chunkX}:${lot.chunkZ}`;if(!plan.has(chunk))plan.set(chunk,[]);plan.get(chunk).push({...lot,kind:'house'})}
  }
  urbanPlans.set(key,plan);if(urbanPlans.size>8)urbanPlans.delete(urbanPlans.keys().next().value);return plan;
}
export function centerUrbanLots(seed,chunkX,chunkZ){
  if(!['centro','aurora','cima','sol'].includes(nearestHub(chunkX,chunkZ).id))return [];
  return centerUrbanPlan(seed).get(`${chunkX}:${chunkZ}`)||[];
}
