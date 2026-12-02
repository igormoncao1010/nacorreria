import {regionAt,isWilderness,nearestHub,HUB_RADIUS} from './regions.js';
import {regionalHighwayDistance} from './regional.js';

const BLOCK=60;
const local=value=>((value%BLOCK)+BLOCK)%BLOCK;
const curve=value=>3.2*Math.sin(Math.PI*local(value)/BLOCK);

export function ruralAt(seed,x,z){return isWilderness(regionAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK),seed))}
export function riverCenter(x,z){
  const line=Math.round((x-1830)/3600);
  return 1830+line*3600+95*Math.sin(z/620+line*.8);
}
export function riverZCenter(x,z){
  const line=Math.round((z-1260)/3000);
  return 1260+line*3000+120*Math.sin(x/760-line*.7);
}
export function riverDistance(x,z){return Math.min(Math.abs(x-riverCenter(x,z)),Math.abs(z-riverZCenter(x,z)))}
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
  const mountains=hill(x,z,-2600,-2600,1050,54)+hill(x,z,-3150,-1700,720,38)+hill(x,z,2450,2100,900,26)+hill(x,z,500,-2850,780,21);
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
