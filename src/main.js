import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildCity,createTraffic} from './city.js';
import {makeCitizen,updateCitizen} from './characters.js';
import {Simulation} from './simulation.js';
import {GRAPH} from './world.js';
import {createUI} from './ui.js';
import './style.css';

let sim=new Simulation(),selected=0,paused=false,speed=1,cameraMode='overview';
let showLabels=true,showRoute=true,shadows=true;
let cameraAnimation=null;
const app=document.querySelector('#app');
const SAVE_KEY='synthara.v1.local-save';

const ui=createUI(app,{
  pause(){paused=!paused;refreshUI()},
  speed(s){speed=s;refreshUI()},
  camera(mode){setCamera(mode)},
  follow(){const a=sim.agents[selected];if(!a)return;moveCamera([a.x+9,7,a.z+11],[a.x,1,a.z]);cameraMode='focus';refreshUI()},
  select(id){if(sim.agents.some(c=>c.id===id)){selected=id;refreshUI();updateRoute()}},
  option(key,on){
    if(key==='labels')showLabels=on;
    if(key==='route'){showRoute=on;updateRoute()}
    if(key==='shadows'){shadows=on;renderer.shadowMap.enabled=on;scene.traverse(o=>{if(o.isMesh&&o.material)o.material.needsUpdate=true});renderer.shadowMap.needsUpdate=true}
  },
  shortage(){sim.shortage();ui.toast('Food shortage triggered');refreshUI()},
  restock(){sim.restock();ui.toast('Market replenished');refreshUI()},
  grant(){sim.grant();ui.toast('Support payment distributed');refreshUI()},
  add(){if(sim.addCitizen()){syncModels();refreshUI();ui.toast('A new resident joined')}},
  save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(sim.snapshot()));ui.toast('Simulation saved locally')}catch{ui.toast('Unable to save in this browser')}},
  load(){try{const data=localStorage.getItem(SAVE_KEY);if(!data){ui.toast('No saved simulation yet');return}sim=Simulation.restore(JSON.parse(data));selected=0;resetModels();refreshUI();updateRoute();ui.toast('Saved simulation restored')}catch{ui.toast('Save could not be restored')}},
  reset(){if(window.confirm('Start a new simulation? Your last saved checkpoint will remain available.')){sim=new Simulation();selected=0;paused=false;resetModels();refreshUI();updateRoute();setCamera('overview');ui.toast('New simulation started')}}
});
const scene=new THREE.Scene();
scene.background=new THREE.Color('#b7c9c4');scene.fog=new THREE.Fog('#b7c9c4',92,175);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.domElement.className='world';renderer.domElement.setAttribute('aria-label','Interactive 3D view of Synthara');
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
ui.view.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(46,1,.1,240);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=5;controls.maxDistance=115;controls.maxPolarAngle=Math.PI*.49;
const hemi=new THREE.HemisphereLight('#e3ecdb','#77816b',2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d6',2.4);sun.position.set(-24,44,24);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:38,bottom:-38,near:1,far:100});sun.shadow.normalBias=.04;sun.shadow.bias=-.0003;scene.add(sun);
buildCity(scene);const updateTraffic=createTraffic(scene);
const models=new Map();
function syncModels(){for(const a of sim.agents)if(!models.has(a.id))models.set(a.id,makeCitizen(scene,a))}
function resetModels(){
  for(const m of models.values()){scene.remove(m.root);m.name.material.map.dispose();m.name.material.dispose()}
  models.clear();syncModels();
}
syncModels();
const routeLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:'#f2d78b',dashSize:.40,gapSize:.23,transparent:true,opacity:.96,depthWrite:false}));routeLine.renderOrder=2;scene.add(routeLine);
let routeKey='';
function updateRoute(){
  const a=sim.agents[selected];if(!a||!showRoute||a.active||!a.route.length){routeLine.visible=false;return}
  const key=[selected,a.routeIndex,a.x.toFixed(1),a.z.toFixed(1),...a.route].join('|');
  if(routeKey!==key){routeKey=key;const pts=[new THREE.Vector3(a.x,.24,a.z)];
    for(const id of a.route.slice(a.routeIndex)){const p=GRAPH.get(id);if(p)pts.push(new THREE.Vector3(p.x,.24,p.z))}
    routeLine.geometry.dispose();routeLine.geometry=new THREE.BufferGeometry().setFromPoints(pts);routeLine.computeLineDistances()}
  routeLine.visible=true;
}
const ring=new THREE.Mesh(new THREE.RingGeometry(.47,.58,24),new THREE.MeshBasicMaterial({color:'#ffe5a4',side:THREE.DoubleSide,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;scene.add(ring);
const presets={overview:{position:[51,44,55],target:[0,1.5,0]},street:{position:[34,7,4.5],target:[-6,2.9,-.3]},top:{position:[.01,76,.01],target:[0,0,0]}};
function moveCamera(pos,target){
  cameraAnimation={start:camera.position.clone(),end:new THREE.Vector3(...pos),startTarget:controls.target.clone(),endTarget:new THREE.Vector3(...target),time:0};
}
function setCamera(mode){const p=presets[mode];if(!p)return;cameraMode=mode;moveCamera(p.position,p.target);refreshUI()}
camera.position.set(...presets.overview.position);controls.target.set(...presets.overview.target);controls.update();
const resize=()=>{const w=ui.view.clientWidth,h=ui.view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
new ResizeObserver(resize).observe(ui.view);resize();
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  const roots=[...models.values()].filter(m=>m.root.visible).map(m=>m.root);
  const hit=raycaster.intersectObjects(roots,true)[0];if(hit){let obj=hit.object;while(obj&&obj.userData.citizenId===undefined)obj=obj.parent;if(obj){selected=obj.userData.citizenId;refreshUI();updateRoute()}}
});
const dayColor=new THREE.Color('#b7c9c4'),nightColor=new THREE.Color('#354758'),sunset=new THREE.Color('#e3bca0');
function lighting(){
  const h=sim.hour;
  const daylight=THREE.MathUtils.smoothstep(h,5,8)*(1-THREE.MathUtils.smoothstep(h,18,21));
  const warm=(1-daylight)*.15+(1-Math.min(1,Math.abs(h-18)/2))*.28;
  scene.background.copy(nightColor).lerp(dayColor,daylight).lerp(sunset,warm);scene.fog.color.copy(scene.background);
  hemi.intensity=.7+1.4*daylight;sun.intensity=.18+2.25*daylight;
}
function refreshUI(){ui.update(sim,selected,paused,speed,cameraMode)}
let previous=performance.now(),lastUI=-Infinity;
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden){previous=now;return}
  // Limit rendering work for modest laptop GPUs.
  if(now-previous < 1000/30 - 1) return;
  const dt=Math.min(Math.max(0,(now-previous)/1000),.10);previous=now;
  if(!paused){let remaining=dt*speed;while(remaining>0){const tick=Math.min(remaining,.1);sim.step(tick);remaining-=tick}}
  if(cameraAnimation){cameraAnimation.time+=dt;const p=Math.min(1,cameraAnimation.time/.6),q=p*p*(3-2*p);camera.position.lerpVectors(cameraAnimation.start,cameraAnimation.end,q);controls.target.lerpVectors(cameraAnimation.startTarget,cameraAnimation.endTarget,q);if(p>=1)cameraAnimation=null}
  controls.update();
  updateTraffic(sim.time);lighting();
  for(const a of sim.agents)updateCitizen(models.get(a.id),a,sim.time,a.id===selected,showLabels);
  const a=sim.agents[selected];ring.visible=!!a&&models.get(a.id).root.visible;
  if(a)ring.position.set(a.x,.21,a.z);
  if(now-lastUI>250){lastUI=now;refreshUI();updateRoute()}
  renderer.render(scene,camera);
}
refreshUI();requestAnimationFrame(frame);
