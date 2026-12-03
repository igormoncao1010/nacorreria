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
function appendCityAsset(m,models,name,x,y,z,maxWidth,maxDepth,rotation=0){
  const model=models?.manifest.models[name];if(!model)return false;
  const scale=Math.min(1.3,maxWidth/model.width,maxDepth/model.depth),cos=Math.cos(rotation),sin=Math.sin(rotation),source=models.vertices,end=model.offset+model.count;
  for(let at=model.offset;at<end;at+=6){const lx=source[at]*scale,lz=source[at+2]*scale;m.data.push(x+lx*cos-lz*sin,y+source[at+1]*scale,z+lx*sin+lz*cos,source[at+3],source[at+4],source[at+5])}
  return true;
}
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
  return '';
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
    const color=roadHere?'#93734f':zone==='mountains'?'#9b795d':zone==='farmland'?'#9a9b55':zone==='industrial'||zone==='quarry'?'#8c8b78':zone==='wetland'?'#73977b':hash(i*60+x,j*60+z,seed)>.54?'#789b62':'#84a766';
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
  for(let p=0;p<60;p+=3){
    const a=ruralRoadCurve(oz+p),b=ruralRoadCurve(oz+p+3);
    const c=ruralRoadCurve(ox+p),d=ruralRoadCurve(ox+p+3);
    m.quad([a-7,road(a-7,p),p],[a,road(a,p),p],[b,road(b,p+3),p+3],[b-7,road(b-7,p+3),p+3],'#9d7850');
    m.quad([a,road(a,p),p],[a+7,road(a+7,p),p],[b+7,road(b+7,p+3),p+3],[b,road(b,p+3),p+3],'#9d7850');
    m.quad([p,road(p,c-7),c-7],[p,road(p,c),c],[p+3,road(p+3,d),d],[p+3,road(p+3,d-7),d-7],'#9d7850');
    m.quad([p,road(p,c),c],[p,road(p,c+7),c+7],[p+3,road(p+3,d+7),d+7],[p+3,road(p+3,d),d],'#9d7850');
    m.quad([a-10,h(a-10,p),p],[a-7,road(a-7,p),p],[b-7,road(b-7,p+3),p+3],[b-10,h(b-10,p+3),p+3],'#836a49');
    m.quad([a+7,road(a+7,p),p],[a+10,h(a+10,p),p],[b+10,h(b+10,p+3),p+3],[b+7,road(b+7,p+3),p+3],'#836a49');
    m.quad([p,h(p,c-10),c-10],[p,road(p,c-7),c-7],[p+3,road(p+3,d-7),d-7],[p+3,h(p+3,d-10),d-10],'#856a49');
    m.quad([p,road(p,c+7),c+7],[p,h(p,c+10),c+10],[p+3,h(p+3,d+10),d+10],[p+3,road(p+3,d+7),d+7],'#856a49');
  }
  for(const segment of regionalSegmentsAt(i,j)){
    const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=Math.hypot(dx,dz)||1,nx=-dz/length*segment.width,nz=dx/length*segment.width;
    const ax=segment.ax-ox,az=segment.az-oz,bx=segment.bx-ox,bz=segment.bz-oz;
    const ay=regionalRoadHeight(worldSeed,segment.ax,segment.az)+.08,by=regionalRoadHeight(worldSeed,segment.bx,segment.bz)+.08;
    m.quad([ax+nx,ay,az+nz],[bx+nx,by,bz+nz],[bx-nx,by,bz-nz],[ax-nx,ay,az-nz],'#454b49');
    m.beam([ax,ay+.03,az],[bx,by+.03,bz],.07,'#e7c766');
    if(riverDistance((segment.ax+segment.bx)/2,(segment.az+segment.bz)/2)<35){
      for(const side of [-1,1])m.beam([ax+nx*side,ay+.55,az+nz*side],[bx+nx*side,by+.55,bz+nz*side],.12,'#d4d7cb');
      const mx=(ax+bx)/2,mz=(az+bz)/2,my=(ay+by)/2;
      for(const side of [-1,1]){
        const tx=mx+nx*side*1.12,tz=mz+nz*side*1.12;
        m.beam([tx,-1,tz],[tx,my+13,tz],.3,'#d7d8cf');
        m.beam([tx,my+12,tz],[mx+nx*side,my+.8,mz+nz*side],.08,'#e2e3db');
      }
      m.beam([mx+nx*1.12,my+10,mz+nz*1.12],[mx-nx*1.12,my+10,mz-nz*1.12],.25,'#d7d8cf');
    }
  }
  if(zone==='airport'){
    const gx=i/8+8,gz=j/8+8;
    if(gx<2.9&&gz>13.7){
      for(let z=0;z<60;z+=4)m.quad([0,road(0,z)+.08,z],[60,road(60,z)+.08,z],[60,road(60,z+4)+.08,z+4],[0,road(0,z+4)+.08,z+4],'#555d5d');
      for(let x=0;x<60;x+=6)m.box(x,.16,30,2.8,.06,.35,'#f1eedb');
      if((i+j)%3===0){m.box(30,.3,12,38,10,19,'#c9d4cc');m.box(30,10.5,12,40,.5,21,'#477c88')}
    }
  }
  if(zone==='industrial'){
    if((i+j)%3===0&&!appendCityAsset(m,cityModels,['factorybuilding_a','factorybuilding_b','factorybuilding_c'][Math.abs(i+j)%3],30,h(30,30)+.04,30,48,48,(i%2)*Math.PI/2)){m.box(30,.3,30,43,12,38,'#9b8f7b');m.box(30,12.5,30,45,.5,40,'#655c50');for(const x of [18,25,35,42])m.box(x,5,10,4,8,.2,'#58777a')}
    if((i*3+j)%7===0){m.beam([43,0,43],[43,33,43],2.1,'#77726a');m.oval(43,34,43,3.2,2,3.2,'#b2aaa0')}
  }
  if(zone==='quarry'){
    for(let level=0;level<4;level++){const inset=level*7,y=8+level*5;m.quad([inset,y,0],[60-inset,y,0],[60-inset,y,60],[inset,y,60],level%2?'#918878':'#a0937e')}
    m.box(31,29,30,11,3,8,'#cda24f');m.beam([27,20,30],[27,30,30],.34,'#55534c');m.beam([27,30,30],[35,30,30],.4,'#55534c');
  }
  if(zone==='dam'&&Math.abs(oz+30-2976)<38&&i>=24&&i<=48){
    const y=h(30,30)+.2;
    m.box(30,y+7,30,58,15,10,'#858b87');
    m.box(30,y+14.7,30,58,.45,11,'#d4d5ce');
    for(const x of [8,20,32,44,56])m.box(x,y+8,30,1.2,15,.8,'#59625f');
  }
  if(zone==='farmland'){
    for(let k=0;k<10;k++){const x=6+k*5;for(let z=3;z<58;z+=4)m.beam([x,h(x,z)+.12,z],[x+1.6,h(x+1.6,z+4)+.12,z+4],.08,k%3?'#7f8c3e':'#b49a45')}
    if((i+j)%4===0&&!appendCityAsset(m,cityModels,(i+j)%2?'farmbuilding_05':'farmbuilding_08',30,h(30,30)+.04,30,23,23)){m.box(30,.35,30,16,4,13,'#b58a5e');m.box(30,4.5,30,17,.55,14,'#a75e3e')}
  }
  const crossing=riverCenter(ox+30,oz)-ox;
  if(crossing>15&&crossing<45)for(const side of [-1,1]){
    const z=side*7.8;
    for(let x=crossing-19;x<crossing+19;x+=4){
      const mid=x+2,base=road(mid,ruralRoadCurve(ox+mid)+z);
      m.beam([x,base+.15,ruralRoadCurve(ox+x)+z],[x+4,base+.15,ruralRoadCurve(ox+x+4)+z],.11,'#c9c9b5');
      m.beam([mid,base-.3,ruralRoadCurve(ox+mid)+z],[mid,base+.9,ruralRoadCurve(ox+mid)+z],.08,'#6e756e');
    }
  }
  const vegetation=zone==='mountains'?9:zone==='wetland'?16:zone==='farmland'||zone==='industrial'||zone==='quarry'?5:30;
  for(let n=0;n<vegetation;n++){
    const x=9+hash(i*31+n,j*17,seed)*45,z=9+hash(i*13,j*41+n,seed)*45;
    if(ruralRoadDistance(ox+x,oz+z)<10||riverDistance(ox+x,oz+z)<14)continue;
    const y=surface(x,z),tree=n%4===0;
    if(tree){
      const tall=2.1+hash(i*7+n,j*9,seed)*2;
      m.beam([x,y,z],[x,y+tall,z],.16,'#6a5940');
      m.oval(x,y+tall+.45,z,.95,tall*.52,.9,n%3?'#52784e':'#678c55');
    }else{
      m.oval(x,y+.38,z,.65,.48,.62,n%3?'#62894f':'#769a57',7);
      m.oval(x+.3,y+.28,z-.2,.42,.34,.46,'#567c48',7);
    }
  }
  if(['forest','wetland','farmland','mountains'].includes(zone))for(let n=0;n<55;n++){
    const x=3+hash(i*47+n,j*23,seed)*54,z=3+hash(i*17,j*37+n,seed)*54;
    if(ruralRoadDistance(ox+x,oz+z)<12||riverDistance(ox+x,oz+z)<16)continue;
    const y=surface(x,z),height=.45+hash(i+n,j-n,seed)*.48,width=.045+hash(j+n,i-n,seed)*.055;
    m.blade([x-width,y+.02,z],[x+width,y+.02,z],[x+(hash(i,j+n,seed)-.5)*.12,y+height,z]);
  }
  if(isWilderness(regionAt(i,j,worldSeed))&&hash(i,j,seed)>.72){
    const x=6+hash(j,i,seed)*48,z=6+hash(i,j+4,seed)*48;
    if(ruralRoadDistance(ox+x,oz+z)>12&&riverDistance(ox+x,oz+z)>16){const y=surface(x,z);m.beam([x,y,z],[x,y+5.2,z],.105,'#755c3f');m.beam([x-1.1,y+4.6,z],[x+1.1,y+4.6,z],.07,'#755c3f')}
  }
  return m;
}
function civicCampus(m,name,cityModels){
  const {box,beam,oval}=m;
  if(name.includes('HOSPITAL')){
    if(appendCityAsset(m,cityModels,'hospital_a',30,.28,30,48,42))return;
    box(30,.28,31,36,34,35,'#e8eeeb');
    box(18,.28,28,12,19,40,'#d0e0df');box(43,.28,33,10,23,31,'#f4f5ed');
    for(let floor=1;floor<10;floor++)for(const x of [14,21,30,39,46])box(x,floor*3.15,13.4,3.6,1.7,.13,'#507b87');
    box(30,.3,10,26,4.1,6,'#f0f4ed');box(30,4.4,10,28,.45,7,'#bf4b45');
    box(30,35,31,5,.45,5,'#d54643');box(30,35.4,31,.7,.3,4,'#d54643');
    box(30,34.5,31,12,.1,12,'#78949a');
    signText(m,'HOSPITAL',[30,5.3,6.8],[1,0],.21);
  }else if(name.includes('AEROPORTO')){
    box(30,.26,25,36,11,27,'#b6c9c9');box(30,.28,10,36,8,4,'#537985');
    for(let x=9;x<=51;x+=7)beam([x,.3,7.8],[x,8.2,7.8],.13,'#e4ebe6');
    box(46,11.3,25,5,13,5,'#799aa0');box(46,24.3,25,8,2.6,8,'#47717e');
    box(30,.3,47,40,.12,19,'#4e5959');
    for(let x=8;x<=53;x+=9)box(x,.43,47,3,.025,.28,'#eee7c9');
    for(const [x,z,scale] of [[15,40,1],[30,47,.88],[46,40,.74]]){
      beam([x,.85,z-3*scale],[x,.85,z+3*scale],.38*scale,'#e9eee9');
      box(x,.9,z,7*scale,.18,1.1*scale,'#edf1ed');
      box(x,1.17,z-2.5*scale,1.7*scale,.15,.8*scale,'#b6d0d2');
    }
    for(const x of [12,40]){
      oval(x,1.1,34,.55,.5,.95,'#526b6d');
      beam([x-2,1.8,34],[x+2,1.8,34],.08,'#343f44');
      beam([x,1.8,32],[x,1.8,36],.08,'#343f44');
      beam([x,.9,34],[x,.9,37],.09,'#596b6a');
    }
    signText(m,'AEROPORTO',[30,9,7.7],[1,0],.2);
  }else if(name.includes('ESTÁDIO')||name.includes('ESTADIO')){
    if(appendCityAsset(m,cityModels,'nationalstadium',30,.28,30,118,74))return;
    box(30,.28,30,88,12,60,'#b9b7a6');box(30,12.5,30,84,1,56,'#6b8065');
  }else if(name.includes('DELEGACIA')&&appendCityAsset(m,cityModels,'policestation',30,.28,30,36,34)){
    return;
  }else if(name.includes('BOMBEIROS')){
    box(29,.28,30,35,13,35,'#c06b56');box(44,13.3,30,6,12,7,'#a85043');
    for(const x of [17,29,41]){box(x,.29,12.3,9,8,.28,'#74443a');box(x,8.4,12.1,9,.45,.5,'#eee3c6')}
    signText(m,'BOMBEIROS',[29,10.3,11.8],[1,0],.19);
  }else{
    box(30,.28,30,36,15,34,'#dfe5e4');box(30,15.3,30,37,.6,35,'#315478');
    box(30,.29,12.6,19,6,.5,'#45677c');
    for(const x of [16,24,36,44])for(const y of [8,12])box(x,y,12.3,3.5,2,.2,'#628592');
    signText(m,'DELEGACIA',[30,6.8,12.0],[1,0],.19);
  }
}
function centerStructure(m,lot,worldSeed){
  const {box,quad,triangle,beam}=m,x=lot.x,z=lot.z,w=lot.width,d=lot.depth,front=z-d/2-.12;
  const houseWalls=['#e8d5b6','#d6b08a','#e6c7a1','#d9c9a7','#c4d0c0'];
  const roofs=['#a84f39','#bb6447','#8f493c','#c1774c'];
  if(lot.kind==='house'){
    const wall=houseWalls[Math.floor(lot.rank*houseWalls.length)],roof=roofs[Math.floor((lot.rank*13%1)*roofs.length)];
    const floors=lot.rank>.72?2:1,height=floors===2?6.1:4.3,top=.34+height,ridge=top+1.45;
    box(x,.12,z,w+1.6,.24,d+1.6,'#b9aa8d');
    box(x,.28,z,w,height,d,wall);
    quad([x-w/2,top,z-d/2],[x-w/2,ridge,z],[x+w/2,ridge,z],[x+w/2,top,z-d/2],roof);
    quad([x-w/2,top,z+d/2],[x+w/2,top,z+d/2],[x+w/2,ridge,z],[x-w/2,ridge,z],roof);
    triangle([x-w/2,top,z-d/2],[x-w/2,ridge,z],[x-w/2,top,z+d/2],wall);
    triangle([x+w/2,top,z-d/2],[x+w/2,top,z+d/2],[x+w/2,ridge,z],wall);
    box(x,1.34,front,.95,2.05,.2,'#725343');
    box(x+.27,1.4,front-.12,.07,.07,.05,'#d8b968');
    for(const side of [-1,1]){
      box(x+side*w*.27,1.75,front,1.35,1.25,.2,'#52717a');
      box(x+side*w*.27,1.75,front-.13,1.48,.1,.08,'#eee2c7');
      box(x+side*w*.27,1.75,front-.13,.1,1.35,.08,'#eee2c7');
      box(x+side*w*.27,.31,z+d*.2,1.35,1.25,.2,'#52717a');
    }
    box(x,.48,front-.8,2.4,.16,1.35,'#d5c7ad');
    box(x,.055,z-d/2-3.15,1.25,.08,4.6,'#c9bda4');
    return;
  }
  const tower=lot.radius<150;
  const floors=tower?9+Math.floor(lot.rank*5):4+Math.floor(lot.rank*5),height=floors*3.15,top=.38+height;
  const facades=['#c6c6b9','#d9c7a9','#b9cbc4','#c8b1a0','#b9c2c4','#d9d4c6'];
  const trims=['#d2b277','#819a91','#d1d4cc','#a66e56'];
  const facade=facades[Math.floor(lot.rank*facades.length)],trim=trims[Math.floor((lot.rank*7%1)*trims.length)];
  box(x,.12,z,w+1.8,.24,d+1.8,'#aaa89d');
  box(x,.35,z,w,height,d,facade);
  box(x,top,z,w+.6,.38,d+.6,trim);
  const windowRows=Math.min(floors-1,12);
  for(let floor=0;floor<windowRows;floor++){
    const y=1.05+floor*3.15;
    for(const offset of [-.3,0,.3]){
      box(x+w*offset,y,front,Math.max(1.25,w*.18),1.55,.18,'#46636e');
      box(x+w*offset,y+.82,front-.12,Math.max(1.3,w*.19),.1,.08,'#e3d7c1');
      box(x+w*offset,y,front-.12,.08,1.62,.08,'#e3d7c1');
      box(x+w/2+.1,y,z+d*offset,.18,1.55,Math.max(1.2,d*.18),'#46636e');
    }
    if(floor%2===1)box(x,.72+floor*3.15,z,w+.15,.18,d+.15,trim);
  }
  for(const side of [-1,1])box(x+side*(w/2+.1),1.4,z,.18,2.1,2.7,'#52717b');
  box(x,top+.62,z,Math.min(w*.55,7),.85,Math.min(d*.55,7),'#a4a89f');
  if(lot.label){
    box(x,2.45,front-.25,w*.9,.62,.28,'#447469');
    signText(m,lot.label,[x,2.28,front-.42],[1,0],lot.label.length>17?.075:.09);
  }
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
    for(const [a,b,lowFirst] of [[6.3,8.2,true],[51.8,53.7,false]]){
      const ya=lowFirst?.01:.265,yb=lowFirst?.265:.01;
      quad([a,ya,8],[b,yb,8],[b,yb,52],[a,ya,52],ground);
      quad([8,ya,a],[8,yb,b],[52,yb,b],[52,ya,a],ground);
    }
    for(let k=0;k<4;k++){box(0,.007,11+k*12,.17,.009,5,'#e3bd64');box(11+k*12,.007,0,5,.009,.17,'#e3bd64')}
    for(let k=0;k<6;k++){box(-5+k*2,.01,7,.95,.01,2.2,'#f5e4ca');box(7,.01,-5+k*2,2.2,.01,.95,'#f5e4ca')}
  }else{
    const ox=i*60,oz=j*60;
    for(const segment of interiorSegmentsAt(worldSeed,i,j)){
      const dx=segment.bx-segment.ax,dz=segment.bz-segment.az,length=Math.hypot(dx,dz)||1,nx=-dz/length*segment.width,nz=dx/length*segment.width;
      const ax=segment.ax-ox,az=segment.az-oz,bx=segment.bx-ox,bz=segment.bz-oz;
      const color=segment.kind==='highway'?'#444b49':segment.kind==='avenue'?'#53534d':'#665f54';
      const sidewalk=segment.kind==='street'?'#c8c7bd':'#d0cdc2',sx=-dz/length,sz=dx/length;
      for(const side of [-1,1]){
        const inner=segment.width,outer=inner+2.5,ix=sx*inner*side,iz=sz*inner*side,ex=sx*outer*side,ez=sz*outer*side;
        quad([ax+ix,.042,az+iz],[bx+ix,.042,bz+iz],[bx+ex,.042,bz+ez],[ax+ex,.042,az+ez],sidewalk);
      }
      quad([ax+nx,.025,az+nz],[bx+nx,.025,bz+nz],[bx-nx,.025,bz-nz],[ax-nx,.025,az-nz],color);
      if(segment.kind!=='street')beam([ax,.045,az],[bx,.045,bz],.065,'#e7c766');
    }
    for(const junction of interiorJunctions(worldSeed,i,j)){
      if(Math.floor(junction.x/60)!==i||Math.floor(junction.z/60)!==j)continue;
      for(const angle of [junction.angle,junction.crossAngle])for(const side of [-1,1]){
        const ux=Math.sin(angle),uz=Math.cos(angle),px=Math.cos(angle),pz=-Math.sin(angle),distance=junction.width+2.4;
        const cx=junction.x+ux*distance*side-ox,cz=junction.z+uz*distance*side-oz;
        const halfAcross=junction.width*.82,count=Math.max(5,Math.floor(junction.width/1.15));
        for(let stripe=0;stripe<count;stripe++){
          const across=(stripe/(count-1)*2-1)*halfAcross,sx=cx+px*across,sz=cz+pz*across,halfDepth=.48;
          quad([sx-ux*halfDepth,.085,sz-uz*halfDepth],[sx+ux*halfDepth,.085,sz+uz*halfDepth],[sx+ux*halfDepth+px*.67,.085,sz+uz*halfDepth+pz*.67],[sx-ux*halfDepth+px*.67,.085,sz-uz*halfDepth+pz*.67],'#f3f0e4');
        }
      }
    }
  }
  if(region===4){for(let k=0;k<18;k++){const p=12+rnd(k,29)*35;box(p,.012,2+rnd(k,30)*3,.7,.012,.5,k%2?'#b99d78':'#826b4f')}}
  if(region===2){for(let k=0;k<4;k++)oval(19+k*8,.24,21+k*6,4,.05,3,'#688d84',8)}
  const cityHub=nearestHub(i,j),plaza=CITY_PLAZAS.some(item=>item.city===cityHub.id&&i===cityHub.x+item.dx&&j===cityHub.z+item.dz);
  if(plaza){
    quad([20,.055,20],[40,.055,20],[40,.055,40],[20,.055,40],'#79a660');
    appendCityAsset(m,cityModels,'park_a',30,.06,30,20,20);
    for(let n=0;n<28;n++){const x=21+hash(i+n,j,seed)*18,z=21+hash(i,j+n,seed)*18,y=.06,height=.48+hash(i+n,j+n,seed)*.35;m.blade([x-.05,y,z],[x+.05,y,z],[x+(hash(j+n,i,seed)-.5)*.1,y+height,z])}
    for(const [x,z] of [[18,18],[42,42]]){m.beam([x,.06,z],[x,2.5,z],.17,'#6b583e');m.oval(x,3.1,z,1.35,.9,1.35,'#557b4c')}
    return elevateCityMesh(m,i,j,worldSeed);
  }
  const landmark=placeAt(worldSeed,i,j).toUpperCase();
  if(['HOSPITAL','AEROPORTO','BOMBEIROS','DELEGACIA','ESTÁDIO','ESTADIO'].some(name=>landmark.includes(name))){
    civicCampus(m,landmark,cityModels);
    return elevateCityMesh(m,i,j,worldSeed);
  }
  if([0,3,4,5].includes(region)){
    for(const lot of centerUrbanLots(worldSeed,i,j))centerStructure(m,lot,worldSeed);
    for(const [x,z] of [[9.5,30],[30,9.5],[50.5,30],[30,50.5]]){
      box(x,.26,z,1.5,.14,1.5,'#8e9373');beam([x,.4,z],[x,3.5,z],.22,'#876c52');oval(x,4.1,z,1.12,1.65,1.12,'#578c66');oval(x+.35,4.8,z+.2,.85,1.05,.85,'#78a76c');
    }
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
    const stories=facility.includes('AEROPORTO')?2:facility.includes('ESCOLA')?2:facility.includes('HOSPITAL')?4:facility.includes('SHOPPING')?3:region===0?5+Math.floor(rnd(id,3)*11):region===3?1+Math.floor(rnd(id,3)*2):region===4?2+Math.floor(rnd(id,3)*3):region===5?2:1+Math.floor(rnd(id,3)**1.6*5),h=3.4*stories;
    const assetName=cityBuildingAsset(region,facility,rnd,id);
    if(assetName&&appendCityAsset(m,cityModels,assetName,x,.26,z,w*.9,l*.9,0))continue;
    const wall=facility.includes('HOSPITAL')?'#dfe8e6':facility.includes('ESCOLA')?'#e2c893':facility.includes('SHOPPING')?'#91afb8':facility.includes('AEROPORTO')?'#b5c6c6':walls[Math.floor(rnd(id,4)*walls.length)], shop=shops[Math.floor(rnd(id,5)*shops.length)];
    box(x,.26,z,w,h,l,wall);
    if(facility.includes('HOSPITAL')){
      box(x-w*.26,.27,z-l*.36,w*.45,h*.56,l*.6,'#f2f2e8');
      box(x,h+.55,z,2,.3,2,'#d94c49');box(x,h+.8,z,.3,.6,1.5,'#d94c49');
      box(x,.28,8.8,w*.7,.24,2.7,'#e3ece7');
    }
    if(facility.includes('ESCOLA')){
      box(x+w*.36,.27,z+l*.15,w*.45,h*.62,l*.72,'#c8a879');
      box(x,.29,9,w*.8,.12,2.1,'#a88263');
      for(let k=0;k<3;k++)box(x-5+k*5,.4,8.9,2,.12,1.4,'#9bb989');
    }
    if(facility.includes('SHOPPING')){
      box(x,.27,9,w*.9,h*.62,3,'#416a78');
      for(const dx of [-5,0,5])beam([x+dx,.28,7.3],[x+dx,h*.65,7.3],.12,'#dbe6df');
      box(x,h+.6,z,w*1.15,.45,l*1.12,'#d9e0d8');
    }
    if(facility.includes('AEROPORTO')){
      box(x,.28,9,w*.9,h*.65,3,'#567882');
      box(x+4,h+.55,z,2,5,2,'#758e96');
      box(x+4,h+5.55,z,3.2,.85,3.2,'#456977');
    }
    if(region===5){box(x,.28,z,w+4,.7,l+4,'#e2d9c1');for(const side of [-1,1])box(x+side*(w/2+2),.28,z,.24,1.6,l+4,'#ded2b6')}
    if(region===4){box(x+2,h*.55,z+2,w*.35,h*.55,l*.3,'#d2a88c');box(x-2,h*.73,z-2,w*.3,h*.3,l*.34,'#c58e74')}
    const front=z+(iz?1:-1)*(l/2+.05), side=x+(ix?1:-1)*(w/2+.05);
    box(x,h+.26,z,w+.5,.27,l+.5,'#e6c9a7');
    if(stories<3) {
      const a=x-w/2-.45,b=x+w/2+.45,c=z-l/2-.45,d=z+l/2+.45,t=h+.54;
      quad([a,t,c],[a,t,d],[x,t+2,d],[x,t+2,c],'#bb694b');
      quad([x,t+2,c],[x,t+2,d],[b,t,d],[b,t,c],'#cc7851');
      triangle([a,t,c],[x,t+2,c],[b,t,c],wall);
      triangle([a,t,d],[b,t,d],[x,t+2,d],wall);
    } else {
      box(x+2,h+.51,z-1,w*.42,1.3,l*.36,wall);
      box(x-3,h+.51,z+3,2,1.6,2,'#708b9a');
    }
    for(let f=1;f<stories;f++) {
      for(let k=-1;k<=1;k++){
        box(x+k*w*.31,1+f*3.4,front,2.25,1.75,.17,'#48636a');
        box(x+k*w*.31,1+f*3.4,front,2.5,.16,.4,'#eed8bc');
        box(side,1+f*3.4,z+k*l*.31,.15,1.75,2.25,'#536c70');
      }
      if(f%2===1) box(x,.53+f*3.4,front,w*.86,.25,1.05,wall);
    }
    for(let k=-1;k<=1;k++) {
      box(x+k*w*.3,.28,front,w*.23,2.25,.17,'#476267');
      box(side,.28,z+k*l*.31,.17,2.25,l*.24,'#536971');
    }
    const faceSign=iz?1:-1,sideSign=ix?1:-1;
    for(let k=-1;k<=1;k++){
      const winX=x+k*w*.3,winZ=z+k*l*.31;
      box(winX,1.34,front+faceSign*.093,w*.23,.06,.035,'#ababa0');
      box(winX,.28,front+faceSign*.093,.07,2.25,.035,'#ccbead');
      box(side+sideSign*.093,1.34,winZ,.035,.06,l*.24,'#aba99d');
      box(side+sideSign*.093,.28,winZ,.035,2.25,.07,'#ccbead');
    }
    if(id===1){
      box(x,2.6,front,w*.96,.67,.52,shop);
      const name=facility;
      signText(m,name,[x,2.66,front+(iz?1:-1)*.27],[iz?-1:1,0]);
      box(side,2.6,z,.51,.78,l*.87,shop);
      signText(m,name,[side+(ix?1:-1)*.265,2.66,z],[0,ix?1:-1]);
      for(let k=0;k<8;k++){
        const stripe=k%2?shop:'#f5daac';
        box(x-w*.45+(k+.5)*w*.9/8,2.35,front+(iz?1:-1)*.64,w*.9/8,.18,1.35,stripe);
      }
      if(name.includes('AEROPORTO')){
        box(30,.29,44,39,.05,10,'#49575c');
        for(let k=0;k<4;k++)box(16+k*9,.35,44,3,.025,.3,'#eee6cf');
      }
    }else{
      box(side,.28,z,.24,2.35,1.3,'#694f3e');
      box(8.4,.28,20+iz*20,1.4,1.5,.22,'#a88969');
      if(stories>3)box(x,2.6,front,w*.72,.48,.3,'#788b83');
    }
  }
  for(const [x,z] of [[9.5,30],[30,9.5],[50.5,30],[30,50.5]]) {
    box(x,.26,z,1.5,.14,1.5,'#8e9373');
    beam([x,.4,z],[x,3.5,z],.22,'#876c52');
    oval(x,4.1,z,1.12,1.65,1.12,'#578c66');
    oval(x+.35,4.8,z+.2,.85,1.05,.85,'#78a76c');
  }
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



