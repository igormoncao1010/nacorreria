export const REGION_NAMES=['Centro Novo','Serra Azul','Várzea das Garças','Interior do Sol','Morro da Vila','Jardim Imperial'];
export const HUB_SPACING=60;
export const HUB_RADIUS=7;
function hash(seed,x,z){
  let value=2166136261;
  for(const char of `${seed}:${x}:${z}`)value=Math.imul(value^char.charCodeAt(0),16777619);
  return value>>>0;
}
export function nearestHub(chunkX,chunkZ){
  const ix=Math.round(chunkX/HUB_SPACING),iz=Math.round(chunkZ/HUB_SPACING);
  return {x:ix*HUB_SPACING,z:iz*HUB_SPACING,ix,iz};
}
export function regionAt(chunkX,chunkZ,seed){
  const hub=nearestHub(chunkX,chunkZ);
  if(Math.hypot(chunkX-hub.x,chunkZ-hub.z)<=HUB_RADIUS){
    if(hub.ix===0&&hub.iz===0)return 0;
    if(hub.ix===1&&hub.iz===0)return 3;
    if(hub.ix===-1&&hub.iz===0)return 5;
    if(hub.ix===0&&hub.iz===1)return 4;
    return [0,3,4,5][hash(seed,hub.ix,hub.iz)%4];
  }
  const macroX=Math.floor(chunkX/8),macroZ=Math.floor(chunkZ/8);
  return hash(seed,macroX,macroZ)%7===0?2:1;
}
export const isWilderness=region=>region===1||region===2;
