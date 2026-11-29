import {regionAt,isWilderness,nearestHub} from './regions.js';
export const PLACES=['Padaria do Sol','Cantina do Largo','Casa da Tapioca','Café da Praça','Hospital Santa Aurora','Escola Horizonte','Shopping Estação','Terminal Aeroporto','Corpo de Bombeiros','Delegacia Central','Posto da Serra'];
export const INTERIOR_POIS=[
  {dx:0,dz:0,label:'Prefeitura do Sol',icon:'P'},
  {dx:2,dz:1,label:'Hospital do Sol',icon:'+'},
  {dx:-2,dz:1,label:'Delegacia do Interior',icon:'D'},
  {dx:3,dz:-2,label:'Rodoviária do Sol',icon:'R'},
  {dx:-3,dz:-2,label:'Mercado Municipal',icon:'M'},
  {dx:1,dz:3,label:'Escola Mandacaru',icon:'E'},
  {dx:-1,dz:-3,label:'Igreja de São José',icon:'I'},
  {dx:4,dz:2,label:'Posto BR-116',icon:'G'},
  {dx:-4,dz:2,label:'Praça do Coreto',icon:'□'}
];
export function interiorPoisAt(seed,chunkX,chunkZ){
  const hub=nearestHub(chunkX,chunkZ);
  if(regionAt(hub.x,hub.z,seed)!==3)return [];
  return INTERIOR_POIS.map(place=>({...place,chunkX:hub.x+place.dx,chunkZ:hub.z+place.dz,x:(hub.x+place.dx)*60+30,z:(hub.z+place.dz)*60+30}));
}
export function placeAt(seed,chunkX,chunkZ){
  if(regionAt(chunkX,chunkZ,seed)===3){
    const landmark=interiorPoisAt(seed,chunkX,chunkZ).find(place=>place.chunkX===chunkX&&place.chunkZ===chunkZ);
    if(landmark)return landmark.label;
  }
  if(regionAt(chunkX,chunkZ,seed)===0){
    const landmark={'0,0':'Hospital Santa Aurora','4,4':'Terminal Aeroporto','4,0':'Corpo de Bombeiros','0,4':'Delegacia Central'}[`${chunkX},${chunkZ}`];
    if(landmark)return landmark;
  }
  let value=2166136261;
  for(const char of `${seed}:${chunkX}:${chunkZ}`)value=Math.imul(value^char.charCodeAt(0),16777619);
  const region=regionAt(chunkX,chunkZ,seed);
  const index=(value>>>0)%(isWilderness(region)?4:PLACES.length-1);
  if([4,7,8,9].includes(index)&&(chunkX%4!==0||chunkZ%4!==0))return PLACES[index%4];
  return PLACES[index];
}
