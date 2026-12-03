import {CITY_HUBS} from './regions.js';
import {interiorRoadNetwork} from './interior.js';

const BLOCK=60;
// The authored points use the same 16x16 reference grid as the actual world.
const p=(gx,gz)=>({x:(gx-8)*480,z:(gz-8)*480});
const line=(id,width,points)=>({id,width,points:points.map(([x,z])=>p(x,z))});
export const REGIONAL_HIGHWAYS=[
  line('br-116-central',14,[[11.2,-.2],[10.9,.7],[10.2,1.2],[9.4,1.8],[8.7,2.7],[8.2,3.8],[8,5.5],[7.7,6.3],[6.8,6.8],[5.9,7.4],[5.8,8.2],[6.3,9.1],[7.2,9.8],[8.1,10.4],[8.1,12.1],[8,14],[8.3,16.2]]),
  line('anel-centro-oeste',11,[[0,9.5],[.8,9.2],[1.5,8.6],[2.4,8.2],[3.6,8],[4.7,7.4],[5.8,7.4]]),
  line('anel-centro-leste',11,[[8.1,7.5],[9.2,7.5],[10.1,7.9],[11.3,8],[12.7,8.1],[14.2,8.5],[16,8.6]]),
  line('br-116-sul',13,[[-.2,14.6],[.7,14.2],[1.5,13.8],[2.4,13.3],[3.7,13.2],[4.8,13.5],[5.8,14],[6.7,14.5],[8,14.4],[9.2,14.2],[10.4,14.3],[11.5,14.1],[12.4,13.5],[13.2,12.7],[14.3,12.5],[15.1,13.2],[16.1,13.6]]),
  line('acesso-cidade-de-cima',9,[[1.1,5.8],[1.5,5],[1.4,4.1],[2,3.7],[2.9,3.5],[3.6,2.9],[3.5,2.2],[2.9,1.7],[2.4,2.3],[2.7,3.1],[3.7,3.4],[4.6,3.1],[5.2,2.5],[5.5,1.6],[5,1]]),
  line('ligacao-serra-centro',9,[[3.5,5.9],[4.5,6.2],[5.2,6.8],[5.9,7.4],[6.4,8.7],[7.2,9.8],[8.1,10.4]]),
  line('contorno-aurora',9,[[10.5,-.2],[10.2,.8],[10.5,1.8],[11.4,2.6],[12.4,3.2],[13.5,3.4],[14.5,3.2],[15.4,2.7],[16.1,2.4]]),
  line('ligacao-aurora-centro',10,[[13,1.8],[12.6,2.8],[12,3.7],[11.2,4.4],[10.2,5],[9.4,5.9],[9.1,6.8],[8.1,7.5]]),
  line('acesso-cidade-do-sol',9,[[0,11.5],[.9,11.7],[1.8,12.2],[2.8,13],[3.4,13.9],[3.1,14.8],[2.3,15.5]]),
  line('estrada-rural-leste',8,[[9.4,10.1],[10.4,10.1],[11.4,9.7],[12.4,9.4],[13.4,9.5],[14.5,10.1],[15.2,11],[14.8,12.1],[14.3,12.5]])
];
const project=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/length)):0;return{x:a.x+dx*t,z:a.z+dz*t}};
const nearestPair=(a,b)=>{
  const rx=a.b.x-a.a.x,rz=a.b.z-a.a.z,sx=b.b.x-b.a.x,sz=b.b.z-b.a.z,den=rx*sz-rz*sx,qx=b.a.x-a.a.x,qz=b.a.z-a.a.z;
  if(Math.abs(den)>.001){const t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;if(t>=0&&t<=1&&u>=0&&u<=1){const point={x:a.a.x+t*rx,z:a.a.z+t*rz};return{a:point,b:point,distance:0}}}
  const pairs=[[a.a,project(a.a,b.a,b.b)],[a.b,project(a.b,b.a,b.b)],[project(b.a,a.a,a.b),b.a],[project(b.b,a.a,a.b),b.b]];
  return pairs.reduce((best,[pa,pb])=>{const distance=Math.hypot(pa.x-pb.x,pa.z-pb.z);return distance<best.distance?{a:pa,b:pb,distance}:best},{distance:Infinity});
};
const authoredHighways=[...REGIONAL_HIGHWAYS];
// Join each city's local street grid to the nearest regional highway so the
// avenues have a drivable, visible transition into the intercity network.
for(const hub of CITY_HUBS){
  const network=interiorRoadNetwork('primavera',hub.x,hub.z);if(!network)continue;
  const citySegments=network.roads.flatMap(road=>road.points.slice(1).map((point,index)=>({a:road.points[index],b:point})));
  const highwaySegments=authoredHighways.flatMap(road=>road.points.slice(1).map((point,index)=>({a:road.points[index],b:point})));
  let best={distance:Infinity};
  for(const city of citySegments)for(const highway of highwaySegments){const pair=nearestPair(city,highway);if(pair.distance<best.distance)best=pair}
  if(best.distance>2&&best.distance<100)REGIONAL_HIGHWAYS.push({id:`acesso-${hub.id}`,width:8,points:[best.a,best.b]});
}
const segments=[];
for(const road of REGIONAL_HIGHWAYS)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],length=Math.hypot(b.x-a.x,b.z-a.z),parts=Math.ceil(length/45);
  for(let part=0;part<parts;part++){const t=part/parts,u=(part+1)/parts;segments.push({id:road.id,width:road.width,ax:a.x+(b.x-a.x)*t,az:a.z+(b.z-a.z)*t,bx:a.x+(b.x-a.x)*u,bz:a.z+(b.z-a.z)*u})}
}
const distance=(x,z,segment)=>{const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,size=dx*dx+dz*dz,t=size?Math.max(0,Math.min(1,((x-segment.ax)*dx+(z-segment.az)*dz)/size)):0;return Math.hypot(x-(segment.ax+dx*t),z-(segment.az+dz*t))-segment.width};
export function regionalHighwayDistance(x,z){return segments.reduce((best,segment)=>Math.min(best,distance(x,z,segment)),Infinity)}
export function regionalSegmentsAt(chunkX,chunkZ){return segments.filter(segment=>Math.floor(((segment.ax+segment.bx)/2)/BLOCK)===chunkX&&Math.floor(((segment.az+segment.bz)/2)/BLOCK)===chunkZ)}
