import * as THREE from 'three';
import {material} from './city.js';
const box=new THREE.BoxGeometry(1,1,1),head=new THREE.SphereGeometry(.5,12,9),tube=new THREE.CylinderGeometry(.5,.5,1,10),dress=new THREE.CylinderGeometry(.27,.48,1,12);
function piece(parent,geo,color,pos,scale){
  const m=new THREE.Mesh(geo,material(color));m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function label(text){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,256,64);
  ctx.fillStyle='rgba(27,42,38,.95)';ctx.beginPath();ctx.roundRect(36,8,184,48,12);ctx.fill();
  ctx.fillStyle='#fff5df';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 27px Arial';ctx.fillText(text,128,32,166);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false,transparent:true}));
  sprite.scale.set(2.5,.625,1);sprite.position.y=2.28;return sprite;
}
export function makeCitizen(scene,a){
  const root=new THREE.Group();root.userData.citizenId=a.id;scene.add(root);
  const body=new THREE.Group();root.add(body);
  piece(body,head,a.skin,[0,1.64,0],[.45,.49,.44]);
  piece(body,head,a.hair,[0,1.76,-.045],[.48,.30,.47]);
  if(a.dress)piece(body,head,a.hair,[0,1.42,-.17],[.42,.58,.18]);
  for(const x of [-.09,.09])piece(body,head,'#26322d',[x,1.67,.204],[.044,.044,.025]);
  piece(body,tube,a.skin,[0,1.40,0],[.16,.17,.16]);
  piece(body,box,a.color,[0,1.15,0],[.52,.52,.33]);
  if(a.dress)piece(body,dress,a.color,[0,.65,0],[.87,1.05,.80]);
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.32,1.34,0);body.add(arm);arms.push(arm);
    piece(arm,tube,a.color,[0,-.21,0],[.16,.42,.16]);piece(arm,head,a.skin,[0,-.45,0],[.15,.17,.14]);
    const leg=new THREE.Group();leg.position.set(side*.13,.78,0);body.add(leg);legs.push(leg);
    piece(leg,box,a.dress?a.color:'#384b55',[0,-.33,0],[.18,.64,.19]);piece(leg,box,'#293530',[0,-.7,.07],[.22,.16,.32]);
  }
  const name=label(a.name);root.add(name);
  root.scale.setScalar(1+(a.id%4)*.025);
  return {root,body,arms,legs,name};
}
export function updateCitizen(model,a,t,selected,showLabels){
  // Activities inside a residence or office are represented in the data; street actions stay visible.
  const indoors=a.active&&['rest','work'].includes(a.action?.kind);
  model.root.visible=!indoors;
  const offset=((a.id%3)-1)*.28;
  model.root.position.set(a.x+offset,.14,a.z+Math.sin(a.id*2.3)*.28);
  model.body.rotation.y=a.angle;
  model.name.visible=showLabels&&(selected||a.id<8);
  model.body.position.y=a.walking?Math.abs(Math.sin(t*8+a.id))*.04:0;
  for(let i=0;i<2;i++){
    const wave=a.walking?Math.sin(t*8+a.id+i*Math.PI)*.48:0;
    model.legs[i].rotation.x=wave;
    model.arms[i].rotation.x=-wave*.65;
  }
  if(a.active&&a.action?.kind==='eat')model.arms[0].rotation.x=-1.38+.17*Math.sin(t*5);
  if(a.active&&a.action?.kind==='social')model.arms[1].rotation.x=-.6+.38*Math.sin(t*4+a.id);
}
