import {CITY_HUBS} from './regions.js';

const BLOCK=60,city=id=>{const hub=CITY_HUBS.find(item=>item.id===id);return {x:hub.x*BLOCK+30,z:hub.z*BLOCK+30}};
const center=city('centro'),aurora=city('aurora'),cima=city('cima'),sol=city('sol');
export const REGIONAL_HIGHWAYS=[
  {id:'br-116-norte',width:14,points:[{x:-2500,z:-2760},{x:-2210,z:-2350},{x:-1980,z:-1880},{x:-1540,z:-1450},{x:-980,z:-1390},{x:-500,z:-1510},{x:-180,z:-2020},{x:80,z:-2570},{x:650,z:-3020},{x:1170,z:-2900},{x:1600,z:-2600},{x:2130,z:-2220},{x:2700,z:-1990}]},
  {id:'rodovia-serra',width:12,points:[{x:-2940,z:-900},{x:-2490,z:-770},{x:-2230,z:-560},{x:-2120,z:-280},{x:-2240,z:-40},{x:-2050,z:160},{x:-1700,z:190},{x:-1440,z:-40},{x:-1260,z:-390},{x:-970,z:-600},cima]},
  {id:'br-116-sul',width:14,points:[{x:-2920,z:2840},{x:-2820,z:2370},{x:-2580,z:2020},{x:-2180,z:1850},{x:-1790,z:2030},{x:-1490,z:2290},{x:-1100,z:2250},{x:-720,z:1960},{x:-460,z:1550},{x:-220,z:1280},{x:100,z:1280},{x:370,z:1470},{x:710,z:1510},{x:1150,z:1380},{x:1540,z:1100},{x:1980,z:940},{x:2530,z:1050}]},
  {id:'anel-aurora',width:10,points:[{x:2100,z:-2920},{x:2470,z:-2540},{x:2630,z:-2020},{x:2550,z:-1510},{x:2240,z:-1120},{x:1840,z:-870},{x:1530,z:-420},{x:1480,z:120},{x:1650,z:460},{x:2080,z:610},{x:2670,z:570}]},
  {id:'rota-centro-sol',width:10,points:[center,{x:-430,z:430},{x:-780,z:920},{x:-1280,z:1250},{x:-1790,z:1300},{x:-2180,z:1550},sol]},
  {id:'rota-centro-aurora',width:10,points:[center,{x:420,z:-220},{x:900,z:-570},{x:1320,z:-1010},{x:1790,z:-1290},aurora]},
  {id:'via-oeste',width:9,points:[cima,{x:-2700,z:-1370},{x:-2460,z:-790},{x:-2100,z:-370},{x:-1760,z:100},{x:-1980,z:680},{x:-2440,z:1130},sol]},
  {id:'via-leste',width:9,points:[aurora,{x:2770,z:-1220},{x:2600,z:-520},{x:2270,z:130},{x:2030,z:780},{x:2230,z:1400},{x:2590,z:2070}]},
  {id:'circular-centro',width:9,points:[{x:-770,z:-500},{x:-360,z:-720},{x:180,z:-700},{x:650,z:-420},{x:820,z:0},{x:650,z:480},{x:180,z:720},{x:-360,z:690},{x:-780,z:440},{x:-890,z:0},{x:-770,z:-500}]}
];
const segments=[];
for(const road of REGIONAL_HIGHWAYS)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],length=Math.hypot(b.x-a.x,b.z-a.z),parts=Math.ceil(length/45);
  for(let part=0;part<parts;part++){const t=part/parts,u=(part+1)/parts;segments.push({id:road.id,width:road.width,ax:a.x+(b.x-a.x)*t,az:a.z+(b.z-a.z)*t,bx:a.x+(b.x-a.x)*u,bz:a.z+(b.z-a.z)*u})}
}
const distance=(x,z,segment)=>{const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,size=dx*dx+dz*dz,t=size?Math.max(0,Math.min(1,((x-segment.ax)*dx+(z-segment.az)*dz)/size)):0;return Math.hypot(x-(segment.ax+dx*t),z-(segment.az+dz*t))-segment.width};
export function regionalHighwayDistance(x,z){return segments.reduce((best,segment)=>Math.min(best,distance(x,z,segment)),Infinity)}
export function regionalSegmentsAt(chunkX,chunkZ){return segments.filter(segment=>Math.floor(((segment.ax+segment.bx)/2)/BLOCK)===chunkX&&Math.floor(((segment.az+segment.bz)/2)/BLOCK)===chunkZ)}
