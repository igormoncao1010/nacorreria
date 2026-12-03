import {regionAt,isWilderness,nearestHub,CITY_HUBS,REGION_ANCHORS} from './regions.js';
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
const CITY_POIS={
  centro:[{dx:0,dz:0,label:'Prefeitura de Centro Novo',icon:'P'},{dx:3,dz:1,label:'Hospital Regional',icon:'+'},{dx:-3,dz:2,label:'Rodoviária Regional',icon:'R'},{dx:1,dz:-3,label:'Escola Central',icon:'E'},{dx:-1,dz:-3,label:'Banco Central',icon:'$'},{dx:3,dz:-3,label:'Mercado Central',icon:'M'},{dx:3,dz:4,label:'Estádio Regional',icon:'S'}],
  aurora:[{dx:0,dz:0,label:'Hospital Santa Aurora',icon:'+'},{dx:4,dz:4,label:'Terminal Aeroporto',icon:'A'},{dx:4,dz:0,label:'Corpo de Bombeiros',icon:'B'},{dx:0,dz:4,label:'Delegacia Central',icon:'D'},{dx:-4,dz:-1,label:'Estádio Aurora',icon:'S'}],
  cima:[{dx:0,dz:0,label:'Observatório da Serra',icon:'O'},{dx:3,dz:1,label:'Hospital da Montanha',icon:'+'},{dx:-2,dz:3,label:'Delegacia da Serra',icon:'D'}]
};
export function interiorPoisAt(seed,chunkX,chunkZ){
  const hub=nearestHub(chunkX,chunkZ);
  if(regionAt(hub.x,hub.z,seed)!==3)return [];
  return INTERIOR_POIS.map(place=>({...place,chunkX:hub.x+place.dx,chunkZ:hub.z+place.dz,x:(hub.x+place.dx)*60+30,z:(hub.z+place.dz)*60+30}));
}
export function mapPois(seed){
  const result=[];
  for(const hub of CITY_HUBS.filter(item=>CITY_POIS[item.id]))for(const place of CITY_POIS[hub.id])result.push({...place,chunkX:hub.x+place.dx,chunkZ:hub.z+place.dz,x:(hub.x+place.dx)*60+30,z:(hub.z+place.dz)*60+30});
  result.push(...REGION_ANCHORS.map(place=>({...place,regional:true,icon:'★',x:(place.gridX-8)*480,z:(place.gridZ-8)*480})));
  return result.concat(interiorPoisAt(seed,CITY_HUBS.find(hub=>hub.id==='sol').x,CITY_HUBS.find(hub=>hub.id==='sol').z));
}
export function placeAt(seed,chunkX,chunkZ){
  if(regionAt(chunkX,chunkZ,seed)===3){
    const landmark=interiorPoisAt(seed,chunkX,chunkZ).find(place=>place.chunkX===chunkX&&place.chunkZ===chunkZ);
    if(landmark)return landmark.label;
  }
  if(regionAt(chunkX,chunkZ,seed)===0){
    const hub=nearestHub(chunkX,chunkZ),landmark=CITY_POIS.aurora.find(place=>place.dx===chunkX-hub.x&&place.dz===chunkZ-hub.z)?.label;
    if(landmark)return landmark;
  }
  if(regionAt(chunkX,chunkZ,seed)===5){
    const hub=nearestHub(chunkX,chunkZ),landmark=CITY_POIS.centro.find(place=>place.dx===chunkX-hub.x&&place.dz===chunkZ-hub.z)?.label;
    if(landmark)return landmark;
  }
  if(regionAt(chunkX,chunkZ,seed)===4){const hub=nearestHub(chunkX,chunkZ),landmark=CITY_POIS.cima.find(place=>place.dx===chunkX-hub.x&&place.dz===chunkZ-hub.z)?.label;if(landmark)return landmark}
  let value=2166136261;
  for(const char of `${seed}:${chunkX}:${chunkZ}`)value=Math.imul(value^char.charCodeAt(0),16777619);
  const region=regionAt(chunkX,chunkZ,seed);
  const index=(value>>>0)%(isWilderness(region)?4:PLACES.length-1);
  if([4,7,8,9].includes(index)&&(chunkX%4!==0||chunkZ%4!==0))return PLACES[index%4];
  return PLACES[index];
}
