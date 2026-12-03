import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CITY_HUBS,CITY_PLAZAS,HUB_RADIUS,regionAt,nearestHub} from '../regions.js';
import {placeAt,PLACES} from '../places.js';
import {centerUrbanLots,interiorRoadNetwork,interiorJunctions,interiorRoadDistance} from '../interior.js';
import {REGIONAL_HIGHWAYS} from '../regional.js';
import {regionalRoadHeight} from '../rural.js';

const OUT='godot-map', WORLD_SEED='primavera';
const MODEL_INFO=JSON.parse(await readFile(join(OUT,'Models','manifest.json'),'utf8'));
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
  const lines=[],subresources=[],externalResources=new Map();nodeCounter=0;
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
  const addModel=(name,parent,asset,position,scale=[1,1,1],rotation=[0,0,0])=>{
    const info=MODEL_INFO[asset];if(!info)throw new Error(`Modelo 3D baixado ausente: ${asset}`);
    const id=`Asset_${safe(asset)}`;externalResources.set(id,`[ext_resource type="PackedScene" path=${esc(`res://Models/${info.file}`)} id=${esc(id)}]`);
    lines.push('',`[node name=${esc(name)} parent=${esc(parent)} instance=ExtResource(${esc(id)})]`,`position = ${v3(...position)}`,`rotation_degrees = ${v3(...rotation)}`,`scale = ${v3(...scale)}`);
  };
  return {lines,addNode,addBox,addModel,finish:()=>{
    const nodes=lines.slice(subresources.length+3),external=[...externalResources.values()];
    return `[gd_scene load_steps=${subresources.length+external.length+1} format=3]\n\n${external.join('\n')}\n\n${subresources.join('\n\n')}\n\n${nodes.join('\n')}\n`;
  }};
}

function labelNode(addNode,name,parent,text,position,rotation=[0,0,0],fontSize=14){
  addNode(name,'Label3D',parent,[`text = ${esc(text)}`,`font_size = ${fontSize}`,`position = ${v3(...position)}`,`rotation_degrees = ${v3(...rotation)}`,`modulate = Color(1, 0.96, 0.82, 1)`,`pixel_size = 0.006`]);
}

function fitModel(asset,width,depth){
  const info=MODEL_INFO[asset];if(!info)throw new Error(`Modelo 3D baixado ausente: ${asset}`);
  const scale=Math.min(width/info.width,depth/info.depth,1.5);return [scale,scale,scale];
}
function addHouse(scene,parent,name,lot,{asset='house_01'}={}){
  scene.addModel(name,parent,asset,[lot.x,.03,lot.z],fitModel(asset,lot.width,lot.depth));
}
function addBuilding(scene,parent,name,lot,{asset='bank'}={}){
  scene.addModel(name,parent,asset,[lot.x,.03,lot.z],fitModel(asset,lot.width,lot.depth));
}

function campusAsset(label){
  const upper=label.toUpperCase();
  if(upper.includes('HOSPITAL'))return 'hospital_a';
  if(upper.includes('ESCOLA'))return 'school_a';
  if(upper.includes('ESTÁDIO')||upper.includes('ESTADIO'))return 'nationalstadium';
  if(upper.includes('DELEGACIA')||upper.includes('POLÍCIA')||upper.includes('POLICIA'))return 'policestation';
  if(upper.includes('BANCO')||upper.includes('PREFEITURA'))return 'bank';
  if(upper.includes('MERCADO')||upper.includes('SHOPPING'))return 'supermarket_a';
  if(upper.includes('POSTO'))return 'gasstation_a';
  if(upper.includes('BOMBEIROS')||upper.includes('AEROPORTO'))return 'government_a';
  return 'government_a';
}
function addCampus(scene,chunkDx,chunkDz,label){
  const asset=campusAsset(label),size=asset==='nationalstadium'?[112,76]:asset==='hospital_a'?[54,46]:[44,38];
  scene.addModel(`Ponto_${safe(label)}_${chunkDx}_${chunkDz}`,'Edificios/PontosDeInteresse',asset,[chunkDx*60,.03,chunkDz*60],fitModel(asset,...size));
}

function addTree(scene,parent,name,x,z,size=1){
  const index=Math.abs(Math.floor(x*13+z*7))%20,asset=index===0?'tree':`tree.${String(index).padStart(3,'0')}`;
  scene.addModel(name,parent,asset,[x,0,z],[size,size,size]);
}

function addCityScene(hub){
  const scene=sceneWriter(hub.name.replaceAll(' ','_'),{includeCamera:hub.id==='centro'});
  const {lines,addNode,addBox}=scene;
  addBox('Piso_verde', 'Terreno',[0,-.3,0],[1100,.6,1100],'grass');
  const network=interiorRoadNetwork(WORLD_SEED,hub.x,hub.z);
  if(!network)throw new Error(`Sem malha de ruas para ${hub.name}`);
  const centerX=hub.x*60+30,centerZ=hub.z*60+30;
  const local=(x,z)=>[x-centerX,z-centerZ];
  let roadNo=0;
  for(const road of network.roads){
    for(let k=1;k<road.points.length;k++){
      const a=road.points[k-1],b=road.points[k],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx),midX=(a.x+b.x)/2,midZ=(a.z+b.z)/2,[x,z]=local(midX,midZ);
      const asset=road.kind==='street'?'road_a_02':'road_b_04',info=MODEL_INFO[asset];
      const scale=[(length+.25)/info.width,1,(road.width*2)/info.depth];
      scene.addModel(`Rua_3D_${++roadNo}`,'Ruas',asset,[x,.04,z],scale,[0,angle*180/Math.PI,0]);
    }
  }
  let signalNo=0;
  for(const junction of interiorJunctions(WORLD_SEED,hub.x,hub.z)){
    if(junction.width<7.8)continue;
    const [jx,jz]=local(junction.x,junction.z);
    const crossInfo=MODEL_INFO.road_c_01;
    scene.addModel(`Cruzamento_3D_${signalNo+1}`,'Ruas','road_c_01',[jx,.04,jz],[junction.width*2/crossInfo.width,1,junction.width*2/crossInfo.depth],[0,-junction.angle*180/Math.PI,0]);
    const [sx,sz]=local(junction.x+Math.cos(junction.angle)*(junction.width+2.2),junction.z-Math.sin(junction.angle)*(junction.width+2.2));
    const signal=`Semaforo_${++signalNo}`;addNode(signal,'Node3D','Sinalizacao',[`position = ${v3(sx,0,sz)}`]);
    const sp=`Sinalizacao/${signal}`;addBox('Poste',sp,[0,2.6,0],[.22,5.2,.22],'signal');addBox('Lente_vermelha',sp,[0,5,0],[.38,.5,.32],'signalRed');addBox('Lente_amarela',sp,[0,4.4,0],[.38,.5,.32],'signalYellow');addBox('Lente_verde',sp,[0,3.8,0],[.38,.5,.32],'signalGreen');
  }
  let plazaNumber=0;
  for(const plaza of CITY_PLAZAS.filter(item=>item.city===hub.id)){
    const name=`Praca_${++plazaNumber}`,x=plaza.dx*60,z=plaza.dz*60;
    scene.addModel(name,'Pracas','park_a',[x,.02,z],fitModel('park_a',42,30));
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
      const asset=`house_${String(1+Math.floor(rank*10)).padStart(2,'0')}`;
      addHouse(scene,parent,`Casa_${String(houseNo).padStart(4,'0')}`,normalized,{asset});
    }else{
      buildingNo++;
      const asset=region===0?`highlivingbuilding_${'abcd'[Math.floor(rank*4)]}`:region===3?['farmbuilding_05','farmbuilding_08','restaurant','supermarket_a'][Math.floor(rank*4)]:region===4?['restaurant','bank','postoffice','supermarket_b'][Math.floor(rank*4)]:['bank','postoffice','supermarket_a','cheesemarket'][Math.floor(rank*4)];
      addBuilding(scene,parent,`Predio_${String(buildingNo).padStart(4,'0')}`,normalized,{asset});
    }
  };
  const numericSeed=seedOf(WORLD_SEED);
  for(let j=hub.z-8;j<=hub.z+8;j++)for(let i=hub.x-8;i<=hub.x+8;i++){
    if(regionAt(i,j,WORLD_SEED)!==hub.region||nearestHub(i,j).id!==hub.id)continue;
    const label=placeAt(WORLD_SEED,i,j),upper=label.toUpperCase();
    if(campusNames.some(key=>upper.includes(key))){addCampus(scene,i-hub.x,j-hub.z,label);campusCount++;continue}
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
const block=sceneWriter('Quadra_Residencial');
block.addBox('Terreno','Terreno',[0,-.12,0],[100,.24,100],'grass');
for(const side of [-1,1])block.addModel(`Rua_${side}`,'Ruas','road_a_02',[0,.04,side*48],[100/MODEL_INFO.road_a_02.width,1,14/MODEL_INFO.road_a_02.depth]);
for(const [index,[x,z]] of [[-22,-22],[22,-22],[-22,22],[22,22]].entries())addHouse(block,'Edificios/Casas',`Casa_${index+1}`,{x,z,width:12,depth:12},{asset:`house_0${index+1}`});
await writeFile(join(OUT,'Prefabs','Quadra_Residencial.tscn'),block.finish(),'utf8');

const mainMaterials=[`[sub_resource type="StandardMaterial3D" id="MapGrass"]\nalbedo_color = Color(0.32, 0.55, 0.25, 1)\nroughness = 1`,`[sub_resource type="StandardMaterial3D" id="HighwayAsphalt"]\nalbedo_color = Color(0.24, 0.26, 0.28, 1)`,`[sub_resource type="BoxMesh" id="WorldBox"]\nsize = Vector3(1, 1, 1)`];
const mainResources=cityFiles.map((item,index)=>`[ext_resource type="PackedScene" path="res://Cidades/${item.filename}" id="${index+1}"]`);
const regionalRoadId='RegionalRoad';
const regionalRoadResource=`[ext_resource type="PackedScene" path="res://Models/road_b_04.glb" id="${regionalRoadId}"]`;
const mapLines=[`[gd_scene load_steps=${2+mainMaterials.length+mainResources.length} format=3]`,'',...mainResources,regionalRoadResource,'',...mainMaterials,'','[node name="Mapa_16x16" type="Node3D"]','','[node name="Terreno_16x16" type="MeshInstance3D" parent="."]','mesh = SubResource("WorldBox")','material_override = SubResource("MapGrass")','position = Vector3(0, -0.35, 0)','scale = Vector3(7680, 0.5, 7680)','','[node name="Rodovias_Regionais" type="Node3D" parent="."]',''];
const mapCenters={centro:[30,30],aurora:[2430,-2850],cima:[-2610,-2670],sol:[-2370,2430]};
for(const [index,item] of cityFiles.entries()){
  const name=safe(item.hub.name),position=mapCenters[item.hub.id];
  mapLines.push(`[node name=${esc(name)} parent="." instance=ExtResource("${index+1}")]`,`position = ${v3(position[0],0,position[1])}`,'');
}
let highwayNo=0;
for(const road of REGIONAL_HIGHWAYS)for(let index=1;index<road.points.length;index++){
  const a=road.points[index-1],b=road.points[index],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
  const info=MODEL_INFO.road_b_04,rotation=angle*180/Math.PI;
  mapLines.push(`[node name=${esc(`Trecho_${++highwayNo}_${safe(road.id)}`)} parent="Rodovias_Regionais" instance=ExtResource("${regionalRoadId}")]`,`position = ${v3((a.x+b.x)/2,regionalRoadHeight(WORLD_SEED,(a.x+b.x)/2,(a.z+b.z)/2)+.08,(a.z+b.z)/2)}`,`rotation_degrees = ${v3(0,rotation,0)}`,`scale = ${v3(length/info.width,1,road.width*2/info.depth)}`,'');
}
mapLines.push('[node name="Luz_Mapa" type="DirectionalLight3D" parent="."]',`rotation_degrees = ${v3(-58,-28,0)}`,'light_energy = 1.25','shadow_enabled = true','','[node name="Camera_Mapa" type="Camera3D" parent="."]',`position = ${v3(0,5900,0)}`,`rotation_degrees = ${v3(-90,0,0)}`,'current = true','fov = 65','');
await writeFile(join(OUT,'Mapa_16x16.tscn'),mapLines.join('\n'),'utf8');

const project=`; Engine configuration file.\n; Editable low-poly map for Na Correria.\nconfig_version=5\n\n[application]\nconfig/name="Na Correria - Mapa Editavel"\nrun/main_scene="res://Mapa_16x16.tscn"\n\n[rendering]\nrenderer/rendering_method="gl_compatibility"\nrenderer/rendering_method.mobile="gl_compatibility"\nenvironment/defaults/default_clear_color=Color(0.56, 0.72, 0.78, 1)\n`;
await writeFile(join(OUT,'project.godot'),project,'utf8');
const readme=['# Mapa editável de Na Correria para Godot','','Abra esta pasta no Godot 4 escolhendo project.godot. Mapa_16x16.tscn coloca as quatro cidades no mapa regional; em Cidades/ cada cidade também pode ser aberta e editada isoladamente.','','## Modelos','','Casas, prédios, pontos públicos, estádio, árvores, parques e ruas são instâncias dos modelos 3D exportados em Models/. Selecione um nó, use Ctrl+D e mova pelo gizmo. Models/manifest.json relaciona os nomes aos GLBs.','','Semáforos e postes continuam temporariamente montados com formas simples, conforme autorizado. O terreno é uma superfície básica para sustentar as cidades.','','## Cidades e quadras','','- Centro Novo: 300 casas e 148 prédios.','- Cidade Aurora: 150 casas e 300 prédios.','- Cidade de Cima: 275 casas e 70 prédios.','- Cidade do Sol: 275 casas e 70 prédios.','- Total: 1.000 casas.','','Em cada cidade, os conjuntos ficam sob Edificios/Conjuntos; ruas, semáforos e praças têm grupos próprios. Prefabs/ contém modelos prontos de casa, prédio comercial e quadra residencial. Duplique uma quadra ou agrupe modelos em um Node3D para criar um bairro.'].join('\n')+'\n';
await writeFile(join(OUT,'README.md'),readme,'utf8');
await writeFile(join(OUT,'MAPA_INFO.json'),JSON.stringify({seed:WORLD_SEED,mapGrid:'16x16',units:'metres',cities:stats},null,2),'utf8');
console.log(JSON.stringify(stats.map(({city,homes,buildings,campuses,roadSegments,signals})=>({city,homes,buildings,campuses,roadSegments,signals}))));
