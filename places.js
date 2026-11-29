import {regionAt,isWilderness} from './regions.js';
export const PLACES=['Padaria do Sol','Cantina do Largo','Casa da Tapioca','Café da Praça','Hospital Santa Aurora','Escola Horizonte','Shopping Estação','Terminal Aeroporto','Corpo de Bombeiros','Delegacia Central','Posto da Serra'];
export function placeAt(seed,chunkX,chunkZ){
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
