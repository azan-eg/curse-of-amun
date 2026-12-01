// CURSE OF AMUN - first-person hand holding the torch (+ flame, torch light)
import * as THREE from 'three';
import {place} from './models.js';
export function makeHand(camera){
  const root=new THREE.Group();const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.8},o));
  const wood=std({color:0x4a2c12}),cloth=std({color:0x2b2018,roughness:1}),skin=std({color:0x9b6b4a,roughness:.7}),sleeve=std({color:0x5b4a32,roughness:1}),metal=std({color:0x8a6a2a,metalness:.7,roughness:.4});
  const torch=new THREE.Group();
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.02,.028,.5,12),wood);torch.add(handle);
  const wrap=new THREE.Mesh(new THREE.CylinderGeometry(.045,.03,.14,12),cloth);wrap.position.y=.31;torch.add(wrap);
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.06,.04,.05,14),metal);bowl.position.y=.37;torch.add(bowl);
  const fc=document.createElement('canvas');fc.width=fc.height=128;{const g=fc.getContext('2d');const gr=g.createRadialGradient(64,80,4,64,64,60);gr.addColorStop(0,'rgba(255,250,200,1)');gr.addColorStop(.3,'rgba(255,170,50,.9)');gr.addColorStop(.7,'rgba(255,90,10,.35)');gr.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=gr;g.beginPath();g.moveTo(64,2);g.quadraticCurveTo(110,70,92,100);g.quadraticCurveTo(64,128,36,100);g.quadraticCurveTo(18,70,64,2);g.fill()}
  const flame=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(fc),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));flame.scale.set(.11,.17,1);flame.position.y=.46;torch.add(flame);
  const N=18,sp=new Float32Array(N*3),sv=new Float32Array(N*3),sl=new Float32Array(N);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const dotC=document.createElement('canvas');dotC.width=dotC.height=16;{const x=dotC.getContext('2d');const gr=x.createRadialGradient(8,8,0,8,8,8);gr.addColorStop(0,'rgba(255,220,140,1)');gr.addColorStop(1,'rgba(255,120,30,0)');x.fillStyle=gr;x.fillRect(0,0,16,16)}
  const spk=new THREE.Points(sg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(dotC),color:0xffffff,size:.007,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));spk.frustumCulled=false;torch.add(spk);
  const sc2=document.createElement('canvas');sc2.width=sc2.height=64;{const x=sc2.getContext('2d');const gr=x.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(80,70,60,.5)');gr.addColorStop(1,'rgba(80,70,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}
  const smokeT=new THREE.CanvasTexture(sc2);const smoke=[];for(let i=0;i<4;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false,fog:false}));m.userData.o=i/4;torch.add(m);smoke.push(m)}
  const fist=new THREE.Mesh(new THREE.SphereGeometry(.05,14,12),skin);fist.scale.set(1.1,.9,1.1);fist.position.y=-.02;torch.add(fist);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.04,.055,.55,12),sleeve);arm.position.set(0,-.25,.12);arm.rotation.x=-.7;torch.add(arm);
  torch.position.set(0,0,0);root.add(torch);
  root.scale.setScalar(.62);root.position.set(.07,-.3,-.5);root.rotation.set(.28,0,-.1);camera.add(root);
  const light=new THREE.PointLight(0xffc489,30,15,1.4);camera.add(light);light.position.set(.1,-.0,-.75);
  const glow=new THREE.PointLight(0xffc890,1.5,1.4,2);camera.add(glow);glow.position.set(.0,-.12,-.32);
  return{root,torch,flame,light,glow,on:true,fuel:1,
    useModel(m){if(!m||this.modeled)return;this.modeled=true;handle.visible=wrap.visible=bowl.visible=false;const t=place(m,1.0);t.position.y=-.2;torch.add(t);flame.position.y=.43},
    set(on){this.on=on;flame.visible=on;light.visible=on;glow.visible=on},
    sparks:spk,
    update(t,dt,speed,bob){const k=this.on?1:0;
      spk.visible=this.on;for(const m of smoke)m.visible=this.on;
      if(this.on){for(let i=0;i<N;i++){sl[i]-=dt;if(sl[i]<=0){sl[i]=.4+Math.random()*.8;sp[i*3]=(Math.random()-.5)*.03;sp[i*3+1]=.5;sp[i*3+2]=(Math.random()-.5)*.03;sv[i*3]=(Math.random()-.5)*.12;sv[i*3+1]=.1+Math.random()*.2;sv[i*3+2]=(Math.random()-.5)*.12}
        sp[i*3]+=sv[i*3]*dt;sp[i*3+1]+=sv[i*3+1]*dt;sp[i*3+2]+=sv[i*3+2]*dt}sg.attributes.position.needsUpdate=true;
        for(const m of smoke){const u=((t*.35+m.userData.o)%1);m.position.set(Math.sin(t*2+m.userData.o*9)*.02*u,.58+u*.28,0);m.scale.setScalar(.06+u*.14);m.material.opacity=(1-u)*.5}}
      const fl=1+Math.sin(t*9)*.07+Math.sin(t*23)*.05+Math.sin(t*41+1)*.03;
      this.light.intensity=30*fl*k;this.glow.intensity=1.6*fl*k;flame.scale.set(.11*(1+Math.sin(t*14)*.08),.17*fl,1);flame.position.x=Math.sin(t*11)*.006;
      root.position.x=.07+Math.sin(bob*.5)*.012*Math.min(1,speed/3);root.position.y=-.3+Math.abs(Math.sin(bob*.5))*-.015*Math.min(1,speed/3)+Math.sin(t*1.7)*.003;
      root.rotation.z=-.12+Math.sin(bob*.5)*.03*Math.min(1,speed/3)}};
}
export function makeDust(scene,n=260){
  const g=new THREE.BufferGeometry();const pos=new Float32Array(n*3),vel=new Float32Array(n*3);
  for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*16;pos[i*3+1]=Math.random()*3.4;pos[i*3+2]=(Math.random()-.5)*16;vel[i*3]=(Math.random()-.5)*.1;vel[i*3+1]=(Math.random()-.5)*.05;vel[i*3+2]=(Math.random()-.5)*.1}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,230,180,.9)');gr.addColorStop(1,'rgba(255,230,180,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.045,map:new THREE.CanvasTexture(c),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));pts.frustumCulled=false;scene.add(pts);
  return{pts,update(dt,px,py,pz){const p=g.attributes.position.array;for(let i=0;i<n;i++){let a=p[i*3]+vel[i*3]*dt,b=p[i*3+1]+vel[i*3+1]*dt,d=p[i*3+2]+vel[i*3+2]*dt;
    if(a-px>8)a-=16;if(a-px<-8)a+=16;if(d-pz>8)d-=16;if(d-pz<-8)d+=16;if(b>3.5)b=.1;if(b<.1)b=3.5;p[i*3]=a;p[i*3+1]=b;p[i*3+2]=d}g.attributes.position.needsUpdate=true}};
}
