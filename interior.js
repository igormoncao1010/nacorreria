import {nearestHub,regionAt} from './regions.js';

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
