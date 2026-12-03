/* Geometry is authored in metres. +Z is forward. */
const scenes = new WeakMap();
const TAU = Math.PI * 2;
const palette = new Map();
let externalCityModels=null;
const externalCityModelsReady=Promise.all([
  fetch('./assets/city-models.json').then(response=>response.ok?response.json():null),
  fetch('./assets/city-models.bin').then(response=>response.ok?response.arrayBuffer():null)
]).then(([manifest,buffer])=>manifest&&buffer?externalCityModels={manifest,vertices:new Float32Array(buffer)}:null).catch(()=>null);
function rgb(hex) {
  if (!palette.has(hex)) palette.set(hex, [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
  return palette.get(hex);
}
function hash(x, z, seed) {
  let n = Math.imul(x ^ seed, 1597334677) ^ Math.imul(z + seed, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 2246822507);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}
function seedOf(value) {
  let n = 0;
  for (const c of String(value)) n = Math.imul(n, 31) + c.charCodeAt(0) | 0;
  return n;
}
function mesh() {
  const data = [];
  function triangle(a,b,c,color) {
    const u=b.map((v,i)=>v-a[i]), v=c.map((val,i)=>val-a[i]);
    let nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
    const d=Math.hypot(nx,ny,nz)||1;
    const light=.78+.22*(nx*.62+ny*.72+nz*.31)/d;
    const tint=rgb(color).map(x=>x*light);
    for (const p of [a,b,c]) data.push(...p,...tint);
  }
  function blade(a,b,c) {
    for(const [point,color] of [[a,'#426d42'],[b,'#426d42'],[c,'#287c35']])data.push(...point,...rgb(color));
  }
  function quad(a,b,c,d,color) { triangle(a,b,c,color); triangle(a,c,d,color); }
  function box(x,y,z,w,h,l,color) {
    const a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2,t=y+h;
    quad([a,y,c],[a,t,c],[b,t,c],[b,y,c],color);
    quad([b,y,d],[b,t,d],[a,t,d],[a,y,d],color);
    quad([a,y,d],[a,t,d],[a,t,c],[a,y,c],color);
    quad([b,y,c],[b,t,c],[b,t,d],[b,y,d],color);
    quad([a,t,c],[a,t,d],[b,t,d],[b,t,c],color);
  }
  function beam(a,b,r,color,sides=6) {
    const delta=b.map((v,i)=>v-a[i]), len=Math.hypot(...delta)||1;
    const [x,y,z]=delta.map(v=>v/len);
    let u=Math.abs(y)>.9?[0,z,-y]:[-z,0,x];
    const mag=Math.hypot(...u); u=u.map(v=>v/mag);
    const v=[y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];
    const ring=(p,i)=>p.map((n,j)=>n+r*(u[j]*Math.cos(i*TAU/sides)+v[j]*Math.sin(i*TAU/sides)));
    for(let i=0;i<sides;i++) quad(ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i),color);
  }
  function oval(x,y,z,a,b,c,color,n=7) {
    const vertex=(s,t)=>[x+a*Math.cos(t)*Math.sin(s),y+b*Math.cos(s),z+c*Math.sin(t)*Math.sin(s)];
    for(let j=0;j<4;j++) for(let i=0;i<n;i++) {
      const s=j*Math.PI/4,e=(j+1)*Math.PI/4,t=i*TAU/n,k=(i+1)*TAU/n;
      quad(vertex(s,t),vertex(s,k),vertex(e,k),vertex(e,t),color);
    }
  }
  return {data,triangle,blade,quad,box,beam,oval};
}
function appendCityAsset(m,models,name,x,y,z,maxWidth,maxDepth,rotation=0,stretch=false){
  const model=models?.manifest.models[name];if(!model)return false;
  const scale=Math.min(1.3,maxWidth/model.width,maxDepth/model.depth),scaleX=stretch?maxWidth/model.width:scale,scaleZ=stretch?maxDepth/model.depth:scale,scaleY=stretch?Math.min(scaleX,scaleZ):scale,cos=Math.cos(rotation),sin=Math.sin(rotation),source=models.vertices,end=model.offset+model.count;
  for(let at=model.offset;at<end;at+=6){const lx=source[at]*scaleX,lz=source[at+2]*scaleZ;m.data.push(x+lx*cos-lz*sin,y+source[at+1]*scaleY,z+lx*sin+lz*cos,source[at+3],source[at+4],source[at+5])}
  return true;
}
const treeAsset=index=>index%20===0?'tree':`tree.${String(index%20).padStart(3,'0')}`;
const plantAsset=index=>index%20===0?'plant':`plant.${String(index%20).padStart(3,'0')}`;
const grassAsset=index=>`grass${String(index%24+1).padStart(3,'0')}`;
function cityBuildingAsset(region,facility,rnd,id){
  const name=facility.toUpperCase();
  if(name.includes('HOSPITAL'))return 'hospital_a';
  if(name.includes('ESCOLA'))return 'school_a';
  if(name.includes('ESTÁDIO')||name.includes('ESTADIO'))return 'nationalstadium';
  if(name.includes('DELEGACIA')||name.includes('POLÍCIA')||name.includes('POLICIA'))return 'policestation';
  if(name.includes('BANCO')||name.includes('PREFEITURA'))return 'bank';
  if(name.includes('CORREIO')||name.includes('POSTO'))return name.includes('POSTO')?'gasstation_a':'postoffice';
  if(name.includes('SHOPPING')||name.includes('MERCADO'))return name.includes('MERCADO')?'cheesemarket':'supermarket_a';
  if(name.includes('PADARIA')||name.includes('CANTINA')||name.includes('CAFÉ')||name.includes('CAFE')||name.includes('RESTAURANTE')||name.includes('TAPIOCA'))return 'restaurant';
  if(region===0&&rnd(id,3)>.38)return ['highlivingbuilding_a','highlivingbuilding_b','highlivingbuilding_c','highlivingbuilding_d'][Math.floor(rnd(id,42)*4)];
  if(region===5&&rnd(id,13)>.64)return ['bank','postoffice','supermarket_a'][Math.floor(rnd(id,42)*3)];
  if(region===3||region===4)return `house_${String(1+Math.floor(rnd(id,43)*10)).padStart(2,'0')}`;
  if(region===2)return ['farmbuilding_05','farmbuilding_08','restaurant','supermarket_a'][Math.floor(rnd(id,43)*4)];
  return ['bank','postoffice','supermarket_a','cheesemarket'][Math.floor(rnd(id,43)*4)];
}
const walls=['#e7c69a','#dba67f','#e9d7b4','#f5c993','#c68163','#b8cbc1','#c59378','#f0cfaa'];
const shops=['#b3513b','#17837f','#dc9641','#728f66','#c5774e'];
import {trafficAt, signalAt, radarAt} from './traffic.js';
import {regionAt,REGION_NAMES,isWilderness,landscapeAt,CITY_PLAZAS,nearestHub,CITY_HUBS} from './regions.js';
import {placeAt} from './places.js';
import {ruralHeight,ruralRoadHeight,regionalRoadHeight,ruralRoadCurve,ruralRoadDistance,riverCenter,riverZCenter,riverDistance,cityTerrainHeight,surfaceHeight} from './rural.js';
import {interiorRoadDistance,interiorSegmentsAt,interiorJunctions,centerUrbanLots} from './interior.js';
import {regionalSegmentsAt} from './regional.js';
function elevateCityMesh(m,i,j,worldSeed){for(let at=0;at<m.data.length;at+=6)m.data[at+1]+=cityTerrainHeight(worldSeed,i*60+m.data[at],j*60+m.data[at+2]);return m}
function ruralDistrict(i,j,seed,worldSeed,cityModels){
  const m=mesh(),ox=i*60,oz=j*60;
  const zone=landscapeAt(i,j,worldSeed);
  const h=(x,z)=>ruralHeight(worldSeed,ox+x,oz+z);
  const road=(x,z)=>ruralRoadHeight(worldSeed,ox+x,oz+z)+.045;
  const surface=(x,z)=>{
    const ax=Math.floor(x/5)*5,az=Math.floor(z/5)*5,u=(x-ax)/5,v=(z-az)/5;
    const a=h(ax,az),b=h(ax+5,az),c=h(ax+5,az+5),d=h(ax,az+5);
    return u>=v?a+(b-a)*u+(c-b)*v:a+(c-d)*u+(d-a)*v;
  };
  for(let z=0;z<60;z+=5)for(let x=0;x<60;x+=5){
    const roadHere=ruralRoadDistance(ox+x+2.5,oz+z+2.5)<10;
    const color=zone==='mountains'?'#9b795d':zone==='farmland'?'#9a9b55':zone==='industrial'||zone==='quarry'?'#8c8b78':zone==='wetland'?'#73977b':hash(i*60+x,j*60+z,seed)>.54?'#789b62':'#84a766';
    m.quad([x,h(x,z),z],[x+5,h(x+5,z),z],[x+5,h(x+5,z+5),z+5],[x,h(x,z+5),z+5],color);
  }
  const rivers=[[[0,6.4],[1.2,6.1],[2.8,6.5],[3.6,7.1],[4.8,7],[5.9,6.3],[6.8,5.9],[7.8,5.5],[9,5.2],[10.1,5.5],[11.5,6.1],[12.4,7],[13.6,7.4],[15.9,7.8]],[[12.1,-.1],[12.5,1.4],[13.1,2.8],[13.3,4.4],[12.9,5.9],[13.1,7.2],[13.6,8.1],[13.3,9.5],[13.8,11],[14.7,12.2],[15.4,13.6],[16.1,14.1]],[[8.4,12.5],[9.5,13],[10.6,13.7],[11.4,14.2],[12.2,14.5],[13,14.3],[14.1,14.6],[15.2,15.4]]];
  for(const line of rivers)for(let n=1;n<line.length;n++){
    const a={x:(line[n-1][0]-8)*480,z:(line[n-1][1]-8)*480},b={x:(line[n][0]-8)*480,z:(line[n][1]-8)*480};
    const length=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.ceil(length/12);
    for(let step=0;step<steps;step++){
      const t=step/steps,u=(step+1)/steps,ax=a.x+(b.x-a.x)*t,az=a.z+(b.z-a.z)*t,bx=a.x+(b.x-a.x)*u,bz=a.z+(b.z-a.z)*u;
      if(Math.max(ax,bx)<ox-13||Math.min(ax,bx)>ox+73||Math.max(az,bz)<oz-13||Math.min(az,bz)>oz+73)continue;
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)||1,nx=-dz/len*11,nz=dx/len*11;
      const endY=h(bx,bz)-.16;
      m.quad([ax-ox+nx,h(ax,az)-.14,az-oz+nz],[bx-ox+nx,endY,bz-oz+nz],[bx-ox-nx,endY,bz-oz-nz],[ax-ox-nx,h(ax,az)-.14,az-oz-nz],'#468e9b');
      m.quad([ax-ox+nx*.72,h(ax,az)-.1,az-oz+nz*.72],[bx-ox+nx*.72,endY+.02,bz-oz+nz*.72],[bx-ox-nx*.72,endY+.02,bz-oz-nz*.72],[ax-ox-nx*.72,h(ax,az)-.1,az-oz-nz*.72],'#5aaab4');
    }
  }
  const appendGroundRoad=(x1,z1,x2,z2,width,asset='road_a_02',yFn=road)=>{
    const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz)||1,angle=Math.atan2(dz,dx),info=cityModels?.manifest.models[asset];
    if(info)appendCityAsset(m,cityModels,asset,(x1+x2)/2-ox,(yFn(x1,z1)+yFn(x2,z2))/2,(z1+z2)/2-oz,length,width,angle,true);
  };
  for(let p=0;p<60;p+=15){
    const a=ruralRoadCurve(oz+p),b=ruralRoadCurve(oz+p+15);
    const c=ruralRoadCurve(ox+p),d=ruralRoadCurve(ox+p+15);
    appendGroundRoad(a,p,b,p+15,14);
    appendGroundRoad(p,c,p+15,d,14);
  }
  for(const segment of regionalSegmentsAt(i,j)){
    const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=Math.hypot(dx,dz)||1,nx=-dz/length*segment.width,nz=dx/length*segment.width;
    const ax=segment.ax-ox,az=segment.az-oz,bx=segment.bx-ox,bz=segment.bz-oz;
    const ay=regionalRoadHeight(worldSeed,segment.ax,segment.az)+.08,by=regionalRoadHeight(worldSeed,segment.bx,segment.bz)+.08;
    const angle=Math.atan2(dz,dx),asset='road_b_04';
    appendCityAsset(m,cityModels,asset,(segment.ax+segment.bx)/2-ox,(ay+by)/2,(segment.az+segment.bz)/2-oz,length,segment.width*2,angle,true);
  }
  if(zone==='airport'){
    const gx=i/8+8,gz=j/8+8;
    if(gx<2.9&&gz>13.7){
      for(let z=0;z<60;z+=12)appendCityAsset(m,cityModels,'road_b_04',30,road(30,z+6)+.08,z+6,60,18,0,true);
    }
  }
  if(zone==='industrial'){
    if((i+j)%3===0)appendCityAsset(m,cityModels,['factorybuilding_a','factorybuilding_b','factorybuilding_c'][Math.abs(i+j)%3],30,h(30,30)+.04,30,48,48,(i%2)*Math.PI/2);
  }
  if(zone==='farmland'){
    for(let k=0;k<10;k++){const x=6+k*5;for(let z=3;z<58;z+=8)appendCityAsset(m,cityModels,plantAsset(k+z),x,h(x,z),z,2.2,2.2)}
    if((i+j)%4===0)appendCityAsset(m,cityModels,(i+j)%2?'farmbuilding_05':'farmbuilding_08',30,h(30,30)+.04,30,23,23);
  }
  const crossing=riverCenter(ox+30,oz)-ox;
  const vegetation=zone==='mountains'?9:zone==='wetland'?16:zone==='farmland'||zone==='industrial'||zone==='quarry'?5:30;
  for(let n=0;n<vegetation;n++){
    const x=9+hash(i*31+n,j*17,seed)*45,z=9+hash(i*13,j*41+n,seed)*45;
    if(ruralRoadDistance(ox+x,oz+z)<10||riverDistance(ox+x,oz+z)<14)continue;
    const y=surface(x,z),tree=n%4===0,asset=tree?treeAsset(i*13+n):plantAsset(i*7+n);
    appendCityAsset(m,cityModels,asset,x,y,z,tree?4:2.5,tree?4:2.5);
  }
  if(['forest','wetland','farmland','mountains'].includes(zone))for(let n=0;n<55;n++){
    const x=3+hash(i*47+n,j*23,seed)*54,z=3+hash(i*17,j*37+n,seed)*54;
    if(ruralRoadDistance(ox+x,oz+z)<12||riverDistance(ox+x,oz+z)<16)continue;
    const y=surface(x,z);
    appendCityAsset(m,cityModels,grassAsset(i*59+n),x,y,z,1.5,1.5);
  }
  if(isWilderness(regionAt(i,j,worldSeed))&&hash(i,j,seed)>.72){
    const x=6+hash(j,i,seed)*48,z=6+hash(i,j+4,seed)*48;
    if(ruralRoadDistance(ox+x,oz+z)>12&&riverDistance(ox+x,oz+z)>16){const y=surface(x,z);m.beam([x,y,z],[x,y+5.2,z],.105,'#755c3f');m.beam([x-1.1,y+4.6,z],[x+1.1,y+4.6,z],.07,'#755c3f')}
  }
  return m;
}
function civicCampus(m,name,cityModels){
  const upper=name.toUpperCase(),asset=upper.includes('AEROPORTO')||upper.includes('BOMBEIROS')?'government_a':cityBuildingAsset(5,upper,()=>.5,1)||'government_a';
  const size=asset==='nationalstadium'?[112,76]:asset==='hospital_a'?[54,46]:[48,42];
  appendCityAsset(m,cityModels,asset,30,.03,30,size[0],size[1]);
}
function centerStructure(m,lot,worldSeed,region,cityModels){
  const {x,z,width:w,depth:d}=lot;
  if(lot.kind==='house'){
    const asset=`house_${String(1+Math.floor(lot.rank*10)).padStart(2,'0')}`;
    appendCityAsset(m,cityModels,asset,x,.03,z,w,d);return;
  }
  const labelAsset=lot.label?cityBuildingAsset(region,lot.label,()=>lot.rank,1):'';
  const asset=labelAsset||region===0?labelAsset||`highlivingbuilding_${'abcd'[Math.floor(lot.rank*4)]}`:region===3?['farmbuilding_05','farmbuilding_08','restaurant','supermarket_a'][Math.floor(lot.rank*4)]:region===4?['restaurant','bank','postoffice','supermarket_b'][Math.floor(lot.rank*4)]:['bank','postoffice','supermarket_a','cheesemarket'][Math.floor(lot.rank*4)];
  appendCityAsset(m,cityModels,asset,x,.03,z,w,d);
}
function district(i,j,seed,worldSeed,cityModels) {
  const m=mesh(), {box,quad,triangle,beam,oval}=m;
  const rnd=(a,b)=>hash(i*53+a,j*61+b,seed);
  const region=regionAt(i,j,worldSeed);
  if(isWilderness(region))return ruralDistrict(i,j,seed,worldSeed,cityModels);
  const ground=['#cfb99b','#aaa995','#91a88d','#c5af84','#ac9c88','#d3c8aa'][region];
  box(30,-.22,30,60,.2,60,region===3?ground:region===4?'#9c8260':'#69747a');
  if(![0,3,4,5].includes(region)){
    box(30,-.02,30,44,.28,44,ground);
    const ox=i*60,oz=j*60;
    for(const segment of interiorSegmentsAt(worldSeed,i,j)){
      const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=Math.hypot(dx,dz)||1,angle=Math.atan2(dz,dx);
      appendCityAsset(m,cityModels,segment.kind==='street'?'road_a_02':'road_b_04',(segment.ax+segment.bx)/2-ox,.04,(segment.az+segment.bz)/2-oz,length+.25,segment.width*2,angle,true);
    }
    for(const junction of interiorJunctions(worldSeed,i,j))if(Math.floor(junction.x/60)===i&&Math.floor(junction.z/60)===j)appendCityAsset(m,cityModels,'road_c_01',junction.x-ox,.045,junction.z-oz,junction.width*2,junction.width*2,0,true);
  }else{
    const ox=i*60,oz=j*60;
    for(const segment of interiorSegmentsAt(worldSeed,i,j)){
      const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=Math.hypot(dx,dz)||1,angle=Math.atan2(dz,dx);
      const asset=segment.kind==='street'?'road_a_02':'road_b_04';
      appendCityAsset(m,cityModels,asset,(segment.ax+segment.bx)/2-ox,.04,(segment.az+segment.bz)/2-oz,length+.25,segment.width*2,angle,true);
    }
    for(const junction of interiorJunctions(worldSeed,i,j)){
      if(Math.floor(junction.x/60)!==i||Math.floor(junction.z/60)!==j)continue;
      appendCityAsset(m,cityModels,'road_c_01',junction.x-ox,.045,junction.z-oz,junction.width*2,junction.width*2,0,true);
    }
  }
  if(region===4){for(let k=0;k<18;k++){const p=12+rnd(k,29)*35;appendCityAsset(m,cityModels,plantAsset(k),p,.012,2+rnd(k,30)*3,1.5,1.5)}}
  const cityHub=nearestHub(i,j),plaza=CITY_PLAZAS.some(item=>item.city===cityHub.id&&i===cityHub.x+item.dx&&j===cityHub.z+item.dz);
  if(plaza){
    appendCityAsset(m,cityModels,'park_a',30,.06,30,40,24);
    return elevateCityMesh(m,i,j,worldSeed);
  }
  const landmark=placeAt(worldSeed,i,j).toUpperCase();
  if(['HOSPITAL','AEROPORTO','BOMBEIROS','DELEGACIA','ESTÁDIO','ESTADIO'].some(name=>landmark.includes(name))){
    civicCampus(m,landmark,cityModels);
    return elevateCityMesh(m,i,j,worldSeed);
  }
  if([0,3,4,5].includes(region)){
    for(const lot of centerUrbanLots(worldSeed,i,j))centerStructure(m,lot,worldSeed,region,cityModels);
    let treeNo=0;for(const [x,z] of [[9.5,30],[30,9.5],[50.5,30],[30,50.5]])appendCityAsset(m,cityModels,treeAsset((i*17+j*11+treeNo++)%20),x,.03,z,5,5);
    if(i===cityHub.x&&j===cityHub.z)signText(m,cityHub.name.toUpperCase(),[30,2.3,8.1],[1,0]);
    return elevateCityMesh(m,i,j,worldSeed);
  }
  for(let iz=0;iz<2;iz++) for(let ix=0;ix<2;ix++) {
    const id=ix+iz*2,irregular=true;
    const x=20+ix*20+(irregular?(rnd(id,31)-.5)*9:0),z=20+iz*20+(irregular?(rnd(id,32)-.5)*8:0);
    const facility=id===1?landmark:'';
    const w=(irregular?10:13)+rnd(id,1)*(irregular?9:5),l=(irregular?9:13)+rnd(id,2)*(irregular?10:5);
    if(interiorRoadDistance(worldSeed,i*60+x,j*60+z)<Math.max(w,l)*.62+4)continue;
    if(landmark.includes('AEROPORTO')&&id>1)continue;
    if(region===3 && id>1 && rnd(id,33)>.42)continue;
    if(region===5 && id>1 && rnd(id,33)>.72)continue;
    const assetName=cityBuildingAsset(region,facility,rnd,id);
    appendCityAsset(m,cityModels,assetName,x,.26,z,w*.9,l*.9,0);
  }
  let treeNo=0;for(const [x,z] of [[9.5,30],[30,9.5],[50.5,30],[30,50.5]])appendCityAsset(m,cityModels,treeAsset((i*17+j*11+treeNo++)%20),x,.03,z,5,5);
  if([0,3,4,5].includes(region)){signText(m,REGION_NAMES[region].toUpperCase(),[30,2.3,8.1],[1,0]);return elevateCityMesh(m,i,j,worldSeed)}
  // Utility cables follow the same anchors in neighbouring districts.
  beam([9,.25,9],[9,9.4,9],.22,'#937d69');
  box(9,8.9,9,3,.19,.25,'#685a50');
  for(const dx of [-1,1]) {
    beam([9+dx,9.1,9],[9+dx,8.1,39],.045,'#534c48',3);
    beam([9+dx,8.1,39],[9+dx,9.1,69],.045,'#534c48',3);
  }
  beam([9,7.8,9],[6,8.1,9],.09,'#827566');
  box(6,7.88,9,1.1,.26,.45,'#f3d6a4');
  beam([9.5,.2,9.5],[9.5,5.1,9.5],.13,'#303b36');
  box(9.5,4.8,9.5,.55,1.15,.38,'#222d29');
  beam([radarAt(i*60,j*60)-i*60,.2,9.5],[radarAt(i*60,j*60)-i*60,4,9.5],.12,'#626b67');
  box(radarAt(i*60,j*60)-i*60,4,9.5,.75,.52,.55,'#424f51');
  box(radarAt(i*60,j*60)-i*60,2.5,9.5,.12,1,.85,'#f4f1df');
  signText(m,'30',[radarAt(i*60,j*60)-i*60,2.66,9.95],[1,0]);
  signText(m,REGION_NAMES[region].toUpperCase(),[30,2.3,8.1],[1,0]);
  return elevateCityMesh(m,i,j,worldSeed);
}
function bicycle(m,steer=0) {
  const {beam,oval,box}=m;
  for(const z of [-.79,.79]) {
    for(let i=0;i<16;i++) {
      const at=k=>[z>0?steer*.24:0,.48+.47*Math.cos(k*TAU/16),z+.47*Math.sin(k*TAU/16)];
      beam(at(i),at(i+1),.061,'#262d34',5);
      if(i%2===0) beam([z>0?steer*.24:0,.48,z],at(i),.012,'#adafb0',3);
    }
  }
  const a=[0,.48,-.79],b=[0,.48,0],c=[0,1.04,-.27],d=[0,1.07,.58];
  for(const [u,v] of [[a,b],[a,c],[b,c],[b,d],[c,d],[d,[0,.48,.79]]]) beam(u,v,.054,'#eb8a39');
  beam(c,[0,1.17,-.32],.048,'#414e50');
  oval(0,1.17,-.32,.18,.06,.22,'#353333');
  beam(d,[steer*.18,1.28,.57],.04,'#4d595a');
  beam([-.33+steer*.18,1.27,.57-.16*steer],[.33+steer*.18,1.27,.57+.16*steer],.041,'#453b38');
  box(0,.43,-1.24,.14,.08,.06,'#d25843');
}
function courier(m,ride,phase,shirt='#ef8e44',skin='#a7694a',civilian=false,variant=0,bagColor='#df6434'){
  const {oval,beam,box}=m, hip=ride?1.28:1.0,lean=ride?.16:0;
  oval(0,hip+.29,lean,.29,.42,.21,shirt);
  oval(0,hip+.85,lean+.05,.194,.237,.185,skin);
  oval(0,hip+.99,lean+.045,.21,.126,.2,variant%2?'#51423b':'#384b4b');
  if(civilian){
    if(variant%2)oval(0,hip+.71,lean-.12,.21,.31,.2,'#3c3338');
    if(variant%3===0)box(0,hip-.16,lean,.63,.35,.42,shirt);
  }else{
    box(0,hip+.96,lean+.19,.3,.027,.19,'#3d5550');
    box(0,hip+.01,lean-.29,.56,.64,.46,bagColor);
    box(0,hip+.6,lean-.29,.59,.095,.49,bagColor);
    box(0,hip+.21,lean-.525,.41,.068,.016,'#f8cc76');
  }
  for(const sign of [-1,1]){
    const motion=Math.sin(phase)*sign;
    const shoulder=[sign*.245,hip+.54,lean], elbow=[sign*.34,hip+.24,ride?.32:motion*.13];
    const hand=[sign*.32,ride?1.29:hip+.03,ride?.57:motion*.22];
    beam(shoulder,elbow,.097,shirt); beam(elbow,hand,.065,skin); oval(...hand,.071,.073,.068,skin);
    const knee=[sign*.18,ride?.81+motion*.12:.55,ride?.3+motion*.14:motion*.15];
    const foot=[sign*.18,ride?.5+motion*.17:.13+Math.max(0,motion)*.13,ride?-.02+Math.cos(phase)*sign*.18:motion*.22];
    beam([sign*.15,hip,0],knee,.126,'#344956'); beam(knee,foot,.087,'#3d5260');
    oval(...foot,.112,.09,.18,'#eee1c7');
  }
}
function car(m,paint,plate='NC0000') {
  const {quad,box,beam}=m;
  box(0,.55,0,1.83,.64,3.95,paint);
  // Sloping windscreen and rear hatch connect the beltline to a narrower roof.
  const belt=[[-.85,1.19,-1.55],[.85,1.19,-1.55],[.85,1.19,1.09],[-.85,1.19,1.09]];
  const roof=[[-.70,1.89,-1.03],[.70,1.89,-1.03],[.70,1.89,.45],[-.70,1.89,.45]];
  for(let k=0;k<4;k++){
    const next=(k+1)%4;
    quad(belt[k],belt[next],roof[next],roof[k],k%2?'#4d6972':'#729195');
    beam(belt[k],roof[k],.055,paint,4);
  }
  box(0,1.89,-.29,1.47,.09,1.56,paint);
  for(const side of [-1,1]){
    beam([.85*side,1.19,-.39],[.70*side,1.89,-.39],.045,'#383f41',4);
    box(.908*side,.97,-.28,.065,.055,.24,'#ddd0b9');
    box(.96*side,1.2,.55,.25,.15,.18,paint);
  }
  box(0,.51,1.94,1.82,.15,.14,'#515858');
  box(0,.51,-1.95,1.82,.15,.14,'#515858');
  box(0,.68,-1.986,.42,.13,.018,'#e8dbc2');
  box(0,.68,2.02,.74,.23,.04,'#f0eee1');
  signText(m,plate,[0,.735,2.055],[1,0],.022);
  for(const x of [-.86,.86]) for(const z of [-1.22,1.22]) {
    m.oval(x,.49,z,.145,.39,.39,'#354048');
    m.oval(x*1.13,.49,z,.045,.19,.19,'#a9aba5');
  }
  for(const x of [-.63,.63]) {
    m.box(x,.82,1.99,.46,.21,.04,'#ffe7aa');
    m.box(x,.82,-1.99,.42,.19,.04,'#be5948');
  }
}
function largeVehicle(m,kind,paint,plate){
  const bus=kind==='bus',length=bus?8.4:7.1,height=bus?2.5:2.7;
  m.box(0,.45,0,2.25,height,length,paint);
  m.box(0,1.25,length/2+.035,1.8,.92,.06,'#425e65');
  m.box(0,1.15,-length/2-.035,1.85,.8,.06,'#4c6267');
  for(const side of [-1,1]){
    for(const z of [-length*.3,-length*.05,length*.2])m.box(side*1.145,1.45,z,.055,.65,1.3,bus?'#638991':'#8f8177');
    for(const z of [-length*.33,length*.31])m.oval(side*1.1,.46,z,.12,.4,.42,'#2c3438',10);
  }
  if(!bus)m.box(0,.55,-1.1,2.1,1.95,length*.55,'#b7aca0');
  m.box(0,.56,length/2+.07,1,.28,.06,'#f0eee1');
  signText(m,plate,[0,.625,length/2+.11],[1,0],.024);
}
function makeScene(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true});
  if(!gl) throw Error('A renderização da cidade requer WebGL.');
  const vs='attribute vec3 point,color; uniform vec3 eye,offset; uniform vec2 heading,spin; uniform float pitch,grade,aspect,atmosphere,clock; varying vec3 tint; varying float fog; varying vec3 surface; void main(){float plant=step(color.r,.23)*step(.42,color.g);float breeze=sin(clock*1.55+(point.x+offset.x)*.16+(point.z+offset.z)*.12);vec3 q=point;q.x+=breeze*.15*plant;q.z+=cos(clock*1.2+(point.x+offset.x)*.11)*.08*plant;float ly=q.y*cos(grade)+q.z*sin(grade);float lz=q.z*cos(grade)-q.y*sin(grade);vec3 p=vec3(q.x*spin.y+lz*spin.x,ly,lz*spin.y-q.x*spin.x)+offset-eye;float d=dot(p.xz,heading);float u=p.x*heading.y-p.z*heading.x;float z=d*cos(pitch)-p.y*sin(pitch);float y=p.y*cos(pitch)+d*sin(pitch);gl_Position=vec4(u*1.65/aspect,y*1.65,z*1.0004-.22,z);tint=color;surface=q+offset;fog=smoothstep(66.,280.,z)*atmosphere;}';
  const fs='precision mediump float; varying vec3 tint,surface; varying float fog; float grain(vec3 p){return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453);} void main(){float fine=grain(surface*8.)-.5; float broad=grain(surface*1.4)-.5; vec3 material=tint*(1.+fine*.075+broad*.055); gl_FragColor=vec4(mix(material,vec3(.90,.77,.65),fog*.86),1.);}';
  function shader(type,source) {
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const uniforms=Object.fromEntries(['eye','offset','heading','spin','pitch','grade','aspect','atmosphere','clock'].map(n=>[n,gl.getUniformLocation(p,n)]));
  const attrs=['point','color'].map(n=>gl.getAttribLocation(p,n));
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  function upload(m) {
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);
    return {buf,count:m.data.length/6};
  }
  function render(obj,x,y,z,a=0,grade=0) {
    gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);
    attrs.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,3,gl.FLOAT,false,24,i*12);});
    gl.uniform3f(uniforms.offset,x,y,z);gl.uniform2f(uniforms.spin,Math.sin(a),Math.cos(a));gl.uniform1f(uniforms.grade,grade);
    gl.drawArrays(gl.TRIANGLES,0,obj.count);
  }
  const bikes=Array.from({length:9},(_,i)=>{const m=mesh();bicycle(m,(i-4)/4);return upload(m)});
  const motos=Array.from({length:9},(_,i)=>{const m=mesh();bicycle(m,(i-4)/4);m.box(0,.78,-.08,.58,.46,.65,'#454a50');m.box(0,1.02,.32,.62,.25,.68,'#af4a36');return upload(m)});
  const cars=['#db9256','#a8c6bf','#be6857','#d6c8a8'].map(c=>{const m=mesh();car(m,c);return upload(m);});
  const police=mesh();car(police,'#e8edf0');police.box(0,1.7,0,.68,.14,.38,'#2762b4');
  const lights=[false,true].map(green=>{const m=mesh();m.beam([0,.05,0],[0,5.45,0],.11,'#343a3d');m.box(0,5.1,.2,.58,1.35,.42,'#272d30');m.oval(0,5.42,.43,.15,.15,.07,green?'#385f37':'#eb463c',8);m.oval(0,4.83,.43,.15,.15,.07,green?'#77e849':'#743c37',8);return upload(m)});
  const marker=mesh();marker.beam([0,.18,0],[0,3.7,0],.06,'#f5ce50');
  marker.oval(0,3.7,0,.42,.55,.42,'#ffbb30');
  const dust=mesh();dust.oval(0,0,0,.3,.16,.26,'#c4aa81',7);
  const airplane=mesh();airplane.beam([0,0,-3],[0,0,3],.48,'#e4e9e6',8);airplane.box(0,0,0,11,.18,1.5,'#e9ede9');airplane.box(0,.25,-2.6,3,.14,.8,'#d7e2e0');airplane.box(0,.65,-2.7,.14,1.2,.8,'#d7e2e0');
  const shadows=mesh();shadows.oval(0,.025,0,.8,.014,1.28,'#535c5c');
  return {gl,p,uniforms,render,upload,cars,vehicles:new Map(),playerPlates:new Map(),police:upload(police),lights,sky:upload(skyline()),bikes,motos,marker:upload(marker),airplane:upload(airplane),dust:upload(dust),shadow:upload(shadows),people:new Map(),chunks:new Map(),cityModels:null};
}
export function draw(canvas,state,time=0) {
  let s=scenes.get(canvas);
  if(!s) {
    s=makeScene(canvas);scenes.set(canvas,s);
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>scenes.delete(canvas));
  }
  const {gl,p,uniforms,render}=s;
  if(gl.isContextLost()) return;
  if(externalCityModels&&s.cityModels!==externalCityModels){for(const chunk of s.chunks.values())gl.deleteBuffer(chunk.buf);s.chunks.clear();s.cityModels=externalCityModels}
  const ratio=Math.min(globalThis.devicePixelRatio||1,1.5);
  const width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height);gl.useProgram(p);gl.uniform1f(uniforms.clock,time/1000);
  gl.clearColor(.83,.82,.74,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const x=state.x||0,z=state.z||0,angle=state.angle||0,view=angle+(state.cameraYaw||0),first=!!state.firstPerson;
  const sin=Math.sin(view),cos=Math.cos(view),back=first?-.17:5.6;
  const groundY=surfaceHeight(state.seed,x,z);
  const slopeAt=(px,pz,direction)=>{
    const dx=Math.sin(direction)*1.3,dz=Math.cos(direction)*1.3;
    return Math.max(-.38,Math.min(.38,Math.atan2(surfaceHeight(state.seed,px+dx,pz+dz)-surfaceHeight(state.seed,px-dx,pz-dz),2.6)));
  };
  gl.uniform3f(uniforms.eye,-back*sin,(first?1.69:2.96)+groundY+(state.height||0)-(state.crouching?.55:0),-back*cos);
  gl.uniform2f(uniforms.heading,sin,cos);gl.uniform1f(uniforms.pitch,first?.035:.155);gl.uniform1f(uniforms.aspect,width/height);
  gl.uniform1f(uniforms.atmosphere,0);render(s.sky,0,0,0);gl.uniform1f(uniforms.atmosphere,1);
  const seed=seedOf(state.seed),cx=Math.floor(x/60),cz=Math.floor(z/60),active=new Set();
  for(let j=cz-3;j<=cz+3;j++) for(let i=cx-3;i<=cx+3;i++) {
    const ox=i*60-x,oz=j*60-z,forward=(ox+30)*sin+(oz+30)*cos;
    if(forward< -61 || Math.abs((ox+30)*cos-(oz+30)*sin)>Math.max(0,forward)*width/height*.65+75) continue;
    const key=seed+','+i+','+j;active.add(key);
    if(!s.chunks.has(key)) s.chunks.set(key,s.upload(district(i,j,seed,state.seed,s.cityModels)));
    render(s.chunks.get(key),ox,0,oz);
  }
  for(const [key,obj] of s.chunks) if(!active.has(key)){gl.deleteBuffer(obj.buf);s.chunks.delete(key);}
  const seconds=state.worldSeconds ?? time/1000;
  render(s.airplane,((seconds*24)%700)-350,88,115,Math.PI/2);
  const traffic=trafficAt(state.seed,x,z,seconds);
  for(const vehicle of traffic.cars){
    const color=Math.abs(seedOf(vehicle.id+state.seed)),plate='NC'+String(color%10000).padStart(4,'0');
    const key=vehicle.id+'|'+vehicle.kind;
    if(!s.vehicles.has(key)){
      const m=mesh(),paint=['#db9256','#a8c6bf','#be6857','#d6c8a8'][color%4];
      if(vehicle.kind==='bus'||vehicle.kind==='truck')largeVehicle(m,vehicle.kind,vehicle.kind==='bus'?'#c8ad62':paint,plate);
      else if(vehicle.kind==='firetruck'){
        largeVehicle(m,'truck','#b93f36',plate);
        m.box(0,3.23,0,1.55,.18,5.7,'#d8ded8');
        for(const side of [-1,1])m.box(side*1.14,1.25,0,.045,.34,5.2,'#f0ce72');
        m.box(-.42,3.1,-2.5,.5,.18,.35,'#376db9');m.box(.42,3.1,-2.5,.5,.18,.35,'#e5433e');
      }else if(vehicle.kind==='ambulance'){
        largeVehicle(m,'truck','#e9eeea',plate);
        m.box(0,1.65,3.64,1.2,.3,.08,'#c54843');m.box(0,1.65,3.65,.3,1.1,.08,'#c54843');
        for(const side of [-1,1]){m.box(side*1.15,1.4,0,.045,.3,5,'#c54843');m.box(side*.4,3.22,-2,.36,.18,.4,side<0?'#3a69b0':'#d94b47')}
      }else if(vehicle.kind==='police'){
        car(m,'#e7ecea',plate);m.box(0,1.22,0,1.9,.3,3.1,'#315578');
        m.box(-.28,2.02,-.25,.36,.17,.32,'#376bb7');m.box(.28,2.02,-.25,.36,.17,.32,'#d44343');
      }
      else if(vehicle.kind==='motorcycle'){
        bicycle(m,0);m.box(0,.79,.05,.5,.45,.66,paint);
        m.box(0,.75,-1.28,.46,.22,.07,'#f1ead5');signText(m,plate,[0,.77,-1.32],[1,0],.024);
        const bag=['#e1bb3b','#be4c41','#4f9c5c'][color%3];
        courier(m,true,0,'#4b6572','#a16c50',false,0,bag);
      }else {
        car(m,paint,plate);
        if(color%11===0){m.box(-.22,1.42,0,.25,.1,.22,'#3158ad');m.box(.22,1.42,0,.25,.1,.22,'#c33d3d');}
      }
      s.vehicles.set(key,s.upload(m));
      if(s.vehicles.size>120){const oldest=s.vehicles.keys().next().value;gl.deleteBuffer(s.vehicles.get(oldest).buf);s.vehicles.delete(oldest)}
    }
    const direction=Number.isFinite(vehicle.angle)?vehicle.angle:vehicle.axis==='x'?-Math.PI/2:0;
    render(s.vehicles.get(key),vehicle.x-x,surfaceHeight(state.seed,vehicle.x,vehicle.z),vehicle.z-z,direction,slopeAt(vehicle.x,vehicle.z,direction));
  }
  for(const city of CITY_HUBS)for(const junction of interiorJunctions(state.seed,city.x,city.z)){
    if(Math.abs(junction.x-x)>235||Math.abs(junction.z-z)>235)continue;
    const px=junction.x+Math.cos(junction.angle)*(junction.width+2.5),pz=junction.z-Math.sin(junction.angle)*(junction.width+2.5),signal=signalAt(junction.x,junction.z,seconds,state.seed);
    if(signal.valid)render(s.lights[Number(signal.verticalGreen)],px-x,surfaceHeight(state.seed,px,pz),pz-z,junction.angle);
  }
  function person(ride,frame,shirt,skin,civilian=false,variant=0) {
    const key=[ride,frame,shirt,skin,civilian,variant].join(',');
    if(!s.people.has(key)){const m=mesh();courier(m,ride,frame*TAU/12,shirt,skin,civilian,variant);s.people.set(key,s.upload(m));}
    return s.people.get(key);
  }
  const walkingFrame=Math.floor(seconds*6)%12;
  const pedestrianShirts=['#598987','#c27c61','#7390b9','#d6b05e','#936c91'];
  for(const pedestrian of traffic.pedestrians) render(person(false,walkingFrame,pedestrianShirts[pedestrian.variant%pedestrianShirts.length],pedestrian.variant%2?'#c58a65':'#8d644d',true,pedestrian.variant),pedestrian.x-x,.02+surfaceHeight(state.seed,pedestrian.x,pedestrian.z),pedestrian.z-z);
  const riding=!!state.riding,move=Math.abs(state.speed||0)>.05;
  const playerPlate=state.vehiclePlates?.[state.vehicle];
  function renderPlayerPlate(){
    if(!riding||!['motorcycle','car'].includes(state.vehicle)||!playerPlate)return;
    const key=state.vehicle+'|'+playerPlate;
    if(!s.playerPlates.has(key)){
      const m=mesh(),car=state.vehicle==='car';
      signText(m,playerPlate,[0,car ? .74 : .77,car ? 2.1 : -1.38],[1,0],.021);
      s.playerPlates.set(key,s.upload(m));
    }
    render(s.playerPlates.get(key),0,groundY+(state.height||0),0,angle);
  }
  if(riding && Math.abs(state.speed||0)>2 && [3,4].includes(regionAt(cx,cz,state.seed))){
    for(let k=0;k<9;k++){
      const age=(seconds*2+k/9)%1;
      const behind=1+age*3;
      render(s.dust,-Math.sin(angle)*behind+Math.sin(k*8.2)*age*.8,.22+age*.55,-Math.cos(angle)*behind+Math.cos(k*4.7)*age*.8);
    }
  }
  if(!first) {
    render(s.shadow,0,groundY,0,angle);
    const steering=Math.max(0,Math.min(8,Math.round(((state.steer||0)+1)*4)));
    if(riding)render(state.vehicle==='car'?s.cars[0]:state.vehicle==='motorcycle'?s.motos[steering]:s.bikes[steering],0,groundY+(state.height||0),0,angle,slopeAt(x,z,angle));
    renderPlayerPlate();
    if(!riding||state.vehicle!=='car')render(person(riding,move?Math.floor(seconds*8)%12:0,state.shirt||'#ef8e44',state.skin||'#a7694a'),0,groundY+(state.height||0)-(state.crouching?.4:0),0,angle);
  } else if(riding){render(state.vehicle==='car'?s.cars[0]:state.vehicle==='motorcycle'?s.motos[4]:s.bikes[4],0,groundY+(state.height||0),0,angle,slopeAt(x,z,angle));renderPlayerPlate()}
  for(const peer of state.peers||[]) {
    if(!Number.isFinite(peer.x)||!Number.isFinite(peer.z)||Math.hypot(peer.x-x,peer.z-z)>200) continue;
    const peerY=surfaceHeight(state.seed,peer.x,peer.z);
    render(s.shadow,peer.x-x,peerY,peer.z-z,peer.angle);
    const peerVehicle=['bicycle','bicycle-pro','motorcycle','car'].includes(peer.vehicle)?peer.vehicle:'bicycle';
    if(peer.riding) render(peerVehicle==='car'?s.cars[0]:peerVehicle==='motorcycle'?s.motos[4]:s.bikes[4],peer.x-x,peerY,peer.z-z,peer.angle,slopeAt(peer.x,peer.z,peer.angle));
    if(!peer.riding||peerVehicle!=='car')render(person(!!peer.riding,0,'#469f9e','#ac795c'),peer.x-x,peerY,peer.z-z,peer.angle);
  }
  if(state.target && Number.isFinite(state.target.x)&&Number.isFinite(state.target.z)) render(s.marker,state.target.x-x,surfaceHeight(state.seed,state.target.x,state.target.z),state.target.z-z);
}
function skyline() {
  const m=mesh(),radius=365,steps=80;
  const at=(i,h,r=radius)=>[Math.sin(i*TAU/steps)*r,h,Math.cos(i*TAU/steps)*r];
  const levels=[[-70,'#f2caa4'],[0,'#f2caa4'],[20,'#eac9ae'],[48,'#d1cfc3'],[92,'#b7cccd'],[165,'#9abfc9'],[330,'#78aabd'],[900,'#78aabd']];
  for(let i=0;i<steps;i++){
    const ridge=j=>15+7*Math.sin(j*TAU/steps*5+.7)+5*Math.sin(j*TAU/steps*9)+2*Math.cos(j*TAU/steps*17);
    for(let k=0;k<levels.length-1;k++) {
      const base=m.data.length;
      m.quad(at(i,levels[k][0]),at(i+1,levels[k][0]),at(i+1,levels[k+1][0]),at(i,levels[k+1][0]),'#ffffff');
      for(let p=base;p<m.data.length;p+=6){
        const color=rgb(m.data[p+1]===levels[k][0]?levels[k][1]:levels[k+1][1]);
        for(let c=0;c<3;c++) m.data[p+3+c]=color[c];
      }
    }
    m.quad(at(i,-20,300),at(i+1,-20,300),at(i+1,ridge(i+1),300),at(i,ridge(i),300),'#9ea99c');
  }
  // All silhouettes are real geometry, including the setting sun and cloud banks.
  m.oval(105,63,295,12,12,12,'#ffe0a0',18);
  for(let k=0;k<17;k++){
    const a=k*TAU/17+.1, y=35+hash(k,4,72)*45;
    for(let j=0;j<3;j++) m.oval(277*Math.sin(a)+j*4,y+j%2,277*Math.cos(a),9+j,1.7+j%2,6,'#f1d9c2',7);
  }
  return m;
}


const alphabet={
  A:['010','101','111','101','101'],B:['110','101','110','101','110'],
  C:['011','100','100','100','011'],D:['110','101','101','101','110'],
  E:['111','100','110','100','111'],F:['111','100','110','100','100'],
  I:['111','010','010','010','111'],L:['100','100','100','100','111'],
  M:['10001','11011','10101','10001','10001'],N:['1001','1101','1011','1001','1001'],
  O:['010','101','101','101','010'],P:['110','101','110','100','100'],
  R:['110','101','110','101','101'],S:['011','100','010','001','110'],
  T:['111','010','010','010','010'],U:['101','101','101','101','111'],
  V:['101','101','101','101','010'],Z:['111','001','010','100','111'],
  G:['011','100','101','101','011'],H:['101','101','111','101','101'],
  J:['001','001','001','101','010'],Q:['010','101','101','111','011'],
  W:['10001','10001','10101','11011','10001'],X:['101','101','010','101','101'],
  Y:['101','101','010','010','010'],
  '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],
  '2':['110','001','010','100','111'],'3':['110','001','010','001','110'],
  '4':['101','101','111','001','001'],'5':['111','100','110','001','110'],
  '6':['011','100','110','101','010'],'7':['111','001','010','010','010'],
  '8':['010','101','010','101','010'],'9':['010','101','011','001','110'],
  ' ':['0','0','0','0','0']
};
function signText(m,word,origin,right,size=.125) {
  word=word.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const scale=size,width=word.split('').reduce((sum,c)=>sum+(alphabet[c]||alphabet[' '])[0].length+1,0);
  let column=-width/2;
  const pos=(u,v)=>[origin[0]+right[0]*u*scale,origin[1]+v*scale,origin[2]+right[1]*u*scale];
  for(const c of word) {
    const glyph=alphabet[c]||alphabet[' '];
    for(let row=0;row<5;row++) for(let col=0;col<glyph[row].length;col++){
      if(glyph[row][col]!=='1') continue;
      const u=column+col,y=4-row;
      m.quad(pos(u,y),pos(u+1,y),pos(u+1,y+1),pos(u,y+1),'#fff1c9');
    }
    column+=glyph[0].length+1;
  }
}



