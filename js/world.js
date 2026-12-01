// CURSE OF AMUN - builds the 3D pyramid interior from a maze grid
import * as THREE from 'three';
import {place} from './models.js';
import {CELL} from './player.js';
import {buildProps} from './props.js';
export const WALL_H=3.6;
const loader=new THREE.TextureLoader();
const loadTex=(u,srgb)=>new Promise(r=>loader.load(u,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;r(t)}));
function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// carved hieroglyph painter
function glyph(g,x,y,s,k){g.save();g.translate(x,y);g.lineCap='round';g.lineJoin='round';
  const d=(dx,dy,col,w)=>{g.save();g.translate(dx,dy);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w;
    if(k==0){g.beginPath();g.moveTo(-s*.45,0);g.quadraticCurveTo(0,-s*.35,s*.45,0);g.quadraticCurveTo(0,s*.25,-s*.45,0);g.stroke();g.beginPath();g.arc(0,-s*.02,s*.1,0,7);g.fill()}
    else if(k==1){g.beginPath();g.ellipse(0,-s*.28,s*.16,s*.2,0,0,7);g.stroke();g.beginPath();g.moveTo(-s*.32,0);g.lineTo(s*.32,0);g.moveTo(0,s*.05);g.lineTo(0,s*.5);g.stroke()}
    else if(k==2){g.beginPath();g.moveTo(-s*.45,s*.05);for(let i=0;i<4;i++){g.quadraticCurveTo(-s*.45+i*s*.225+s*.056,-s*.15,-s*.45+(i+.5)*s*.225,s*.05);g.quadraticCurveTo(-s*.45+i*s*.225+s*.17,s*.25,-s*.45+(i+1)*s*.225,s*.05)}g.stroke()}
    else if(k==3){g.beginPath();g.moveTo(0,-s*.45);g.lineTo(s*.32,s*.4);g.lineTo(-s*.32,s*.4);g.closePath();g.stroke()}
    else if(k==4){g.beginPath();g.moveTo(-s*.35,s*.3);g.quadraticCurveTo(-s*.3,-s*.3,s*.05,-s*.3);g.quadraticCurveTo(s*.3,-s*.3,s*.3,-s*.1);g.lineTo(s*.4,-s*.05);g.lineTo(s*.28,0);g.lineTo(s*.2,s*.3);g.stroke()}
    else{g.beginPath();g.moveTo(0,-s*.5);g.lineTo(0,s*.5);g.stroke();for(let i=0;i<5;i++){g.beginPath();g.moveTo(0,-s*.4+i*s*.18);g.lineTo(s*.28,-s*.28+i*s*.18);g.moveTo(0,-s*.4+i*s*.18);g.lineTo(-s*.28,-s*.28+i*s*.18);g.stroke()}}
    g.restore()};
  d(1.5,2,'rgba(255,235,190,.3)',s*.08);d(-.5,-.5,'rgba(25,12,2,.85)',s*.085);g.restore()}
function wallCanvas(base,seed,withGlyphs){const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),rnd=rng32(seed);
  g.drawImage(base,0,0,S,S);g.globalCompositeOperation='multiply';g.fillStyle=['#cdbb98','#bfb4a0','#d3c7aa','#9ca09c','#8f9094','#b8aa94'][Math.floor(rnd()*6)];g.fillRect(0,0,S,S);g.globalCompositeOperation='source-over';
  for(let i=0;i<40;i++){{const gr=g.createRadialGradient(0,0,0,0,0,1);const x=rnd()*S,y=rnd()*S,rr=20+rnd()*70,dk=rnd()<.6;const rg=g.createRadialGradient(x,y,0,x,y,rr);rg.addColorStop(0,dk?'rgba(20,12,4,.12)':'rgba(255,235,200,.08)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(x-rr,y-rr,rr*2,rr*2)}}
  // large block seams so each wall reads as masonry
  g.fillStyle='rgba(20,10,2,.35)';g.fillRect(0,0,S,4);g.fillRect(0,S/2-2,S,4);g.fillRect(0,S-4,S,4);g.fillRect(0,0,4,S);g.fillRect(S-4,0,4,S);g.fillRect(S/2+(rnd()<.5?-60:60),0,3,S/2);
  if(withGlyphs){const band=(y,h,col)=>{g.globalAlpha=.8;g.fillStyle=col;g.fillRect(0,y,S,h);g.globalAlpha=1;g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,y,S,2);g.fillRect(0,y+h-2,S,2)};band(14,16,'#1c4f8a');band(34,6,'#a8321f');
    for(let r=0;r<2;r++){const y=120+r*150;for(let i=0;i<9;i++)glyph(g,30+i*52,y,44,Math.floor(rnd()*6))}
    if(rnd()<.5){g.strokeStyle='rgba(25,12,2,.85)';g.lineWidth=4;g.beginPath();g.roundRect(S/2-70,185,140,70,35);g.stroke()}}
  const ao=g.createLinearGradient(0,0,0,S);ao.addColorStop(0,'rgba(0,0,0,.5)');ao.addColorStop(.2,'rgba(0,0,0,0)');ao.addColorStop(.8,'rgba(0,0,0,0)');ao.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=ao;g.fillRect(0,0,S,S);
  // cracks
  g.strokeStyle='rgba(20,10,2,.55)';g.lineWidth=1.6;for(let i=0;i<2;i++){let x=rnd()*S,y=rnd()*S;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(rnd()-.5)*40;y+=rnd()*28;g.lineTo(x,y)}g.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
export async function buildWorld(maze,scene,models={}){
  const [stoneC,stoneN,rough,aoT]=await Promise.all([new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='assets/stone_c.jpg'}),loadTex('assets/stone_n.jpg'),loadTex('assets/plaster_r.jpg'),loadTex('assets/plaster_ao.jpg')]);
  const group=new THREE.Group();group.name='world';const {grid,size}=maze;
  const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.92,metalness:0},o));
  // wall variants: 3 plain-ish, 3 with hieroglyphs (InstancedMesh = few draw calls)
  const variants=[];for(let v=0;v<6;v++){const tex=wallCanvas(stoneC,maze.seed*13+v,v>=3);const nm=stoneN.clone();nm.needsUpdate=true;const rt=rough.clone();rt.needsUpdate=true;const at=aoT.clone();at.needsUpdate=true;variants.push(std({color:[0xffffff,0xe8d8b8,0xc9d0cc,0xcdb48a,0xe0cfa8,0xa9b0b8][v],map:tex,normalMap:nm,roughnessMap:rt,aoMap:at,aoMapIntensity:.9,normalScale:new THREE.Vector2(1.3,1.3)}))}
  const geo=new THREE.BoxGeometry(CELL,WALL_H,CELL);
  const cells=[];for(let z=0;z<size;z++)for(let x=0;x<size;x++)if(grid[z*size+x]){
    // only walls that touch a corridor are visible; skip interior blocks
    let touch=false;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx>=0&&nz>=0&&nx<size&&nz<size&&!grid[nz*size+nx])touch=true}
    if(touch)cells.push([x,z])}
  const rnd=rng32(maze.seed);const buckets=variants.map(()=>[]);
  for(const c of cells){const g=((c[0]*7+c[1]*3+Math.floor(rnd()*6))%6);buckets[g].push(c)}
  const m4=new THREE.Matrix4();let tris=0;
  variants.forEach((mat,v)=>{const list=buckets[v];if(!list.length)return;const im=new THREE.InstancedMesh(geo,mat,list.length);
    list.forEach((c,i)=>{m4.makeTranslation((c[0]+.5)*CELL,WALL_H/2,(c[1]+.5)*CELL);im.setMatrixAt(i,m4)});im.instanceMatrix.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;group.add(im);tris+=list.length*12});
  // floor + ceiling
  const W=size*CELL;
  const fn=stoneN.clone();fn.repeat.set(size*1.2,size*1.2);fn.needsUpdate=true;
  const ft=new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(stoneC,0,0,512,512);g.globalCompositeOperation='multiply';g.fillStyle='#9a8a72';g.fillRect(0,0,512,512);g.globalCompositeOperation='source-over';g.strokeStyle='rgba(20,10,2,.55)';g.lineWidth=5;g.strokeRect(0,0,512,512);g.beginPath();g.moveTo(256,0);g.lineTo(256,512);g.moveTo(0,256);g.lineTo(512,256);g.lineWidth=3;g.stroke();return c})());
  ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(size*.9,size*.9);ft.colorSpace=THREE.SRGBColorSpace;ft.anisotropy=4;
  const frt=rough.clone();frt.repeat.set(size*.9,size*.9);frt.needsUpdate=true;const fat=aoT.clone();fat.repeat.set(size*.9,size*.9);fat.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(W,W),std({map:ft,normalMap:fn,roughnessMap:frt,aoMap:fat,aoMapIntensity:.8,roughness:1}));floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;floor.position.set(W/2,0,W/2);group.add(floor);
  const ct=ft.clone();ct.needsUpdate=true;const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W,W),std({map:ct,normalMap:fn,color:0x8a7a68}));ceil.rotation.x=Math.PI/2;ceil.position.set(W/2,WALL_H,W/2);group.add(ceil);
  // vaulted ceilings: half-cylinder shells over straight corridor cells (axis along the corridor), 2 instanced draws
  {const R=CELL/2,SP=2.55;const vg=new THREE.CylinderGeometry(R,R,CELL,16,1,true,0,Math.PI);vg.rotateZ(Math.PI/2);vg.rotateY(0);
    const vm=std({map:ct,normalMap:fn,roughnessMap:frt,color:0xc2b49c,side:THREE.DoubleSide});const lists=[[],[]];
    const op=(x,z)=>x>=0&&z>=0&&x<size&&z<size&&!grid[z*size+x];
    for(let z=0;z<size;z++)for(let x=0;x<size;x++){if(!op(x,z))continue;const ns=!op(x-1,z)&&!op(x+1,z)&&op(x,z-1)&&op(x,z+1),ew=!op(x,z-1)&&!op(x,z+1)&&op(x-1,z)&&op(x+1,z);if(ew)lists[0].push([x,z]);else if(ns)lists[1].push([x,z])}
    // geometry: cylinder axis along X (length CELL); half-circle faces up (+Y) after rotation
    lists.forEach((l,k)=>{if(!l.length)return;const im=new THREE.InstancedMesh(vg,vm,l.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),k?Math.PI/2:0),sc=new THREE.Vector3(1,(WALL_H-SP)/R,1);
      l.forEach((c,i)=>{m.compose(new THREE.Vector3((c[0]+.5)*CELL,SP,(c[1]+.5)*CELL),q,sc);im.setMatrixAt(i,m)});im.receiveShadow=true;group.add(im);tris+=l.length*32});
    // stone ribs at both ends of the vault run, gives the arch silhouette
    maze.vaultCells=lists[0].length+lists[1].length}
  // exit door (stone frame + glowing gold light) at maze exit
  const [ex,ez]=maze.exit;const door=new THREE.Group();
  const gold=std({color:0xd8b25a,metalness:.85,roughness:.35,emissive:0x2a1a00});
  const slab=new THREE.Mesh(new THREE.BoxGeometry(CELL*.7,WALL_H*.78,.25),std({color:0x1b1410,roughness:.6,metalness:.3}));slab.position.y=WALL_H*.39;door.add(slab);
  for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.28,WALL_H*.84,.4),gold);p.position.set(s*CELL*.4,WALL_H*.42,0);door.add(p)}
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(CELL*.95,.3,.4),gold);lintel.position.y=WALL_H*.84;door.add(lintel);
  const ankh=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.28,.05,10,28),gold);ring.position.y=.5;ankh.add(ring);ankh.add(new THREE.Mesh(new THREE.BoxGeometry(.1,.8,.06),gold));const bar=new THREE.Mesh(new THREE.BoxGeometry(.5,.1,.06),gold);bar.position.y=.18;ankh.add(bar);ankh.position.set(0,WALL_H*.4,.16);door.add(ankh);
  door.position.set((ex+.5)*CELL,0,(ez+.5)*CELL);
  // face the open neighbour
  const open=[[0,-1],[1,0],[0,1],[-1,0]].findIndex(([dx,dz])=>{const nx=ex+dx,nz=ez+dz;return nx>=0&&nz>=0&&nx<size&&nz<size&&!grid[nz*size+nx]});
  // door sits in the corridor cell at the exit, placed against the wall opposite the open neighbour
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];const od=dirs[open];door.position.x-=od[0]*CELL*.42;door.position.z-=od[1]*CELL*.42;
  door.rotation.y=Math.atan2(od[0],od[1]);group.add(door);
  const exitLight=new THREE.PointLight(0xffc860,6,9,2);exitLight.position.set(door.position.x+od[0]*1.2,WALL_H*.5,door.position.z+od[1]*1.2);group.add(exitLight);
  // wall torches: emissive sconce + flame sprite on a sample of walls (cheap, no extra real lights)
  const flameTex=new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,80,4,64,64,60);gr.addColorStop(0,'rgba(255,250,200,1)');gr.addColorStop(.3,'rgba(255,170,50,.9)');gr.addColorStop(.7,'rgba(255,90,10,.35)');gr.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=gr;g.beginPath();g.moveTo(64,2);g.quadraticCurveTo(110,70,92,100);g.quadraticCurveTo(64,128,36,100);g.quadraticCurveTo(18,70,64,2);g.fill();return c})());
  const flames=[];const sconceGeo=new THREE.CylinderGeometry(.05,.035,.5,8);const sconceMat=std({color:0x3a2412});
  const nearLights=[];
  for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){if(grid[z*size+x])continue;if(((x*5+z*11+maze.seed)%9)!==0)continue;
    const d=dirs.find(([dx,dz])=>grid[(z+dz)*size+(x+dx)]);if(!d)continue;
    const px=(x+.5)*CELL+d[0]*(CELL/2-.12),pz=(z+.5)*CELL+d[1]*(CELL/2-.12);
    let s;const br=models['wall-torch-bracket'];if(br){s=place(br,1.15);s.position.set(px,2.0,pz);s.rotation.y=Math.atan2(-d[0],-d[1]);}else{s=new THREE.Mesh(sconceGeo,sconceMat);s.position.set(px,2.0,pz)}group.add(s);
    const f=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex,blending:THREE.AdditiveBlending,depthWrite:false}));f.scale.set(.5,.75,1);f.position.set(px-d[0]*.05,2.42,pz-d[1]*.05);group.add(f);flames.push(f);nearLights.push(f.position)}
  scene.add(group);
  const props=buildProps(maze,scene,new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.drawImage(stoneC,0,0,256,256);return c})()),stoneN,models);
  return {group,props,flames,flameBase:flames.map(f=>f.scale.clone()),tris,wallCount:cells.length,torchSpots:nearLights,door:{group:door,slab,x:door.position.x,z:door.position.z},dispose(){props.dispose();scene.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose()});variants.forEach(m=>{m.map.dispose()})}};
}
