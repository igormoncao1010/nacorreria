import {CITY_HUBS} from './regions.js';

const BLOCK=60,city=id=>{const hub=CITY_HUBS.find(item=>item.id===id);return {x:hub.x*BLOCK+30,z:hub.z*BLOCK+30}};
const center=city('centro'),aurora=city('aurora'),cima=city('cima'),sol=city('sol');
export const REGIONAL_HIGHWAYS=[
  {id:'br-116-norte',width:13,points:[center,{x:260,z:-430},{x:720,z:-820},{x:1180,z:-1260},{x:1660,z:-1730},aurora]},
  {id:'rodovia-serra',width:12,points:[center,{x:-380,z:-360},{x:-820,z:-760},{x:-1320,z:-1140},{x:-1850,z:-1720},cima]},
  {id:'br-116-sul',width:13,points:[center,{x:-360,z:480},{x:-780,z:920},{x:-1250,z:1380},{x:-1840,z:1880},sol]},
  {id:'anel-leste',width:12,points:[aurora,{x:2660,z:-1600},{x:2500,z:-720},{x:1900,z:-80},{x:1080,z:330},center]},
  {id:'rota-do-sol',width:10,points:[sol,{x:-1460,z:2580},{x:-620,z:2520},{x:180,z:2200},{x:620,z:1540},{x:720,z:820},{x:420,z:300},center]},
  {id:'estrada-rural-oeste',width:8,points:[cima,{x:-2600,z:-1500},{x:-2760,z:-620},{x:-2620,z:220},{x:-2460,z:1120},sol]}
];
const segments=[];
for(const road of REGIONAL_HIGHWAYS)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],length=Math.hypot(b.x-a.x,b.z-a.z),parts=Math.ceil(length/45);
  for(let part=0;part<parts;part++){const t=part/parts,u=(part+1)/parts;segments.push({id:road.id,width:road.width,ax:a.x+(b.x-a.x)*t,az:a.z+(b.z-a.z)*t,bx:a.x+(b.x-a.x)*u,bz:a.z+(b.z-a.z)*u})}
}
const distance=(x,z,segment)=>{const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,size=dx*dx+dz*dz,t=size?Math.max(0,Math.min(1,((x-segment.ax)*dx+(z-segment.az)*dz)/size)):0;return Math.hypot(x-(segment.ax+dx*t),z-(segment.az+dz*t))-segment.width};
export function regionalHighwayDistance(x,z){return segments.reduce((best,segment)=>Math.min(best,distance(x,z,segment)),Infinity)}
export function regionalSegmentsAt(chunkX,chunkZ){return segments.filter(segment=>Math.floor(((segment.ax+segment.bx)/2)/BLOCK)===chunkX&&Math.floor(((segment.az+segment.bz)/2)/BLOCK)===chunkZ)}
