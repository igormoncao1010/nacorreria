export const REGION_NAMES=['Cidade Aurora','Serra Verde','Várzea dos Rios','Cidade do Sol','Cidade de Cima','Centro Novo'];
export const MAP_GRID_SIZE=16;
export const MAP_CELL_CHUNKS=8;
export const WORLD_HALF=MAP_GRID_SIZE*MAP_CELL_CHUNKS*60/2;
export const HUB_SPACING=56;
export const HUB_RADIUS=7;
export const CITY_HUBS=[
  // Coordinates follow the 16x16 reference grid: origin at its centre,
  // +X east and +Z south.
  {id:'centro',name:'Centro Novo',x:0,z:0,region:5,scale:.82,rotation:0,gridX:7.5,gridZ:7.5},
  {id:'aurora',name:'Cidade Aurora',x:56,z:-56,region:0,scale:1.05,rotation:Math.PI/2,gridX:12.8,gridZ:2.1},
  {id:'cima',name:'Cidade de Cima',x:-56,z:-56,region:4,scale:.82,rotation:-Math.PI/5,gridX:2.5,gridZ:2.4},
  {id:'sol',name:'Cidade do Sol',x:-56,z:56,region:3,scale:.86,rotation:Math.PI,gridX:2.8,gridZ:12.4}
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
