export const REGION_NAMES=['Cidade Aurora','Serra Verde','Várzea dos Rios','Cidade do Sol','Cidade de Cima','Centro Novo'];
export const MAP_GRID_SIZE=16;
export const MAP_CELL_CHUNKS=8;
export const WORLD_HALF=MAP_GRID_SIZE*MAP_CELL_CHUNKS*60/2;
export const HUB_SPACING=40;
export const HUB_RADIUS=7;
export const CITY_HUBS=[
  // Coordinates follow the 16x16 reference grid: origin at its centre,
  // +X east and +Z south.
  {id:'centro',name:'Centro Novo',x:0,z:0,region:5,scale:.82,rotation:0,gridX:8,gridZ:8},
  {id:'aurora',name:'Cidade Aurora',x:40,z:-48,region:0,scale:1.05,rotation:Math.PI/2,gridX:13,gridZ:2},
  {id:'cima',name:'Cidade de Cima',x:-44,z:-45,region:4,scale:.82,rotation:-Math.PI/5,gridX:2.5,gridZ:2.4},
  {id:'sol',name:'Cidade do Sol',x:-40,z:40,region:3,scale:.86,rotation:Math.PI,gridX:3,gridZ:13}
];
export const CITY_PLAZAS=[
  {city:'centro',dx:1,dz:1},{city:'centro',dx:-2,dz:1},{city:'centro',dx:2,dz:-1},
  {city:'aurora',dx:-2,dz:3},{city:'cima',dx:-2,dz:-2},{city:'sol',dx:0,dz:-1}
];
export const REGION_ANCHORS=[
  {id:'mountains',label:'Montanhas',gridX:1.5,gridZ:1.5,kind:'mountains'},
  {id:'forest-river',label:'Mata e rios',gridX:8.2,gridZ:4.5,kind:'river-forest'},
  {id:'wetland-west',label:'Várzea',gridX:2.5,gridZ:7.5,kind:'river-forest'},
  {id:'industrial-east',label:'Distrito industrial',gridX:13.2,gridZ:9.7,kind:'industrial'},
  {id:'quarry-east',label:'Pedreira',gridX:14.3,gridZ:12.6,kind:'quarry'},
  {id:'dam-south',label:'Represa',gridX:11.4,gridZ:14.2,kind:'dam'},
  {id:'farmland-southwest',label:'Fazendas',gridX:1.6,gridZ:14.3,kind:'farmland'},
  {id:'farmland-south',label:'Plantação',gridX:6.7,gridZ:14.5,kind:'farmland'},
  {id:'airport-sol',label:'Aeroporto do Sol',gridX:1.7,gridZ:14.8,kind:'airport'}
];
export function landscapeAt(chunkX,chunkZ,seed='map'){
  const hub=nearestHub(chunkX,chunkZ),dx=(chunkX-hub.x)/(hub.scale||1),dz=(chunkZ-hub.z)/(hub.scale||1);
  if(Math.hypot(dx,dz)<=HUB_RADIUS)return 'city';
  const gx=chunkX/MAP_CELL_CHUNKS+8,gz=chunkZ/MAP_CELL_CHUNKS+8;
  if(gx<5&&gz<6)return 'mountains';
  if(gx<2.8&&gz>13.7)return 'airport';
  if(gx>11.3&&gz>8.2&&gz<12.4)return 'industrial';
  if(gx>12&&gz>11.3&&gz<14.2)return 'quarry';
  if(gx>10.5&&gz>13)return 'dam';
  if(gx<2.8&&gz>10.8)return 'farmland';
  if(gx>5&&gx<8&&gz>13)return 'farmland';
  if(gx<5.5&&gz>5&&gz<9.5)return 'wetland';
  return hash(seed,Math.floor(chunkX/4),Math.floor(chunkZ/4))%5===0?'wetland':'forest';
}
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
