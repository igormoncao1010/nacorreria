import {regionAt,isWilderness,nearestHub,HUB_RADIUS} from './regions.js';
import {regionalHighwayDistance} from './regional.js';

const BLOCK=60;
const local=value=>((value%BLOCK)+BLOCK)%BLOCK;
const curve=value=>3.2*Math.sin(Math.PI*local(value)/BLOCK);

export function ruralAt(seed,x,z){return isWilderness(regionAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK),seed))}
export function riverCenter(x,z){
  const line=Math.round((x-1830)/3600);
  return 1830+line*3600+11*Math.sin(z/210+line);
}
export function riverDistance(x,z){return Math.abs(x-riverCenter(x,z))}
const smooth=(a,b,value)=>{const t=Math.max(0,Math.min(1,(value-a)/(b-a)));return t*t*(3-2*t)};
const fade=(x,z)=>{const hub=nearestHub(x/BLOCK,z/BLOCK);return smooth(HUB_RADIUS,HUB_RADIUS+3,Math.hypot(x/BLOCK-hub.x,z/BLOCK-hub.z))};

export function ruralHeight(seed,x,z){
  if(!ruralAt(seed,x,z))return 0;
  const u=local(x),v=local(z);
  const crest=Math.sin(Math.PI*u/BLOCK)**2*Math.sin(Math.PI*v/BLOCK)**2;
  const climb=Math.sin(Math.PI*u/BLOCK)**2+Math.sin(Math.PI*v/BLOCK)**2;
  const hills=18*crest+7*climb;
  const valley=1-smooth(11,29,riverDistance(x,z));
  return (hills*(1-valley)-3*valley)*fade(x,z);
}

export function ruralRoadDistance(x,z){
  const gx=Math.round(x/BLOCK)*BLOCK,gz=Math.round(z/BLOCK)*BLOCK;
  return Math.min(Math.abs(x-gx-curve(z)),Math.abs(z-gz-curve(x)));
}

export function ruralRoadHeight(seed,x,z){
  const ground=ruralHeight(seed,x,z);
  if(!ruralAt(seed,x,z))return ground;
  const horizontal=Math.abs(z-Math.round(z/BLOCK)*BLOCK-curve(x));
  const raised=ground+1.1*fade(x,z);
  if(horizontal>8)return raised;
  const bridge=1-smooth(18,43,riverDistance(x,z));
  return raised+Math.max(0,2.8-raised)*bridge;
}

export function regionalRoadHeight(seed,x,z){
  const ground=ruralHeight(seed,x,z),raised=ground+1.1*fade(x,z),bridge=1-smooth(20,58,riverDistance(x,z));
  return raised+Math.max(0,4.8-raised)*bridge;
}

export function surfaceHeight(seed,x,z){
  if(ruralAt(seed,x,z)){if(regionalHighwayDistance(x,z)<=1.5)return regionalRoadHeight(seed,x,z);return ruralRoadDistance(x,z)<=7.5?ruralRoadHeight(seed,x,z):ruralHeight(seed,x,z)}
  return .025;
}

export function ruralRoadCurve(value){return curve(value)}
