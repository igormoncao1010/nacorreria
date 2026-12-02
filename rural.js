import {regionAt,isWilderness,nearestHub,HUB_RADIUS} from './regions.js';
import {regionalHighwayDistance} from './regional.js';

const BLOCK=60;
const local=value=>((value%BLOCK)+BLOCK)%BLOCK;
const curve=value=>3.2*Math.sin(Math.PI*local(value)/BLOCK);

export function ruralAt(seed,x,z){return isWilderness(regionAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK),seed))}
const grid=(gx,gz)=>({x:(gx-8)*480,z:(gz-8)*480});
const rivers=[[[0,6.4],[1.2,6.1],[2.8,6.5],[3.6,7.1],[4.8,7],[5.9,6.3],[6.8,5.9],[7.8,5.5],[9,5.2],[10.1,5.5],[11.5,6.1],[12.4,7],[13.6,7.4],[15.9,7.8]],[[12.1,-.1],[12.5,1.4],[13.1,2.8],[13.3,4.4],[12.9,5.9],[13.1,7.2],[13.6,8.1],[13.3,9.5],[13.8,11],[14.7,12.2],[15.4,13.6],[16.1,14.1]],[[8.4,12.5],[9.5,13],[10.6,13.7],[11.4,14.2],[12.2,14.5],[13,14.3],[14.1,14.6],[15.2,15.4]]].map(line=>line.map(([x,z])=>grid(x,z)));
function lineDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,size=dx*dx+dz*dz,t=size?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/size)):0;return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
export function riverCenter(x,z){let best=[Infinity,x];for(const line of rivers)for(let i=1;i<line.length;i++){const d=lineDistance(x,z,line[i-1],line[i]);if(d<best[0])best=[d,(line[i-1].x+line[i].x)/2]}return best[1]}
export function riverZCenter(x,z){let best=[Infinity,z];for(const line of rivers)for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],d=lineDistance(x,z,a,b);if(d<best[0])best=[d,(a.z+b.z)/2]}return best[1]}
export function riverDistance(x,z){let best=Infinity;for(const line of rivers)for(let i=1;i<line.length;i++)best=Math.min(best,lineDistance(x,z,line[i-1],line[i]));return best}
const smooth=(a,b,value)=>{const t=Math.max(0,Math.min(1,(value-a)/(b-a)));return t*t*(3-2*t)};
const fade=(x,z)=>{const hub=nearestHub(x/BLOCK,z/BLOCK);return smooth(HUB_RADIUS,HUB_RADIUS+3,Math.hypot(x/BLOCK-hub.x,z/BLOCK-hub.z))};
const hill=(x,z,cx,cz,radius,height)=>height*Math.exp(-((x-cx)**2+(z-cz)**2)/(radius*radius));

export function cityElevation(seed,x,z){
  const hub=nearestHub(x/BLOCK,z/BLOCK),levels={centro:9,aurora:27,cima:58,sol:17};
  return levels[hub.id]??9;
}

export function cityTerrainHeight(seed,x,z){
  const hub=nearestHub(x/BLOCK,z/BLOCK),amplitude={centro:2.4,aurora:4.5,cima:8.5,sol:4}[hub.id]??2;
  return cityElevation(seed,x,z)+amplitude*(.55*Math.sin(x/310+hub.x*.1)+.3*Math.cos(z/245-hub.z*.07)+.15*Math.sin((x+z)/180));
}

export function terrainHeight(seed,x,z){
  const rolling=7+5.5*Math.sin(x/720)+4*Math.cos(z/610)+3.2*Math.sin((x+z)/430)+2*Math.cos((x-z)/310);
  const mountains=hill(x,z,-3550,-3230,760,105)+hill(x,z,-3270,-2110,850,82)+hill(x,z,-2590,-1450,560,62)+hill(x,z,3260,2250,510,31);
  const lowValley=(1-smooth(18,145,riverDistance(x,z)))*(18+mountains*.22);
  return Math.max(-7,rolling+mountains-lowValley);
}

export function ruralHeight(seed,x,z){
  if(!ruralAt(seed,x,z))return cityElevation(seed,x,z);
  return terrainHeight(seed,x,z);
}

export function ruralRoadDistance(x,z){
  const gx=Math.round(x/BLOCK)*BLOCK,gz=Math.round(z/BLOCK)*BLOCK;
  return Math.min(Math.abs(x-gx-curve(z)),Math.abs(z-gz-curve(x)));
}

export function ruralRoadHeight(seed,x,z){
  const ground=ruralHeight(seed,x,z);
  if(!ruralAt(seed,x,z))return ground;
  const horizontal=Math.abs(z-Math.round(z/BLOCK)*BLOCK-curve(x));
  const raised=ground+.55;
  if(horizontal>8)return raised;
  const bridge=1-smooth(18,43,riverDistance(x,z));
  return raised+Math.max(0,2.8-raised)*bridge;
}

export function regionalRoadHeight(seed,x,z){
  const ground=ruralHeight(seed,x,z),raised=ground+.65,bridge=1-smooth(22,72,riverDistance(x,z));
  return raised+Math.max(0,6.5-raised)*bridge;
}

export function surfaceHeight(seed,x,z){
  if(ruralAt(seed,x,z)){if(regionalHighwayDistance(x,z)<=1.5)return regionalRoadHeight(seed,x,z);return ruralRoadDistance(x,z)<=7.5?ruralRoadHeight(seed,x,z):ruralHeight(seed,x,z)}
  return cityTerrainHeight(seed,x,z)+.025;
}

export function ruralRoadCurve(value){return curve(value)}
