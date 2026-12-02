const BLOCK = 60;
import {regionAt,isWilderness} from './regions.js';
import {interiorRoadNetwork} from './interior.js';
import {interiorJunctions} from './interior.js';
import {REGIONAL_HIGHWAYS} from './regional.js';
function hash(x, z, seed) {
  let n = 2166136261;
  for (const c of `${seed}:${x}:${z}`) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n >>> 0) / 4294967296;
}
function trafficKind(id,seed){
  const chance=hash(id,'kind',seed);
  return chance<.055?'police':chance<.095?'firetruck':chance<.135?'ambulance':chance<.22?'truck':chance<.29?'bus':chance<.46?'motorcycle':'car';
}
const journeys=new Map();
export function streetPosition(seed,lane,initial,speed,seconds,axis){
  const direction=axis==='z'?1:-1;
  const key=`${seed}|${axis}|${lane}|${initial}`;
  let prior=journeys.get(key);
  if(!prior||prior.time>seconds)prior={position:initial,time:0,waitUntil:0};
  let {position,time,waitUntil}=prior;
  const save=(value,blocked=0)=>{
    journeys.delete(key);journeys.set(key,{position:value,time:seconds,waitUntil:blocked});
    if(journeys.size>600)journeys.delete(journeys.keys().next().value);
    return value;
  };
  if(waitUntil>time){
    if(seconds<=waitUntil)return save(position,waitUntil);
    time=waitUntil;position+=direction*.02;
  }
  for(let count=0;count<600;count++){
    const junction=direction>0?Math.floor((position+5)/BLOCK)+1:Math.ceil((position-5)/BLOCK)-1;
    const stop=junction*BLOCK-direction*5;
    const arrival=time+Math.abs(stop-position)/speed;
    if(arrival>=seconds)return save(position+direction*speed*(seconds-time));
    time=arrival;position=stop;
    const junctionX=axis==='z'?lane:junction*BLOCK;
    const junctionZ=axis==='z'?junction*BLOCK:lane;
    if(!isWilderness(regionAt(Math.floor(junctionX/BLOCK),Math.floor(junctionZ/BLOCK),seed))){
      const signal=signalAt(junctionX,junctionZ,time,seed);
      const green=axis==='z'?signal.verticalGreen:!signal.verticalGreen;
      if(!green){
        const offset=(junctionX+junctionZ)/BLOCK*3;
        const next=(Math.floor((time+offset)/12)+1)*12-offset+.001;
        if(next>=seconds)return save(position,next);
        time=next;
      }
    }
    position+=direction*.02;time+=.02/speed;
  }
  return save(position+direction*speed*Math.max(0,seconds-time));
}
export function trafficAt(seed, x, z, seconds) {
  const cars = [];
  const pedestrians = [];
  const currentRegion=regionAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK),seed);
  if(!isWilderness(currentRegion)){
    const network=interiorRoadNetwork(seed,Math.floor(x/BLOCK),Math.floor(z/BLOCK));
    if(network){
      for(let roadIndex=0;roadIndex<network.roads.length;roadIndex++){
        const road=network.roads[roadIndex],lengths=[],total=road.points.slice(1).reduce((sum,point,index)=>{const length=Math.hypot(point.x-road.points[index].x,point.z-road.points[index].z);lengths.push(length);return sum+length},0);
        const locate=distance=>{let left=((distance%total)+total)%total;for(let i=0;i<lengths.length;i++){if(left<=lengths[i]){const a=road.points[i],b=road.points[i+1],t=left/lengths[i];return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,angle:Math.atan2(b.x-a.x,b.z-a.z)}}left-=lengths[i]}return {...road.points[0],angle:0}};
        const speed=road.kind==='highway'?9:road.kind==='avenue'?6.5:4.5,offset=hash(roadIndex,11,seed)*total;
        const position=locate(seconds*speed+offset);
        if(Math.hypot(position.x-x,position.z-z)<210){const id=`city:${network.hub.id}:${roadIndex}`;cars.push({id,kind:trafficKind(id,seed),...position,speed,axis:'curve'})}
        if(road.kind!=='highway'){
          const walker=locate(seconds*(roadIndex%2?.9:-.75)+offset*.63),side=road.width+1.4;
          walker.x+=Math.cos(walker.angle)*side;walker.z-=Math.sin(walker.angle)*side;
          if(Math.hypot(walker.x-x,walker.z-z)<175)pedestrians.push({x:walker.x,z:walker.z,variant:roadIndex%5});
        }
      }
      return {cars,pedestrians};
    }
  }
  if(isWilderness(currentRegion)){
    for(let roadIndex=0;roadIndex<REGIONAL_HIGHWAYS.length;roadIndex++){
      const road=REGIONAL_HIGHWAYS[roadIndex],lengths=[];
      const total=road.points.slice(1).reduce((sum,point,index)=>{const length=Math.hypot(point.x-road.points[index].x,point.z-road.points[index].z);lengths.push(length);return sum+length},0);
      const locate=distance=>{let left=((distance%total)+total)%total;for(let i=0;i<lengths.length;i++){if(left<=lengths[i]){const a=road.points[i],b=road.points[i+1],t=left/lengths[i];return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,angle:Math.atan2(b.x-a.x,b.z-a.z)}}left-=lengths[i]}return {...road.points[0],angle:0}};
      const count=Math.max(2,Math.floor(total/620)),speed=road.width>=12?11:7.5,offset=hash(roadIndex,37,seed)*total;
      for(let n=0;n<count;n++){
        const position=locate(seconds*speed+offset+n*total/count);
        if(Math.abs(position.x-x)>250||Math.abs(position.z-z)>250||!isWilderness(regionAt(Math.floor(position.x/BLOCK),Math.floor(position.z/BLOCK),seed)))continue;
        const id=`regional:${road.id}:${n}`;cars.push({id,kind:trafficKind(id,seed),...position,speed,axis:'curve'});
      }
    }
    for(let i=Math.floor(x/BLOCK)-2;i<=Math.floor(x/BLOCK)+2;i++)for(let j=Math.floor(z/BLOCK)-2;j<=Math.floor(z/BLOCK)+2;j++){
      if(!isWilderness(regionAt(i,j,seed)))continue;
      for(let walkerId=0;walkerId<2;walkerId++){
        const phase=seconds*(walkerId ? .18 : -.14)+hash(i,walkerId*13+j,seed)*Math.PI*2,radius=8+hash(j,i+walkerId,seed)*12;
        const wx=i*BLOCK+30+Math.cos(phase)*radius,wz=j*BLOCK+30+Math.sin(phase)*radius;
        if(Math.abs(wx-x)<175&&Math.abs(wz-z)<175)pedestrians.push({x:wx,z:wz,variant:(i+j+walkerId+10)%5});
      }
    }
    return {cars,pedestrians};
  }
  for (let i = Math.floor(x / BLOCK) - 2; i <= Math.floor(x / BLOCK) + 2; i++) {
    const offset = hash(i, 7, seed) * 160;
    for (let j = -4; j <= 4; j++) {
      const sequence=Math.floor((z - seconds * 3 - offset) / 160)+j;
      const position = streetPosition(seed,i*BLOCK,sequence*160+offset,5,seconds,'z');
      if(Math.abs(position-z)>185)continue;
      const id=`v:${i}:${sequence}`;
      const rural=isWilderness(regionAt(i,Math.floor(position/BLOCK),seed));
      cars.push({id,kind:rural?'car':trafficKind(id,seed),x: i * BLOCK + 3, z: position, speed: 5, axis: 'z'});
    }
    for (let walkerId = 0; walkerId < 3; walkerId++) {
      const walker = ((seconds * (walkerId % 2 ? -0.9 : 1.17) + hash(i, 19 + walkerId, seed) * 180 + 3600) % 180) + Math.floor(z / 180) * 180;
      if(!isWilderness(regionAt(i,Math.floor(walker/BLOCK),seed)))pedestrians.push({x: i * BLOCK + 9.4, z: walker, variant: walkerId});
    }
  }
  for (let j = Math.floor(z / BLOCK) - 2; j <= Math.floor(z / BLOCK) + 2; j++) {
    const offset = hash(3, j, seed) * 150;
    for(let delta=-4;delta<=4;delta++){
      const sequence=Math.floor((x + seconds * 4.1 - offset + 75) / 150)+delta;
      const position=streetPosition(seed,j*BLOCK,sequence*150+offset,6,seconds,'x');
      if(Math.abs(position-x)>185)continue;
      const id=`h:${j}:${sequence}`;
      const rural=isWilderness(regionAt(Math.floor(position/BLOCK),j,seed));
      cars.push({id,kind:rural?'car':trafficKind(id,seed),x: position, z: j * BLOCK + 3, speed: 6, axis: 'x'});
    }
    for (let walkerId = 0; walkerId < 2; walkerId++) {
      const walker = ((seconds * (walkerId ? 1.05 : -1.2) + hash(20 + walkerId, j, seed) * 160 + 3200) % 160) + Math.floor(x / 160) * 160;
      if(!isWilderness(regionAt(Math.floor(walker/BLOCK),j,seed)))pedestrians.push({x: walker, z: j * BLOCK + 9.4, variant: walkerId + 3});
    }
  }
  for(let i=Math.floor(x/BLOCK)-1;i<=Math.floor(x/BLOCK)+1;i++)for(let j=Math.floor(z/BLOCK)-1;j<=Math.floor(z/BLOCK)+1;j++){
    const phase=(seconds*0.055+hash(i,j,seed))%1;
    const doorway=phase<.42?phase/.42:phase<.58?1:phase<.94?1-(phase-.58)/.36:0;
    if(phase>=.42&&phase<.58)continue;
    if(!isWilderness(regionAt(i,j,seed)))pedestrians.push({x:i*BLOCK+9.4+doorway*30,z:j*BLOCK+9.4+Math.max(0,doorway-.9)*20,variant:4});
  }
  return {cars, pedestrians};
}
export function signalAt(x, z, seconds,seed='') {
  if(seed){
    const junction=interiorJunctions(seed,Math.floor(x/BLOCK),Math.floor(z/BLOCK)).reduce((best,point)=>Math.hypot(point.x-x,point.z-z)<best.distance?{...point,distance:Math.hypot(point.x-x,point.z-z)}:best,{distance:Infinity});
    if(junction.distance>22)return {x,z,verticalGreen:true,valid:false};
    const phase=Math.floor((seconds+(junction.x+junction.z)/BLOCK*3)/12)%2;
    return {...junction,verticalGreen:phase===0,valid:true};
  }
  const junctionX = Math.round(x / BLOCK) * BLOCK;
  const junctionZ = Math.round(z / BLOCK) * BLOCK;
  const phase = Math.floor((seconds + (junctionX + junctionZ) / BLOCK * 3) / 12) % 2;
  return {x: junctionX, z: junctionZ, verticalGreen: phase === 0,valid:true};
}
export function radarAt(x, z) {
  return Math.floor(z / BLOCK) * BLOCK + 31;
}
