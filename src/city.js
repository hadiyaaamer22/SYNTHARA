import * as THREE from 'three';
import { PLACES, CROSS_X } from './world.js';

const sharedGeometry={
  box:new THREE.BoxGeometry(1,1,1),
  cylinder:new THREE.CylinderGeometry(.5,.5,1,10),
  cone:new THREE.CylinderGeometry(.18,.5,1,8),
  leaf:new THREE.IcosahedronGeometry(.5,1)
};
const materialCache=new Map();
export function material(color){
  if(!materialCache.has(color))materialCache.set(color,new THREE.MeshStandardMaterial({color,roughness:.86}));
  return materialCache.get(color)
}
export function buildCity(scene){
  const batches=new Map(),temp=new THREE.Object3D();
  function part(shape,color,x,y,z,w,h,d,ry=0,shadow=true){
    const key=shape+'|'+color+'|'+shadow;
    if(!batches.has(key))batches.set(key,{shape,color,shadow,matrices:[]});
    temp.position.set(x,y,z);temp.rotation.set(0,ry,0);temp.scale.set(w,h,d);temp.updateMatrix();
    batches.get(key).matrices.push(temp.matrix.clone());
  }
  const box=(x,y,z,w,h,d,c,shadow=true)=>part('box',c,x,y,z,w,h,d,0,shadow);
  function sign(text,x,y,z,dir,color='#344a41',width=5.6){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,96);
    ctx.fillStyle='#f7ecd3';ctx.font='bold 35px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,49,482);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const s=new THREE.Mesh(new THREE.PlaneGeometry(width,1.05),new THREE.MeshBasicMaterial({map:tex}));
    s.position.set(x,y,z);s.rotation.y=dir===1?0:Math.PI;scene.add(s);
  }
  // A small neighborhood, with the footpath graph aligned to the mesh.
  box(0,-.33,0,78,.65,52,'#66775d');
  box(0,-.065,0,76,.14,7.4,'#3b4446',false);
  for(const x of [-13.5,13.5])box(x,-.06,0,6.7,.15,50,'#3b4446',false);
  // Pavement and raised curbs.
  for(const z of [-14,14])for(const x of [-26.5,0,26.5]){
    const w=x===0?19.8:20.4;
    box(x,.045,z,w,.17,20.4,'#b8ad95',false);
    box(x,.12,Math.sign(z)*3.83,w,.21,.25,'#dfd3ba',false);
    for(let i=-9;i<=9;i+=2)box(x+i,.143,Math.sign(z)*4.7,.045,.018,1.7,'#9f9886',false);
  }
  for(let x=-35;x<=35;x+=4){
    if(Math.abs(Math.abs(x)-13.5)>4)box(x,.025,0,1.8,.025,.10,'#ded7bc',false);
  }
  for(const x of [-13.5,13.5])for(let z=-23;z<=23;z+=4){
    if(Math.abs(z)>5)box(x,.029,z,.10,.025,1.8,'#ded7bc',false);
  }
  for(const x of CROSS_X)if(Math.abs(x)<35){
    for(let k=-3;k<=3;k++)box(x,.031,k*.96,1.65,.025,.40,'#e8e0d1',false);
  }
  for(const x of [-13.5,13.5])for(const z of [-5,5,-22,22]){
    for(let k=-3;k<=3;k++)box(x+k*.86,.032,z,.34,.024,1.2,'#e8e0d1',false);
  }
  function tree(x,z,scale=1){
    box(x,.22,z,.95,.28,.95,'#8c8a73');
    box(x,.368,z,.76,.02,.76,'#59734b',false);
    part('cylinder','#715740',x,1.08*scale,z,.27*scale,1.8*scale,.27*scale);
    part('leaf','#608653',x,2.35*scale,z,1.9*scale,2.2*scale,1.9*scale);
    part('leaf','#7ca05d',x+.37*scale,2.57*scale,z+.12,1.1*scale,1.36*scale,1.1*scale);
  }
  function bench(x,z,ry=0){
    part('box','#86684a',x,.56,z,1.48,.13,.48,ry);
    part('box','#86684a',x,.88,z-.15,1.48,.40,.1,ry);
    for(const dx of [-.55,.55])box(x+dx,.29,z,.10,.45,.37,'#39494a');
  }
  function building(p){
    const {x,z,color,floors,kind}=p, dir=z<0?1:-1;
    const w=6.5,d=10,h=floors*2.6,fy=z+dir*d/2;
    if(!floors){
      box(x,.16,z,6.8,.15,11,'#7e9a66');
      box(x,.253,z,.95,.05,9,'#d7caaf',false);
      box(x,.25,z,5.7,.045,1.2,'#d7caaf',false);
      tree(x-2,z-2,.88);tree(x+2,z+2,.85);bench(x-1.6,z+3);bench(x+1.6,z-3);
      // Small paved entrance and a park sign.
      box(x,.16,dir===1?-6:6,2,.08,3,'#cfc2a7',false);
      sign(p.name,x,1.32,z+dir*5.4,dir,'#53694a',5.3);
      return;
    }
    box(x,.20,z,w+.55,.35,d+.5,'#908a76');
    box(x,h/2+.33,z,w,h,d,color);
    box(x,h+.35,z,w+.24,.23,d+.24,'#c9b89b');
    box(x,h+.54,z,w+.06,.14,d+.06,'#515d59');
    // Different roof structures and chimneys.
    if(kind==='home'&&floors===2){
      const roof=new THREE.Mesh(new THREE.ConeGeometry(1,1.8,4),material('#795448'));
      roof.rotation.y=Math.PI/4;roof.scale.set(w*.75,1,d*.75);roof.position.set(x,h+1.1,z);roof.castShadow=true;roof.receiveShadow=true;scene.add(roof);
      box(x+1.6,h+1.25,z-.8,.58,1.35,.58,'#9d765c');
    }else{
      box(x+w*.23,h+.91,z-d*.18,1.4,.63,1.7,'#737d77');
      box(x,h+.64,z+d*.42,w,.4,.18,'#9c9786');
    }
    // Facades, window sills, masonry courses and trim.
    for(let f=0;f<floors;f++){
      const y=.35+f*2.6;
      box(x,y+.12,fy+dir*.04,w+.04,.13,.14,'#c9b89b');
      if(kind!=='work'){
        for(let row=1;row<=6;row++)box(x,y+row*.37,fy+dir*.015,w-.06,.023,.025,'#725c49',false);
      }
      for(const dx of [-2.05,0,2.05]){
        if(f===0&&(kind==='food'||dx===0))continue;
        const winW=kind==='work'?1.55:1.12;
        box(x+dx,y+1.5,fy+dir*.055,winW+.22,1.58,.15,'#e0d5bd');
        box(x+dx,y+1.5,fy+dir*.145,winW,1.34,.06,'#48676a');
        box(x+dx,y+1.5,fy+dir*.19,.06,1.34,.025,'#bcbea8',false);
        box(x+dx,y+.8,fy+dir*.19,winW+.36,.12,.38,'#a99d81');
      }
      for(const sx of [-1,1])for(const dz of [-2.6,2.6]){
        box(x+sx*(w/2+.03),y+1.5,z+dz,.11,1.5,1.17,'#d7cbb2');
        box(x+sx*(w/2+.1),y+1.5,z+dz,.035,1.25,.95,'#4c6968');
      }
      for(const dx of [-2,0,2]){
        box(x+dx,y+1.5,z-dir*(d/2+.04),1.14,1.4,.12,'#c6b59b');
        box(x+dx,y+1.5,z-dir*(d/2+.12),.90,1.16,.06,'#526e6f');
      }
    }
    box(x,1.32,fy+dir*.11,1.35,2.10,.19,'#3f5049');
    box(x+.42,1.27,fy+dir*.23,.08,.13,.08,'#dbbe78');
    box(x,.23,fy+dir*.65,2,.13,1.35,'#d8cbb1');
    box(x,.155,dir===1?-6:6,1.8,.06,2.6,'#d9cbb3',false);
    if(kind==='food'){
      for(const dx of [-1.96,1.96]){
        box(x+dx,1.43,fy+dir*.15,2.25,2.05,.17,'#465e5a');
        box(x+dx,1.43,fy+dir*.25,2.05,1.83,.055,'#729697');
        box(x+dx,1.43,fy+dir*.30,.07,1.83,.045,'#ede0c5',false);
      }
      for(let i=0;i<12;i++){
        const stripe=i%2===0?'#b55c48':'#e6d4b5';
        box(x+(i-5.5)*.53,2.65,fy+dir*.72,.525,.13,1.20,stripe);
        box(x+(i-5.5)*.53,2.52,fy+dir*1.27,.525,.26,.09,stripe);
      }
      sign(p.name,x,3.2,fy+dir*.22,dir,'#5b6d55');
    }else if(kind==='work'||kind==='social'){
      sign(p.name,x,2.8,fy+dir*.22,dir,'#364d54',5.4);
    }else {
      sign(p.name,x,2.78,fy+dir*.22,dir,'#665241',5.25);
      for(const dx of [-2.6,2.6]){
        box(x+dx,.43,fy+dir*.65,.78,.48,.65,'#a57454');
        part('leaf','#789150',x+dx,.92,fy+dir*.65,.7,.8,.65);
      }
    }
  }
  for(const p of PLACES)building(p);
  // Street furniture, green rear courtyards, and café tables.
  for(const z of [-5.25,5.25])for(const x of [-34,-25.5,-19.5,-8.4,0,8.4,19.5,25.5,34]){
    if(x!==0)tree(x,z+Math.sign(z)*1.15,.75);
  }
  for(const z of [-20.4,20.4])for(const x of [-34,-26,-19,-8,0,8,19,26,34]){
    tree(x,z,.86);if(x===0||x===26)bench(x,z+Math.sign(z)*1.3);
  }
  for(const z of [-4.4,4.4])for(const x of [-32,-20,-8,8,20,32]){
    box(x,1.65,z,.1,3.1,.1,'#485752');box(x,3.16,z-Math.sign(z)*.36,.09,.10,.82,'#485752');
    box(x,3.08,z-Math.sign(z)*.72,.37,.19,.41,'#e8d8a7');
  }
  for(const x of [-18,-9,9,18])for(const z of [-4.05,4.05]){
    box(x,1.55,z,.14,3.0,.14,'#4b5a54');
    box(x,2.93,z,.42,.89,.38,'#283735');
    for(let i=0;i<3;i++)part('leaf',['#b85742','#d9ad47','#659b59'][i],x,3.21-i*.27,z+Math.sign(z)*.21,.18,.18,.12);
  }
  for(const x of [19.8,24.3]){
    part('cylinder','#95704f',x,.77,-8.0,.82,.12,.82);box(x,.45,-8,.12,.55,.12,'#46554e');
    for(const dx of [-.61,.61]){box(x+dx,.41,-8,.35,.13,.35,'#7c9480');box(x+dx,.21,-8,.10,.38,.10,'#46554e')}
  }
  for(const batch of batches.values()){
    const mesh=new THREE.InstancedMesh(sharedGeometry[batch.shape],material(batch.color),batch.matrices.length);
    batch.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;
    mesh.castShadow=batch.shadow;mesh.receiveShadow=true;scene.add(mesh);
  }
  return {batches:batches.size};
}

const smallBox=new THREE.BoxGeometry(1,1,1),smallWheel=new THREE.CylinderGeometry(.5,.5,1,12);
function addMesh(parent,geo,color,pos,scale){
  const m=new THREE.Mesh(geo,material(color));m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
export function createTraffic(scene){
  const specs=[[-27,-1.82,1,'#d2a84e'],[-5,-1.82,1,'#829ba5'],[18,-1.82,1,'#bc6255'],[27,1.82,-1,'#8a9c75'],[4,1.82,-1,'#dad3bd'],[-19,1.82,-1,'#697b95']];
  const cars=specs.map(([start,z,dir,color])=>{
    const g=new THREE.Group();scene.add(g);
    addMesh(g,smallBox,color,[0,.51,0],[2.65,.53,1.18]);
    addMesh(g,smallBox,'#456065',[-.17,.96,0],[1.35,.43,1.04]);
    addMesh(g,smallBox,color,[-.17,1.22,0],[1.42,.13,1.08]);
    for(const x of [-.85,.85])for(const side of [-1,1]){
      const wheel=addMesh(g,smallWheel,'#283032',[x,.33,side*.59],[.59,.23,.59]);wheel.rotation.x=Math.PI/2;
      const hub=addMesh(g,smallWheel,'#a6aaa0',[x,.33,side*.72],[.28,.035,.28]);hub.rotation.x=Math.PI/2;
    }
    for(const iz of [-.42,.42]){
      addMesh(g,smallBox,'#e3dac1',[1.34,.57,iz],[.04,.15,.24]);
      addMesh(g,smallBox,'#b74736',[-1.34,.57,iz],[.04,.15,.20]);
    }
    g.rotation.y=dir===1?0:Math.PI;g.position.set(start,.05,z);
    return {g,start,z,dir};
  });
  return function updateTraffic(t){
    for(const c of cars)c.g.position.x=(((c.start+c.dir*t*2.4+39)%78)+78)%78-39;
  };
}
