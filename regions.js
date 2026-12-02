export const REGION_NAMES=['Cidade Aurora','Serra Verde','Várzea dos Rios','Cidade do Sol','Cidade de Cima','Centro Novo'];
export const MAP_GRID_SIZE=16;
export const MAP_CELL_CHUNKS=8;
export const WORLD_HALF=MAP_GRID_SIZE*MAP_CELL_CHUNKS*60/2;
export const HUB_SPACING=40;
export const HUB_RADIUS=7;
export const CITY_HUBS=[
  {id:'centro',name:'Centro Novo',x:0,z:0,region:5,scale:.78,rotation:0},
  {id:'aurora',name:'Cidade Aurora',x:40,z:-40,region:0,scale:1.05,rotation:Math.PI/2},
  {id:'cima',name:'Cidade de Cima',x:-40,z:-40,region:4,scale:.82,rotation:-Math.PI/5},
  {id:'sol',name:'Cidade do Sol',x:-40,z:40,region:3,scale:.86,rotation:Math.PI}
];
function hash(seed,x,z){
  let value=2166136261;
  for(const char of `${seed}:${x}:${z}`)value=Math.imul(value^char.charCodeAt(0),16777619);
  return value>>>0;
}
export function nearestHub(chunkX,chunkZ){
  return CITY_HUBS.reduce((best,hub)=>Math.hypot(chunkX-hub.x,chunkZ-hub.z)<Math.hypot(chunkX-best.x,chunkZ-best.z)?hub:best,CITY_HUBS[0]);
}
export function regionAt(chunkX,chunkZ,seed){
  if(Math.abs(chunkX)>=MAP_GRID_SIZE*MAP_CELL_CHUNKS/2||Math.abs(chunkZ)>=MAP_GRID_SIZE*MAP_CELL_CHUNKS/2)return 1;
  const hub=nearestHub(chunkX,chunkZ),dx=(chunkX-hub.x)/(hub.scale||1),dz=(chunkZ-hub.z)/(hub.scale||1);
  if(Math.hypot(dx,dz)<=HUB_RADIUS)return hub.region;
  const macroX=Math.floor(chunkX/6),macroZ=Math.floor(chunkZ/6);
  return hash(seed,macroX,macroZ)%8===0?2:1;
}
export const isWilderness=region=>region===1||region===2;
