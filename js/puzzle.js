// CURSE OF AMUN - symbol puzzle + secret niche: press three stone symbols in the order the clue carving shows; the secret slab slides open.
import * as THREE from 'three';
import {CELL} from './player.js';
const SYMS=[['ankh','#e8c26a'],['eye','#7ab8d8'],['scarab','#5aa05a']];
function symTex(kind,color){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#3a2c18';x.fillRect(0,0,128,128);x.strokeStyle=color;x.fillStyle=color;x.lineWidth=7;x.lineCap='round';
  if(kind==='ankh'){x.beginPath();x.ellipse(64,42,18,24,0,0,7);x.stroke();x.beginPath();x.moveTo(64,66);x.lineTo(64,112);x.moveTo(40,80);x.lineTo(88,80);x.stroke()}
  else if(kind==='eye'){x.beginPath();x.moveTo(18,64);x.quadraticCurveTo(64,24,110,64);x.quadraticCurveTo(64,104,18,64);x.stroke();x.beginPath();x.arc(64,64,13,0,7);x.fill();x.beginPath();x.moveTo(84,84);x.quadraticCurveTo(96,100,88,112);x.stroke()}
  else if(kind==='scarab'){x.beginPath();x.ellipse(64,68,22,28,0,0,7);x.stroke();for(const s of[-1,1]){for(let i=0;i<3;i++){x.beginPath();x.moveTo(64+s*20,52+i*16);x.lineTo(64+s*44,44+i*20);x.stroke()}}x.beginPath();x.moveTo(64,40);x.lineTo(64,96);x.stroke()}
  else{x.beginPath();x.moveTo(34,96);x.quadraticCurveTo(30,70,58,66);x.quadraticCurveTo(92,62,86,40);x.quadraticCurveTo(82,26,64,30);x.stroke();x.beginPath();x.arc(66,32,4,0,7);x.fill();x.beginPath();x.moveTo(58,32);x.lineTo(48,26);x.moveTo(58,36);x.lineTo(48,38);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export class Puzzle{
  // cell: an open cell with at least one wall; the puzzle sits on that wall, the secret niche beside it
  constructor(scene,maze,cell,wallDir,rnd,onSolved){
    this.sc=scene;this.maze=maze;this.onSolved=onSolved;this.solved=false;this.seq=[];this.pressT=0;
    const [cx,cz]=cell,[dx,dz]=wallDir;const wx=(cx+.5)*CELL+dx*(CELL/2-.08),wz=(cz+.5)*CELL+dz*(CELL/2-.08);
    const g=new THREE.Group();g.name='puzzle';scene.add(g);this.group=g;
    const rotY=Math.atan2(-dx,-dz);
    // order: shuffled per maze seed; the clue shows it left to right
    const order=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    this.order=order;
    // clue carving above: three small framed symbols in the required order
    for(let i=0;i<3;i++){const [k,col]=SYMS[order[i]];
      const cl=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshStandardMaterial({map:symTex(k,col),roughness:.85}));
      cl.position.set(wx-dz*(i-1)*.42,2.5,wz+dx*(i-1)*.42);cl.rotation.y=rotY;g.add(cl)}
    // buttons: same three symbols, vertical column right of the secret panel, pressable
    this.buttons=[];
    for(let i=0;i<3;i++){const [k,col]=SYMS[i];
      const b=new THREE.Mesh(new THREE.BoxGeometry(dx?.1:.4,.4,dx?.4:.1),new THREE.MeshStandardMaterial({map:symTex(k,col),roughness:.7,emissive:0x000000}));
      b.position.set(wx-dz*.95,1.8-i*.5,wz+dx*.95);b.rotation.y=rotY;b.userData.sym=i;g.add(b);this.buttons.push(b)}
    // secret compartment on the wall face: dark panel, gem shelf, stone slab that slides down when solved
    const nx=wx-dx*.02,nz=wz-dz*.02; // panel just proud of the wall face
    const back=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.9),new THREE.MeshStandardMaterial({color:0x080604,roughness:1}));back.position.set(nx,1.05,nz);back.rotation.y=rotY;g.add(back);
    const shelf=new THREE.Mesh(new THREE.BoxGeometry(dx?.26:1.0,.07,dx?1.0:.26),new THREE.MeshStandardMaterial({color:0x6a5636,roughness:.85}));
    shelf.position.set(wx-dx*.13,.56,wz-dz*.13);g.add(shelf);
    const gemM=c=>new THREE.MeshStandardMaterial({color:c,metalness:.3,roughness:.15,emissive:c,emissiveIntensity:.4});
    this.loot=[];for(let i=0;i<3;i++){const gm=new THREE.Mesh(new THREE.OctahedronGeometry(.13),gemM([0x2a5aa0,0xa03434,0xe0b84f][i]));
      gm.position.set(wx-dx*.13+(dz?((i-1)*.32):0),.72,wz-dz*.13+(dx?((i-1)*.32):0));g.add(gm);this.loot.push(gm)}
    const slabM=new THREE.MeshStandardMaterial({color:0x8a7a62,roughness:.85});
    this.slab=new THREE.Mesh(new THREE.BoxGeometry(dx?.12:1.2,1.95,dx?1.2:.12),slabM);
    this.slab.position.set(wx-dx*.3,1.0,wz-dz*.3);g.add(this.slab);
    this.lootVisible=false;for(const l of this.loot)l.visible=false;
    this.slabY=1.0;this.slabOpen=0;
    // interact anchors
    this.anchors=this.buttons.map(b=>({x:b.position.x-dx*.3,z:b.position.z-dz*.3,sym:b.userData.sym,puzzle:true}));
  }
  press(sym){
    if(this.solved)return'';
    this.seq.push(sym);
    const i=this.seq.length-1;
    if(this.seq[i]!==this.order[i]){this.seq=[];return'wrong'}
    if(this.seq.length===3){this.solved=true;return'solved'}
    return'ok';
  }
  update(dt){
    if(this.solved&&this.slabOpen<1){this.slabOpen=Math.min(1,this.slabOpen+dt/1.4);this.slab.position.y=this.slabY-this.slabOpen*1.6;
      if(this.slabOpen>=1&&!this.lootVisible){this.lootVisible=true;for(const l of this.loot)l.visible=true}}
    if(this.lootVisible)for(const l of this.loot)l.rotation.y+=dt*1.2;
  }
  takeLoot(px,pz){
    const out=[];if(!this.lootVisible)return out;
    for(const l of this.loot){if(l.visible&&(l.position.x-px)**2+(l.position.z-pz)**2<.8){l.visible=false;out.push('gem')}}
    return out;
  }
  dispose(){this.sc.remove(this.group)}
}
const SYMS4=[['ankh','#e8c26a'],['eye','#7ab8d8'],['scarab','#5aa05a'],['snake','#c07840']];
// stone compartment: dark panel + gem shelf + sliding slab (shared look with the symbol puzzle)
function makeCompartment(g,wx,wz,dx,dz,rotY,low){
  const H=low?1.3:1.95,yC=low?.72:1.05,ySlab=low?.7:1.0;
  const back=new THREE.Mesh(new THREE.PlaneGeometry(1.1,H),new THREE.MeshStandardMaterial({color:0x080604,roughness:1}));
  back.position.set(wx-dx*.02,yC,wz-dz*.02);back.rotation.y=rotY;g.add(back);
  const shelf=new THREE.Mesh(new THREE.BoxGeometry(dx?.26:1.0,.07,dx?1.0:.26),new THREE.MeshStandardMaterial({color:0x6a5636,roughness:.85}));
  shelf.position.set(wx-dx*.13,low?.26:.56,wz-dz*.13);g.add(shelf);
  const gemM=c=>new THREE.MeshStandardMaterial({color:c,metalness:.3,roughness:.15,emissive:c,emissiveIntensity:.4});
  const loot=[];for(let i=0;i<3;i++){const gm=new THREE.Mesh(new THREE.OctahedronGeometry(.13),gemM([0x2a5aa0,0xa03434,0xe0b84f][i]));
    gm.position.set(wx-dx*.13+(dz?((i-1)*.32):0),low?.42:.72,wz-dz*.13+(dx?((i-1)*.32):0));gm.visible=false;g.add(gm);loot.push(gm)}
  const slab=new THREE.Mesh(new THREE.BoxGeometry(dx?.12:1.2,H,dx?1.2:.12),new THREE.MeshStandardMaterial({color:0x8a7a62,roughness:.85}));
  slab.position.set(wx-dx*.3,ySlab,wz-dz*.3);g.add(slab);
  return{slab,loot,ySlab};
}
// rotating discs puzzle: each press rotates a disc to the next symbol; match the clue strip to open the compartment
export class DiscPuzzle{
  constructor(scene,maze,cell,wallDir,rnd){
    this.sc=scene;this.maze=maze;this.solved=false;this.slabOpen=0;this.lootVisible=false;
    const [cx,cz]=cell,[dx,dz]=wallDir;const wx=(cx+.5)*CELL+dx*(CELL/2-.08),wz=(cz+.5)*CELL+dz*(CELL/2-.08);
    const rotY=Math.atan2(-dx,-dz);
    const g=new THREE.Group();g.name='discpuzzle';scene.add(g);this.group=g;
    this.tex=SYMS4.map(([k,c])=>symTex(k,c));
    this.target=[0,1,2].map(()=>Math.floor(rnd()*4));
    this.cur=this.target.map(t=>(t+1+Math.floor(rnd()*2))%4); // never start solved
    // clue strip: target symbols at the top
    for(let i=0;i<3;i++){const cl=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),new THREE.MeshStandardMaterial({map:this.tex[this.target[i]],roughness:.85}));
      cl.position.set(wx-dz*(i-1)*.4,2.72,wz+dx*(i-1)*.4);cl.rotation.y=rotY;g.add(cl)}
    // discs row above the compartment
    this.discs=[];this.faces=[];
    const discM=new THREE.MeshStandardMaterial({color:0x7a6a52,roughness:.8});
    for(let i=0;i<3;i++){
      const d=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.1,18),discM);d.rotation.order='YXZ';d.rotation.y=rotY;d.rotation.x=Math.PI/2;
      d.position.set(wx-dz*(i-1)*.8,1.85,wz+dx*(i-1)*.8);g.add(d);this.discs.push(d);
      const f=new THREE.Mesh(new THREE.PlaneGeometry(.44,.44),new THREE.MeshStandardMaterial({map:this.tex[this.cur[i]],roughness:.7}));
      f.position.set(wx-dz*(i-1)*.8-dx*.07,1.85,wz+dx*(i-1)*.8-dz*.07);f.rotation.y=rotY;g.add(f);this.faces.push(f);
    }
    const comp=makeCompartment(g,wx,wz,dx,dz,rotY,true);this.slab=comp.slab;this.loot=comp.loot;this.slabY=comp.ySlab;
    this.anchors=this.discs.map((d,i)=>({x:d.position.x-dx*.3,z:d.position.z-dz*.3,disc:i}));
  }
  press(i){
    if(this.solved)return'';
    this.cur[i]=(this.cur[i]+1)%4;this.faces[i].material.map=this.tex[this.cur[i]];
    this.discs[i].rotation.z+=Math.PI/2;
    if(this.cur.every((c,j)=>c===this.target[j])){this.solved=true;return'solved'}
    return'ok';
  }
  update(dt){
    if(this.solved&&this.slabOpen<1){this.slabOpen=Math.min(1,this.slabOpen+dt/1.4);this.slab.position.y=1.0-this.slabOpen*1.9;
      if(this.slabOpen>=1&&!this.lootVisible){this.lootVisible=true;for(const l of this.loot)l.visible=true}}
    if(this.lootVisible)for(const l of this.loot)l.rotation.y+=dt*1.2;
  }
  takeLoot(px,pz){
    const out=[];if(!this.lootVisible)return out;
    for(const l of this.loot){if(l.visible&&(l.position.x-px)**2+(l.position.z-pz)**2<.8){l.visible=false;out.push('gem')}}
    return out;
  }
  dispose(){this.sc.remove(this.group)}
}
// puzzle cell candidates: open cells with at least one wall, away from start and exit
function puzzleCells(maze,rnd){
  const {grid,size}=maze;const op=(x,z)=>x>=0&&z>=0&&x<size&&z<size&&!grid[z*size+x];
  const cand=[];
  for(let z=2;z<size-2;z++)for(let x=2;x<size-2;x++){if(!op(x,z))continue;
    if((Math.abs(x-maze.start[0])<=2&&Math.abs(z-maze.start[1])<=2)||(Math.abs(x-maze.exit[0])<=2&&Math.abs(z-maze.exit[1])<=2))continue;
    const dirs=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dz])=>!op(x+dx,z+dz));
    if(dirs.length)cand.push([x,z,dirs[Math.floor(rnd()*dirs.length)]])}
  return cand;
}
// legacy single-cell picker (kept for callers that want one)
export function pickPuzzleCell1(maze,rnd){const c=puzzleCells(maze,rnd);return c.length?c[Math.floor(rnd()*c.length)]:null}
export function pickPuzzleCells(maze,rnd,n){
  const c=puzzleCells(maze,rnd);const out=[];
  while(out.length<n&&c.length){const i=Math.floor(rnd()*c.length);const p=c.splice(i,1)[0];
    if(out.some(o=>Math.abs(o[0]-p[0])+Math.abs(o[1]-p[1])<3))continue;out.push(p)}
  return out;
}
