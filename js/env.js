// CURSE OF AMUN - environment detail: bones, wet puddles, drips, bats. Cheap shared geometry, deterministic placement.
import * as THREE from 'three';
const boneM=new THREE.MeshStandardMaterial({color:0xcfc3a6,roughness:.85});
let G=null;
function geos(){return G||(G={shaft:new THREE.CylinderGeometry(.018,.018,.34,8),knob:new THREE.SphereGeometry(.03,8,6),skull:new THREE.SphereGeometry(.1,12,10),jaw:new THREE.BoxGeometry(.11,.04,.1),eye:new THREE.SphereGeometry(.026,8,6),rib:new THREE.TorusGeometry(.12,.011,5,12,Math.PI*.9),pelvis:new THREE.TorusGeometry(.07,.025,6,10)})}
export function makeBonePile(rnd){
  const g=geos(),p=new THREE.Group();const dark=new THREE.MeshBasicMaterial({color:0x090705});
  const sk=new THREE.Mesh(g.skull,boneM);sk.scale.set(1,.92,1.1);sk.position.set(0,.1,0);sk.rotation.set(0,rnd()*6,.25);p.add(sk);
  for(const s of[-1,1]){const e=new THREE.Mesh(g.eye,dark);e.position.set(s*.04,.11,.085);e.rotation.copy(sk.rotation);sk.add(e);e.position.set(s*.04,.0,.085)}
  const jaw=new THREE.Mesh(g.jaw,boneM);jaw.position.set(0,-.07,.04);sk.add(jaw);
  const n=4+Math.floor(rnd()*3);for(let i=0;i<n;i++){const b=new THREE.Group();const sh=new THREE.Mesh(g.shaft,boneM);b.add(sh);for(const y of[-.17,.17])for(const x of[-.012,.012]){const k=new THREE.Mesh(g.knob,boneM);k.position.set(x,y,0);b.add(k)}
    b.position.set((rnd()-.5)*.7,.03,(rnd()-.5)*.7);b.rotation.set(Math.PI/2+(rnd()-.5)*.2,0,rnd()*6);p.add(b)}
  for(let i=0;i<4;i++){const r=new THREE.Mesh(g.rib,boneM);r.position.set(.2+(rnd()-.5)*.2,.04+i*.012,(rnd()-.5)*.3+.15*i);r.rotation.set(Math.PI/2,0,rnd()*3);p.add(r)}
  p.traverse(o=>{if(o.isMesh)o.castShadow=true});p.rotation.y=rnd()*6;return p;
}
export function makePuddle(rnd,r){
  const m=new THREE.Mesh(new THREE.CircleGeometry(r,28),new THREE.MeshStandardMaterial({color:0x0a0e14,roughness:.12,metalness:.45,transparent:true,opacity:.88,polygonOffset:true,polygonOffsetFactor:-4,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.scale.y=.7+rnd()*.5;m.rotation.z=rnd()*6;m.renderOrder=2;return m;
}
// drips: a handful of falling droplets + expanding ripple rings over puddles near the player
export class Drips{
  constructor(scene,n=6){this.n=n;this.sc=scene;const pos=new Float32Array(n*3);this.pos=pos;this.t=new Float32Array(n).map((_,i)=>i*.37);this.target=new Array(n).fill(null);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));this.pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xaab8c0,size:.035,transparent:true,opacity:.8,depthWrite:false}));this.pts.frustumCulled=false;scene.add(this.pts);
    this.rings=[];const rg=new THREE.RingGeometry(.9,1,24);for(let i=0;i<n;i++){const r=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:0x9aa8b0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.visible=false;scene.add(r);this.rings.push(r)}}
  update(dt,px,pz,puddles){
    const near=puddles.map(p=>[(p.x-px)**2+(p.z-pz)**2,p]).sort((a,b)=>a[0]-b[0]).slice(0,this.n);
    for(let i=0;i<this.n;i++){const c=near[i];const ring=this.rings[i];if(!c||c[0]>100){this.pos[i*3+1]=-9;ring.visible=false;continue}
      const p=c[1];this.t[i]+=dt;const T=this.t[i]%1.6;const y=3.4-9.8*.5*Math.pow(Math.min(T,.83),2)*1.0;
      if(T<.83){this.pos[i*3]=p.x;this.pos[i*3+1]=Math.max(.05,y);this.pos[i*3+2]=p.z;ring.visible=false}
      else{this.pos[i*3+1]=-9;const u=(T-.83)/.77;ring.visible=true;ring.position.set(p.x,.03,p.z);ring.scale.setScalar(.05+u*.35);ring.material.opacity=(1-u)*.5}}
    this.pts.geometry.attributes.position.needsUpdate=true}
  setVisible(v){this.pts.visible=v;if(!v)this.rings.forEach(r=>r.visible=false)}
  dispose(){this.sc.remove(this.pts);this.rings.forEach(r=>this.sc.remove(r))}
}
// bats: dark flapping silhouettes circling in the vaults near the player
export class Bats{
  constructor(scene,n=6){this.n=n;this.g=new THREE.Group();scene.add(this.g);this.sc=scene;
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(.28,.1);shape.lineTo(.2,-.02);shape.lineTo(.12,.02);shape.lineTo(.0,-.08);shape.lineTo(.0,0);
    const wg=new THREE.ShapeGeometry(shape);const mat=new THREE.MeshBasicMaterial({color:0x050403,side:THREE.DoubleSide,fog:true});
    this.b=[];for(let i=0;i<n;i++){const root=new THREE.Group();const l=new THREE.Mesh(wg,mat),r=new THREE.Mesh(wg,mat);r.scale.x=-1;const body=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),mat);body.scale.z=1.6;root.add(l,r,body);root.userData={a:Math.random()*6,rad:2.5+Math.random()*4,h:2.7+Math.random()*.6,sp:.6+Math.random()*.6,l,r,ph:Math.random()*6};this.g.add(root);this.b.push(root)}}
  update(t,dt,px,pz){for(const b of this.b){const u=b.userData;u.a+=dt*u.sp;const x=px+Math.cos(u.a)*u.rad,z=pz+Math.sin(u.a*1.3)*u.rad,y=u.h+Math.sin(u.a*2.1)*.25;b.position.set(x,y,z);b.rotation.y=-u.a*1.0+Math.PI/2;const f=Math.sin(t*16+u.ph)*.7;u.l.rotation.z=f;u.r.rotation.z=-f}}
  setVisible(v){this.g.visible=v}
  dispose(){this.sc.remove(this.g)}
}
