import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CITY_HUBS,CITY_PLAZAS,HUB_RADIUS,regionAt,nearestHub} from '../regions.js';
import {placeAt,PLACES} from '../places.js';
import {centerUrbanLots,interiorRoadNetwork,interiorJunctions,interiorRoadDistance} from '../interior.js';
import {REGIONAL_HIGHWAYS} from '../regional.js';

const OUT='godot-map', WORLD_SEED='primavera';
const boxUnit='BoxUnit';
const materials={
  grass:[.32,.55,.25], yard:[.72,.69,.58], asphalt:[.24,.26,.28], avenue:[.27,.29,.30], sidewalk:[.75,.75,.70], zebra:[.94,.93,.86],
  park:[.28,.53,.26], trunk:[.31,.20,.12], leaf:[.23,.46,.20], leafLight:[.38,.61,.25],
  houseA:[.84,.73,.56], houseB:[.78,.63,.48], houseC:[.84,.79,.67], houseD:[.67,.75,.67], houseE:[.84,.66,.53],
  roofA:[.57,.25,.18], roofB:[.68,.33,.22], roofC:[.49,.25,.21], roofD:[.73,.42,.27],
  towerA:[.72,.72,.67], towerB:[.77,.68,.58], towerC:[.60,.70,.68], towerD:[.73,.62,.55], towerE:[.65,.68,.70],
  glass:[.19,.34,.39], trim:[.83,.78,.65], door:[.35,.24,.17], sign:[.12,.40,.34], white:[.92,.91,.84],
  hospital:[.90,.91,.86], red:[.80,.10,.09], school:[.77,.62,.38], industrial:[.43,.49,.49], field:[.18,.47,.23],
  signal:[.12,.13,.13], signalRed:[.77,.08,.06], signalYellow:[.89,.59,.09], signalGreen:[.20,.60,.20], water:[.16,.48,.61]
};
const safe=s=>String(s).replace(/[^A-Za-z0-9_]/g,'_');
const n=v=>Number(v.toFixed(3)).toString();
const v3=(x,y,z)=>`Vector3(${n(x)}, ${n(y)}, ${n(z)})`;
const color=c=>`Color(${c.map(n).join(', ')}, 1)`;
const esc=s=>JSON.stringify(String(s));
let nodeCounter=0;
function hash(x,z,seed){let v=Math.imul(x^seed,1597334677)^Math.imul(z+seed,3812015801);v=Math.imul(v^(v>>>16),2246822507);return ((v^(v>>>13))>>>0)/4294967296}
function seedOf(value){let v=0;for(const c of String(value))v=Math.imul(v,31)+c.charCodeAt(0)|0;return v}

function sceneWriter(rootName,{includeCamera=false}={}){
  const lines=[],subresources=[];nodeCounter=0;
  for(const [id,rgb] of Object.entries(materials))subresources.push(`[sub_resource type="StandardMaterial3D" id="Mat_${id}"]\nalbedo_color = ${color(rgb)}\nroughness = 0.92`);
  subresources.push(`[sub_resource type="BoxMesh" id="${boxUnit}"]\nsize = Vector3(1, 1, 1)`);
  lines.push(`[gd_scene load_steps=${subresources.length+1} format=3]`,'',...subresources,'',`[node name=${esc(rootName)} type="Node3D"]`);
  for(const group of ['Terreno','Ruas','Calcadas','Faixas','Sinalizacao','Edificios','Pracas','Arvores'])lines.push('',`[node name=${esc(group)} type="Node3D" parent="."]`);
  lines.push('',`[node name="Conjuntos" type="Node3D" parent="Edificios"]`);
  for(const group of ['Casas','Predios','PontosDeInteresse'])lines.push('',`[node name=${esc(group)} type="Node3D" parent="Edificios"]`);
  const addNode=(name,type,parent,properties=[])=>{
    lines.push('',`[node name=${esc(name)} type=${esc(type)} parent=${esc(parent)}]`,...properties);
  };
  const addBox=(name,parent,position,size,material,rotation=undefined)=>{
    const props=[`mesh = SubResource(${esc(boxUnit)})`,`material_override = SubResource(${esc(`Mat_${material}`)})`,`position = ${v3(...position)}`,`scale = ${v3(...size)}`];
    if(rotation)props.push(`rotation_degrees = ${v3(...rotation)}`);
    addNode(name,'MeshInstance3D',parent,props);
  };
  return {lines,addNode,addBox,finish:()=>`[gd_scene load_steps=${subresources.length+1} format=3]\n\n${subresources.join('\n\n')}\n\n${lines.slice(subresources.length+2).join('\n')}\n`};
}

function labelNode(addNode,name,parent,text,position,rotation=[0,0,0],fontSize=14){
  addNode(name,'Label3D',parent,[`text = ${esc(text)}`,`font_size = ${fontSize}`,`position = ${v3(...position)}`,`rotation_degrees = ${v3(...rotation)}`,`modulate = Color(1, 0.96, 0.82, 1)`,`pixel_size = 0.006`]);
}

function addHouse(scene,parent,name,lot,{color='houseA',roof='roofA',stories=1}={}){
  const {lines,addNode,addBox}=scene,{x,z,width:w,depth:d}=lot;
  addNode(name,'Node3D',parent,[`position = ${v3(x,0,z)}`]);const p=`${parent}/${name}`;
  const h=stories>1?6.2:4.4,top=.28+h;
  addBox('Jardim_e_base',p,[0,.11,0],[w+1.3,.22,d+1.3],'yard');
  addBox('Corpo',p,[0,.28+h/2,0],[w,h,d],color);
  const roofY=top+.48,roofZ=d*.18,roofScale=[w+.65,.3,d*.69];
  addBox('Telhado_frente',p,[0,roofY,-roofZ],roofScale,roof,[-34,0,0]);
  addBox('Telhado_fundo',p,[0,roofY,roofZ],roofScale,roof,[34,0,0]);
  addBox('Porta',p,[0,1.25,-d/2-.12],[1,2.25,.18],'door');
  for(const side of [-1,1]){
    addBox(`Janela_frontal_${side}`,p,[side*w*.27,1.8,-d/2-.13],[1.45,1.25,.18],'glass');
    addBox(`Moldura_${side}`,p,[side*w*.27,1.8,-d/2-.23],[1.57,.12,.06],'trim');
    addBox(`Janela_lateral_${side}`,p,[side*(w/2+.11),1.8,0],[.18,1.25,1.45],'glass');
    if(stories>1)addBox(`Janela_superior_${side}`,p,[side*w*.27,4.9,-d/2-.13],[1.45,1.15,.18],'glass');
  }
  addBox('Degrau',p,[0,.24,-d/2-.68],[2.2,.16,1.25],'sidewalk');
  addBox('Caminho_para_rua',p,[0,.08,-d/2-3],[1.25,.1,4.6],'sidewalk');
  if(lot.label){addBox('Placa',p,[0,2.8,-d/2-.28],[Math.min(w*.9,10),.55,.18],'sign');labelNode(addNode,'Nome_do_local',p,lot.label,[0,2.66,-d/2-.4],[0,0,0],12)}
  lines.push('');
}

function addBuilding(scene,parent,name,lot,{floors=6,color='towerA',landmark=false}={}){
  const {lines,addNode,addBox}=scene,{x,z,width:w,depth:d}=lot;
  addNode(name,'Node3D',parent,[`position = ${v3(x,0,z)}`]);const p=`${parent}/${name}`;
  const h=floors*3.15,top=.3+h;
  addBox('Calcada_da_entrada',p,[0,.12,0],[w+1.6,.24,d+1.6],'yard');
  addBox('Estrutura',p,[0,.3+h/2,0],[w,h,d],landmark?'hospital':color);
  addBox('Coroamento',p,[0,top,0],[w+.35,.36,d+.35],'trim');
  const rows=Math.min(floors-1,10);
  for(let floor=0;floor<rows;floor++){
    const y=1+floor*3.15;
    for(const column of [-.29,0,.29]){
      addBox(`Janela_frontal_${floor}_${column}`,p,[column*w,y,-d/2-.11],[Math.max(1.25,w*.19),1.62,.16],'glass');
      addBox(`Janela_lateral_${floor}_${column}`,p,[w/2+.11,y,column*d],[.16,1.62,Math.max(1.2,d*.18)],'glass');
    }
  }
  addBox('Entrada',p,[0,1.3,-d/2-.13],[Math.min(2.8,w*.3),2.3,.18],'door');
  if(lot.label){addBox('Letreiro',p,[0,2.6,-d/2-.27],[Math.min(w*.92,11),.62,.18],'sign');labelNode(addNode,'Nome_do_local',p,lot.label,[0,2.45,-d/2-.39],[0,0,0],11)}
  if(landmark&&lot.label.toUpperCase().includes('HOSPITAL')){
    addBox('Cruz_vertical',p,[0,top+1.8,0],[.8,4,.8],'red');addBox('Cruz_horizontal',p,[0,top+1.8,0],[2.7,.8,.8],'red');
  }
  lines.push('');
}

function addCampus(scene,cityRoot,chunkDx,chunkDz,label,region){
  const {addNode,addBox}=scene;
  const name=`Ponto_${safe(label)}_${chunkDx}_${chunkDz}`;
  addNode(name,'Node3D','Edificios/PontosDeInteresse',[`position = ${v3(chunkDx*60,0,chunkDz*60)}`]);
  const p=`Edificios/PontosDeInteresse/${name}`,upper=label.toUpperCase();
  let w=42,d=36,h=15,material='towerB';
  if(upper.includes('HOSPITAL')){w=54;d=46;h=27;material='hospital'}
  else if(upper.includes('ESTÁDIO')||upper.includes('ESTADIO')){w=112;d=76;h=14;material='red'}
  else if(upper.includes('AEROPORTO')){w=78;d=62;h=13;material='towerC'}
  else if(upper.includes('BOMBEIROS')){w=46;d=38;h=12;material='red'}
  else if(upper.includes('DELEGACIA')){w=38;d=34;h=16;material='towerE'}
  addBox('Predio_principal',p,[0,h/2,0],[w,h,d],material);
  addBox('Cobertura',p,[0,h+.25,0],[w+1,.5,d+1],'trim');
  if(upper.includes('ESTÁDIO')||upper.includes('ESTADIO')){
    addBox('Campo',p,[0,h+.55,0],[w*.58,.18,d*.5],'field');
    for(const side of [-1,1])addBox(`Arquibancada_${side}`,p,[side*w*.36,h+.7,0],[w*.15,2,d*.65],'red');
  }else if(upper.includes('AEROPORTO')){
    addBox('Pista_de_pouso',p,[0,.08,d*.9],[w*1.8,.15,24],'asphalt');
    for(let mark=-3;mark<=3;mark++)addBox(`Marca_de_pista_${mark}`,p,[mark*8,.18,d*.9],[2,.03,9],'zebra');
  }else if(upper.includes('HOSPITAL')){
    addBox('Cruz_vertical',p,[0,h+1,0],[1,4,1],'red');addBox('Cruz_horizontal',p,[0,h+1,0],[3.5,1,1],'red');
  }
  labelNode(addNode,'Placa_do_ponto',p,label,[0,h+2,-d/2-.4],[0,0,0],15);
}

function addTree(scene,parent,name,x,z,size=1){
  const {addNode,addBox}=scene;addNode(name,'Node3D',parent,[`position = ${v3(x,0,z)}`]);const p=`${parent}/${name}`;
  addBox('Tronco',p,[0,1.5*size,0],[.55*size,3*size,.55*size],'trunk');
  addBox('Copa',p,[0,4.2*size,0],[3.4*size,3.4*size,3.4*size],'leaf');
  addBox('Copa_clara',p,[.35*size,5.4*size,.3*size],[2.2*size,2.2*size,2.2*size],'leafLight');
}

function addCityScene(hub){
  const scene=sceneWriter(hub.name.replaceAll(' ','_'),{includeCamera:hub.id==='centro'});
  const {lines,addNode,addBox}=scene;
  addBox('Piso_verde', 'Terreno',[0,-.3,0],[1100,.6,1100],'grass');
  const network=interiorRoadNetwork(WORLD_SEED,hub.x,hub.z);
  if(!network)throw new Error(`Sem malha de ruas para ${hub.name}`);
  const centerX=hub.x*60+30,centerZ=hub.z*60+30;
  const local=(x,z)=>[x-centerX,z-centerZ];
  let roadNo=0,sidewalkNo=0;
  for(const road of network.roads){
    for(let k=1;k<road.points.length;k++){
      const a=road.points[k-1],b=road.points[k],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx),midX=(a.x+b.x)/2,midZ=(a.z+b.z)/2,[x,z]=local(midX,midZ);
      const halfWidth=road.width;
      addBox(`Pista_${++roadNo}`,'Ruas',[x,.055,z],[length+.25,.12,halfWidth*2],road.kind==='street'?'asphalt':'avenue',[0,angle*180/Math.PI,0]);
      const nx=-dz/length,nz=dx/length;
      for(const side of [-1,1]){
        const [sx,sz]=local(midX+nx*(halfWidth+1.25)*side,midZ+nz*(halfWidth+1.25)*side);
        addBox(`Calcada_${++sidewalkNo}`,'Calcadas',[sx,.16,sz],[length+.2,.2,2.5],'sidewalk',[0,angle*180/Math.PI,0]);
      }
    }
  }
  let stripeNo=0,signalNo=0;
  for(const junction of interiorJunctions(WORLD_SEED,hub.x,hub.z)){
    if(junction.width<7.8)continue;
    const [jx,jz]=local(junction.x,junction.z);
    for(const angle of [junction.angle,junction.crossAngle])for(const side of [-1,1]){
      const ux=Math.sin(angle),uz=Math.cos(angle),distance=junction.width+2.7,count=5;
      const cx=junction.x+ux*distance*side,cz=junction.z+uz*distance*side,[crossX,crossZ]=local(cx,cz);
      for(let k=0;k<count;k++){
        const across=(k/(count-1)*2-1)*junction.width*.76;
        addBox(`Faixa_${++stripeNo}`,'Faixas',[crossX+Math.cos(angle)*across,.245,crossZ-Math.sin(angle)*across],[.95,.035,junction.width*1.55],'zebra',[0,angle*180/Math.PI,0]);
      }
    }
    const [sx,sz]=local(junction.x+Math.cos(junction.angle)*(junction.width+2.2),junction.z-Math.sin(junction.angle)*(junction.width+2.2));
    const signal=`Semaforo_${++signalNo}`;addNode(signal,'Node3D','Sinalizacao',[`position = ${v3(sx,0,sz)}`]);
    const sp=`Sinalizacao/${signal}`;addBox('Poste',sp,[0,2.6,0],[.22,5.2,.22],'signal');addBox('Lente_vermelha',sp,[0,5,0],[.38,.5,.32],'signalRed');addBox('Lente_amarela',sp,[0,4.4,0],[.38,.5,.32],'signalYellow');addBox('Lente_verde',sp,[0,3.8,0],[.38,.5,.32],'signalGreen');
  }
  let plazaNumber=0;
  for(const plaza of CITY_PLAZAS.filter(item=>item.city===hub.id)){
    const name=`Praca_${++plazaNumber}`,x=plaza.dx*60,z=plaza.dz*60;addNode(name,'Node3D','Pracas',[`position = ${v3(x,0,z)}`]);const p=`Pracas/${name}`;
    addBox('Grama',p,[0,.04,0],[21,.12,21],'park');
    addBox('Caminho',p,[0,.12,0],[2.6,.06,20],'sidewalk');
    for(const [dx,dz] of [[-7,-7],[7,7],[-7,7],[7,-7]])addTree(scene,p,`Arvore_${dx}_${dz}`,dx,dz,.72);
    addBox('Banco',p,[0,.45,6],[4,.45,.7],'door');
  }
  const campusNames=['HOSPITAL','AEROPORTO','BOMBEIROS','DELEGACIA','ESTÁDIO','ESTADIO'];
  let buildingNo=0,houseNo=0,campusCount=0;
  const clusters=new Set();
  const addLot=(i,j,lot,kind,region,rank,label='')=>{
    const x=(i-hub.x)*60+lot.x-30,z=(j-hub.z)*60+lot.z-30;
    const normalized={...lot,x,z,label,width:lot.width,depth:lot.depth};
    const cluster=safe(lot.cluster||`Conjunto_${Math.floor((i-hub.x+8)/3)+1}_${Math.floor((j-hub.z+8)/3)+1}`);
    if(!clusters.has(cluster)){addNode(cluster,'Node3D','Edificios/Conjuntos');clusters.add(cluster)}
    const parent=`Edificios/Conjuntos/${cluster}`;
    if(kind==='house'){
      houseNo++;
      const floors=region===4?(rank>.74?2:1):(rank>.78?2:1);
      addHouse(scene,parent,`Casa_${String(houseNo).padStart(4,'0')}`,normalized,{color:`house${String.fromCharCode(65+Math.floor(rank*5))}`,roof:`roof${String.fromCharCode(65+Math.floor(rank*4))}`,stories:floors});
    }else{
      buildingNo++;
      const floors=region===0?5+Math.floor(rank*10):region===4?3+Math.floor(rank*4):3+Math.floor(rank*3);
      addBuilding(scene,parent,`Predio_${String(buildingNo).padStart(4,'0')}`,normalized,{floors,color:`tower${String.fromCharCode(65+Math.floor(rank*5))}`});
    }
  };
  const numericSeed=seedOf(WORLD_SEED);
  for(let j=hub.z-8;j<=hub.z+8;j++)for(let i=hub.x-8;i<=hub.x+8;i++){
    if(regionAt(i,j,WORLD_SEED)!==hub.region||nearestHub(i,j).id!==hub.id)continue;
    const label=placeAt(WORLD_SEED,i,j),upper=label.toUpperCase();
    if(campusNames.some(key=>upper.includes(key))){addCampus(scene,hub,i-hub.x,j-hub.z,label,hub.region);campusCount++;continue}
    for(const lot of centerUrbanLots(WORLD_SEED,i,j))addLot(i,j,lot,lot.kind,hub.region,lot.rank,lot.label);
  }
  if(hub.id==='centro')labelNode(addNode,'Nome_da_cidade','.',hub.name,[0,1.2,-510],[0,0,0],60);
  if(hub.id==='aurora')labelNode(addNode,'Nome_da_cidade','.',hub.name,[0,1.2,-510],[0,0,0],60);
  if(hub.id==='centro'){
    addNode('Camera_Centro','Camera3D','.',[`position = ${v3(0,275,430)}`,`rotation_degrees = ${v3(-31,0,0)}`,`current = true`,`fov = 64`]);
    addNode('Luz_direcional','DirectionalLight3D','.',[`rotation_degrees = ${v3(-52,-26,0)}`,`light_energy = 1.25`,`shadow_enabled = true`]);
  }
  return {text:scene.finish(),homes:houseNo,buildings:buildingNo,campuses:campusCount,roadSegments:roadNo,signals:signalNo};
}

await mkdir(join(OUT,'Cidades'),{recursive:true});
await mkdir(join(OUT,'Prefabs'),{recursive:true});
const cityFiles=[],stats=[];
for(const hub of CITY_HUBS){
  const result=addCityScene(hub),filename=`${safe(hub.name)}.tscn`;
  await writeFile(join(OUT,'Cidades',filename),result.text,'utf8');
  cityFiles.push({hub,filename});stats.push({city:hub.name,homes:result.homes,buildings:result.buildings,campuses:result.campuses,roadSegments:result.roadSegments,signals:result.signals});
}

const housePrefab=sceneWriter('Casa_Pequena');
addHouse(housePrefab,'Edificios/Casas','Casa_Pequena',{x:0,z:0,width:12,depth:12,label:''},{color:'houseA',roof:'roofA',stories:1});
await writeFile(join(OUT,'Prefabs','Casa_Pequena.tscn'),housePrefab.finish(),'utf8');
const buildingPrefab=sceneWriter('Predio_Comercial');
addBuilding(buildingPrefab,'Edificios/Predios','Predio_Comercial',{x:0,z:0,width:14,depth:14,label:'Loja'},{floors:7,color:'towerA'});
await writeFile(join(OUT,'Prefabs','Predio_Comercial.tscn'),buildingPrefab.finish(),'utf8');
const blockResources=[
  '[ext_resource type="PackedScene" path="res://Prefabs/Casa_Pequena.tscn" id="Casa"]',
  '[sub_resource type="StandardMaterial3D" id="Mat_Grama"]\nalbedo_color = Color(0.32, 0.55, 0.25, 1)',
  '[sub_resource type="StandardMaterial3D" id="Mat_Asfalto"]\nalbedo_color = Color(0.24, 0.26, 0.28, 1)',
  '[sub_resource type="StandardMaterial3D" id="Mat_Calcada"]\nalbedo_color = Color(0.75, 0.75, 0.70, 1)',
  '[sub_resource type="BoxMesh" id="Unit"]\nsize = Vector3(1, 1, 1)'
];
const blockLines=[`[gd_scene load_steps=${blockResources.length+1} format=3]`,'',...blockResources,'','[node name="Quadra_Residencial" type="Node3D"]','','[node name="Terreno" type="MeshInstance3D" parent="."]','mesh = SubResource("Unit")','material_override = SubResource("Mat_Grama")','position = Vector3(0, -0.12, 0)','scale = Vector3(100, 0.24, 100)',''];
for(const side of [-1,1]){
  blockLines.push(`[node name="Rua_${side}" type="MeshInstance3D" parent="."]`,'mesh = SubResource("Unit")','material_override = SubResource("Mat_Asfalto")',`position = Vector3(0, 0.06, ${side*48})`,'scale = Vector3(100, 0.12, 14)','');
  blockLines.push(`[node name="Calcada_${side}" type="MeshInstance3D" parent="."]`,'mesh = SubResource("Unit")','material_override = SubResource("Mat_Calcada")',`position = Vector3(0, 0.16, ${side*39})`,'scale = Vector3(100, 0.20, 4)','');
}
for(const [index,[x,z]] of [[-22,-22],[22,-22],[-22,22],[22,22]].entries())blockLines.push(`[node name="Casa_${index+1}" parent="." instance=ExtResource("Casa")]`,`position = ${v3(x,0,z)}`,'');
await writeFile(join(OUT,'Prefabs','Quadra_Residencial.tscn'),blockLines.join('\n'),'utf8');

const mainMaterials=[`[sub_resource type="StandardMaterial3D" id="MapGrass"]\nalbedo_color = Color(0.32, 0.55, 0.25, 1)\nroughness = 1`,`[sub_resource type="StandardMaterial3D" id="HighwayAsphalt"]\nalbedo_color = Color(0.24, 0.26, 0.28, 1)`,`[sub_resource type="BoxMesh" id="WorldBox"]\nsize = Vector3(1, 1, 1)`];
const mainResources=cityFiles.map((item,index)=>`[ext_resource type="PackedScene" path="res://Cidades/${item.filename}" id="${index+1}"]`);
const mapLines=[`[gd_scene load_steps=${1+mainMaterials.length+mainResources.length} format=3]`,'',...mainResources,'',...mainMaterials,'','[node name="Mapa_16x16" type="Node3D"]','','[node name="Terreno_16x16" type="MeshInstance3D" parent="."]','mesh = SubResource("WorldBox")','material_override = SubResource("MapGrass")','position = Vector3(0, -0.35, 0)','scale = Vector3(7680, 0.5, 7680)','','[node name="Rodovias_Regionais" type="Node3D" parent="."]',''];
const mapCenters={centro:[30,30],aurora:[2430,-2850],cima:[-2610,-2670],sol:[-2370,2430]};
for(const [index,item] of cityFiles.entries()){
  const name=safe(item.hub.name),position=mapCenters[item.hub.id];
  mapLines.push(`[node name=${esc(name)} parent="." instance=ExtResource("${index+1}")]`,`position = ${v3(position[0],0,position[1])}`,'');
}
let highwayNo=0;
for(const road of REGIONAL_HIGHWAYS)for(let index=1;index<road.points.length;index++){
  const a=road.points[index-1],b=road.points[index],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
  mapLines.push(`[node name=${esc(`Trecho_${++highwayNo}_${safe(road.id)}`)} type="MeshInstance3D" parent="Rodovias_Regionais"]`,'mesh = SubResource("WorldBox")','material_override = SubResource("HighwayAsphalt")',`position = ${v3((a.x+b.x)/2,.08,(a.z+b.z)/2)}`,`scale = ${v3(length+.4,.16,road.width*2)}`,`rotation_degrees = ${v3(0,angle*180/Math.PI,0)}`,'');
}
mapLines.push('[node name="Luz_Mapa" type="DirectionalLight3D" parent="."]',`rotation_degrees = ${v3(-58,-28,0)}`,'light_energy = 1.25','shadow_enabled = true','','[node name="Camera_Mapa" type="Camera3D" parent="."]',`position = ${v3(0,5900,0)}`,`rotation_degrees = ${v3(-90,0,0)}`,'current = true','fov = 65','');
await writeFile(join(OUT,'Mapa_16x16.tscn'),mapLines.join('\n'),'utf8');

const project=`; Engine configuration file.\n; Editable low-poly map for Na Correria.\nconfig_version=5\n\n[application]\nconfig/name="Na Correria - Mapa Editavel"\nrun/main_scene="res://Mapa_16x16.tscn"\n\n[rendering]\nrenderer/rendering_method="gl_compatibility"\nrenderer/rendering_method.mobile="gl_compatibility"\nenvironment/defaults/default_clear_color=Color(0.56, 0.72, 0.78, 1)\n`;
await writeFile(join(OUT,'project.godot'),project,'utf8');
await writeFile(join(OUT,'README.md'),`# Mapa editável de Na Correria para Godot\n\nProjeto 3D em formato nativo do Godot 4. Abra a pasta **godot-map** pelo Project Manager e escolha \`project.godot\`. A cena inicial reúne as quatro cidades na grade regional 16×16.\n\n## Cidades editáveis\n\nEm \`Cidades/\`, abra qualquer cena para editar aquela cidade isoladamente. Cada construção é um nó \`Node3D\` com componentes \`MeshInstance3D\` nomeados (corpo, telhado, janelas, porta e placa); você pode selecionar o nó pai, duplicar com **Ctrl+D**, mover pelo gizmo e trocar cores/tamanhos no Inspector. Ruas, calçadas, faixas, semáforos e praças também ficam em grupos separados.\n\n- Centro Novo: 300 casas e 148 prédios, organizados em núcleo comercial e conjuntos residenciais.\n- Cidade Aurora, Cidade de Cima e Cidade do Sol: mais 700 casas em conjuntos, além dos prédios e pontos públicos.\n- Cerca de 1.000 casas no total. Os conjuntos ficam agrupados em Edificios/Conjuntos, com casas individuais fáceis de selecionar e duplicar.\n- \`Prefabs/\` contém \`Casa_Pequena.tscn\`, \`Predio_Comercial.tscn\` e \`Quadra_Residencial.tscn\` para arrastar para uma cidade ou duplicar.\n\n## Montar bairros\n\nPara agrupar uma quadra nova, duplique construções, selecione os nós e use **Ctrl+G** para agrupá-los em um novo \`Node3D\`. Salve o grupo como cena para reutilizar em outra cidade. O arquivo \`Mapa_16x16.tscn\` posiciona as cidades no mapa inteiro; abrir uma cena de \`Cidades/\` permite trabalhar numa cidade sem navegar pelo mapa todo.\n\nAs casas e prédios foram criados como primitivas editáveis do Godot. Ruas, calçadas, faixas, semáforos e praças estão em grupos separados, e os conjuntos residenciais têm caminhos de entrada para as casas. O mapa não depende de addons.\n`,'utf8');
await writeFile(join(OUT,'MAPA_INFO.json'),JSON.stringify({seed:WORLD_SEED,mapGrid:'16x16',units:'metres',cities:stats},null,2),'utf8');
console.log(JSON.stringify(stats.map(({city,homes,buildings,campuses,roadSegments,signals})=>({city,homes,buildings,campuses,roadSegments,signals}))));
