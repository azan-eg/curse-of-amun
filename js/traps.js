// CURSE OF AMUN - traps: wall darts and spike strips. Telegraphed, dodgeable, cheap state machines.
import * as THREE from 'three';
import {CELL} from './player.js';
const darkM=()=>new THREE.MeshStandardMaterial({color:0x14100c,roughness:.6});
const dartM=()=>new THREE.MeshStandardMaterial({color:0x8a7a5a,metalness:.4,roughness:.5});
const spikeM=()=>new THREE.MeshStandardMaterial({color:0x9a9284,metalness:.6,roughness:.35});
// darts: two slots on opposite corridor walls; they glow as a warning, then 3 darts fly across
class DartTrap{
  constructor(g,cx,cz,along){
    this.x=(cx+.5)*CELL;this.z=(cz+.5)*CELL;this.axis=along;this.state='idle';this.t=0;this.cool=0;
    const slotG=new THREE.BoxGeometry(along==='x'?.3:.06,.12,along==='x'?.06:.3);
    this.slots=[];
    for(const s of[-1,1]){const sl=new THREE.Mesh(slotG,new THREE.MeshStandardMaterial({color:0x0a0806,roughness:.9,emissive:0x000000}));
      sl.position.set(this.x+(along==='z'?s*(CELL/2-.06):0),1.25,this.z+(along==='x'?s*(CELL/2-.06):0));g.add(sl);this.slots.push(sl)}
    const dg=new THREE.CylinderGeometry(.012,.012,.5,6);dg.rotateZ(Math.PI/2);if(along==='z')dg.rotateY(Math.PI/2);
    this.darts=[];for(let i=0;i<3;i++){const d=new THREE.Mesh(dg,dartM());d.visible=false;g.add(d);this.darts.push(d)}
  }
  update(dt,px,pz,t){
    this.cool=Math.max(0,this.cool-dt);
    const inCell=Math.abs(px-this.x)<CELL/2&&Math.abs(pz-this.z)<CELL/2;
    const near=(px-this.x)**2+(pz-this.z)**2<36;
    if(this.state==='idle'&&near&&this.cool<=0){this.state='warn';this.t=0}
    if(this.state==='warn'){this.t+=dt;const k=Math.sin(t*25)>0?1:0;for(const s of this.slots)s.material.emissive.setHex(k?0x7a1a08:0x000000);
      if(this.t>.7){this.state='fire';this.t=0;for(const s of this.slots)s.material.emissive.setHex(0x000000);
        for(let i=0;i<3;i++){const d=this.darts[i];d.visible=true;d.userData.o=(i-1)*.6}}
      return null}
    if(this.state==='fire'){this.t+=dt;const sp=14;let hit=null;
      for(const d of this.darts){const p=-CELL/2+this.t*sp;
        if(this.axis==='x')d.position.set(this.x+p,1.2+Math.sin(d.userData.o)*0,this.z+d.userData.o*.4);
        else d.position.set(this.x+d.userData.o*.4,1.2,this.z+p);
        if(Math.abs(p)<CELL/2+.3&&inCell){const dd=this.axis==='x'?Math.abs(pz-d.position.z):Math.abs(px-d.position.x);if(dd<.35&&Math.abs((this.axis==='x'?px:this.z)-(this.axis==='x'?this.x:this.z))<CELL/2)hit='dart'}}
      if(this.t*sp>CELL+1){this.state='idle';this.cool=2.5;for(const d of this.darts)d.visible=false}
      return hit}
    return null;
  }
}
// collapsing floor: the slab cracks and shakes when stepped on, then drops for a few seconds
class FloorTrap{
  constructor(g,cx,cz){
    this.x=(cx+.5)*CELL;this.z=(cz+.5)*CELL;this.state='idle';this.t=0;
    this.slab=new THREE.Mesh(new THREE.BoxGeometry(CELL*.92,.12,CELL*.92),new THREE.MeshStandardMaterial({color:0x5c4a32,roughness:.9}));
    this.slab.position.set(this.x,.055,this.z);g.add(this.slab);
    this.pit=new THREE.Mesh(new THREE.PlaneGeometry(CELL*.92,CELL*.92),new THREE.MeshStandardMaterial({color:0x030202,roughness:1}));
    this.pit.rotation.x=-Math.PI/2;this.pit.position.set(this.x,.07,this.z);this.pit.visible=false;g.add(this.pit);
  }
  update(dt,px,pz,t){
    const inCell=Math.abs(px-this.x)<CELL*.46&&Math.abs(pz-this.z)<CELL*.46;
    if(this.state==='idle'&&inCell){this.state='crack';this.t=0;return null}
    if(this.state==='crack'){this.t+=dt;this.slab.position.x=this.x+Math.sin(t*60)*.03*this.t;this.slab.position.z=this.z+Math.cos(t*55)*.03*this.t;
      if(this.t>.7){this.state='open';this.t=0;this.slab.visible=false;this.pit.visible=true;return inCell?'fall':null}
      return null}
    if(this.state==='open'){this.t+=dt;if(this.t>4){this.state='idle';this.pit.visible=false;this.slab.visible=true;this.slab.position.set(this.x,.055,this.z)}}
    return null;
  }
}
// rolling boulder: entering a long corridor releases a boulder from the far end; dodge into a side cell
class BoulderTrap{
  constructor(g,run){
    this.run=run;this.state='idle';this.t=0;this.pos=0;this.dir=1;this.rolling=false;
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(.85,14,12),new THREE.MeshStandardMaterial({color:0x6a5a44,roughness:.95}));
    this.mesh.visible=false;g.add(this.mesh);
    const m=run.axis==='x'?[[run.from,run.fixed],[run.to,run.fixed]]:[[run.fixed,run.from],[run.fixed,run.to]];
    this.a0=(m[0][run.axis==='x'?0:1]+.5)*CELL;this.a1=(m[1][run.axis==='x'?0:1]+.5)*CELL;
    this.fixed=(run.fixed+.5)*CELL;
  }
  update(dt,px,pz,t){
    const r=this.run;const pA=r.axis==='x'?px:pz,pF=r.axis==='x'?pz:px;
    const lo=Math.min(this.a0,this.a1),hi=Math.max(this.a0,this.a1);
    const inRun=Math.abs(pF-this.fixed)<CELL/2&&pA>lo-.5&&pA<hi+.5;
    this.rolling=false;
    if(this.state==='idle'&&inRun){this.state='roll';
      this.pos=pA<(lo+hi)/2?hi:lo;this.dir=this.pos===hi?-1:1;this.mesh.visible=true;this.justStarted=true}
    if(this.state==='roll'){this.rolling=true;this.pos+=this.dir*4.6*dt;
      if(r.axis==='x'){this.mesh.position.set(this.pos,.85,this.fixed);this.mesh.rotation.z+=-this.dir*dt*5}
      else{this.mesh.position.set(this.fixed,.85,this.pos);this.mesh.rotation.x+=this.dir*dt*5}
      if(inRun&&Math.abs(pA-this.pos)<.95)return'boulder';
      if(this.pos<lo-.3||this.pos>hi+.3){this.state='cool';this.t=0;this.mesh.visible=false}}
    if(this.state==='cool'){this.t+=dt;if(this.t>4)this.state='idle'}
    return null;
  }
}
// spikes: holes in the floor telegraph; spikes rise on a rhythm, standing on them hurts
class SpikeTrap{
  constructor(g,cx,cz,rnd){
    this.x=(cx+.5)*CELL;this.z=(cz+.5)*CELL;this.ph=rnd()*2;this.up=false;
    const holes=new THREE.Mesh(new THREE.CircleGeometry(.8,18),new THREE.MeshStandardMaterial({color:0x070503,roughness:1}));holes.rotation.x=-Math.PI/2;holes.position.set(this.x,.015,this.z);g.add(holes);
    this.spikes=new THREE.Group();const sg=new THREE.ConeGeometry(.07,.55,8);
    for(let i=0;i<6;i++){const s=new THREE.Mesh(sg,spikeM());const a=i/6*Math.PI*2;s.position.set(Math.cos(a)*.4,.275,Math.sin(a)*.4);this.spikes.add(s)}
    this.spikes.position.set(this.x,-.6,this.z);g.add(this.spikes);
  }
  update(dt,px,pz,t){
    const cyc=(t+this.ph)%2.4;const up=cyc<.7;
    const target=up?0:-.6;this.spikes.position.y+=(target-this.spikes.position.y)*Math.min(1,dt*(up?18:6));
    const inCell=Math.abs(px-this.x)<.85&&Math.abs(pz-this.z)<.85;
    if(up&&this.spikes.position.y>-.12&&inCell)return 'spike';
    return null;
  }
}
export class Traps{
  constructor(scene,maze,seed){
    this.sc=scene;this.group=new THREE.Group();this.group.name='traps';scene.add(this.group);this.list=[];
    const rnd=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(seed*53+11);
    const {grid,size}=maze;const op=(x,z)=>x>=0&&z>=0&&x<size&&z<size&&!grid[z*size+x];
    const nearSE=(x,z)=>(Math.abs(x-maze.start[0])<=1&&Math.abs(z-maze.start[1])<=1)||(Math.abs(x-maze.exit[0])<=1&&Math.abs(z-maze.exit[1])<=1);
    const corr=[];
    for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){if(!op(x,z)||nearSE(x,z))continue;
      const ns=!op(x-1,z)&&!op(x+1,z)&&op(x,z-1)&&op(x,z+1),ew=!op(x,z-1)&&!op(x,z+1)&&op(x-1,z)&&op(x+1,z);
      if(ns||ew)corr.push([x,z,ns?'z':'x'])}
    // deterministic shuffled pick
    for(let i=corr.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[corr[i],corr[j]]=[corr[j],corr[i]]}
    const nD=Math.min(4,Math.floor(corr.length*.18)+1),nS=Math.min(3,Math.floor(corr.length*.12)+1);
    for(let i=0;i<nD;i++)this.list.push(new DartTrap(this.group,corr[i][0],corr[i][1],corr[i][2]));
    for(let i=nD;i<nD+nS&&i<corr.length;i++)this.list.push(new SpikeTrap(this.group,corr[i][0],corr[i][1],rnd));
    this.count={dart:nD,spike:nS};
    // collapsing floors: 2-3 open cells away from start/exit and other traps
    const trapCells=new Set(corr.slice(0,nD+nS).map(c=>c[0]+','+c[1]));
    let floors=0;
    for(const c of corr.slice(nD+nS)){if(floors>=3)break;const k=c[0]+','+c[1];if(trapCells.has(k))continue;trapCells.add(k);this.list.push(new FloorTrap(this.group,c[0],c[1]));floors++}
    this.count.floor=floors;
    // boulder: longest straight open run (>=5 cells) not containing start or exit
    const runs=[];
    for(let z=1;z<size-1;z++){let x0=1;for(let x=1;x<=size-1;x++){if(x===size-1||!op(x,z)){const x1=x-1;if(x1-x0+1>=5)runs.push({axis:'x',fixed:z,from:x0,to:x1});x0=x+1}}}
    for(let x=1;x<size-1;x++){let z0=1;for(let z=1;z<=size-1;z++){if(z===size-1||!op(x,z)){const z1=z-1;if(z1-z0+1>=5)runs.push({axis:'z',fixed:x,from:z0,to:z1});z0=z+1}}}
    const clearSE=r=>{for(let a=r.from;a<=r.to;a++){const [x,z]=r.axis==='x'?[a,r.fixed]:[r.fixed,a];
      if((Math.abs(x-maze.start[0])<=1&&Math.abs(z-maze.start[1])<=1)||(Math.abs(x-maze.exit[0])<=1&&Math.abs(z-maze.exit[1])<=1))return false}return true};
    const run=runs.filter(clearSE).sort((a,b)=>(b.to-b.from)-(a.to-a.from))[0];
    if(run){this.list.push(new BoulderTrap(this.group,run));this.count.boulder=1}else this.count.boulder=0;
  }
  update(dt,t,px,pz){
    this.shake=false;let hit=null;
    for(const tr of this.list){const h=tr.update(dt,px,pz,t);if(h)hit=h;if(tr.rolling)this.shake=true}
    return hit;
  }
  dispose(){this.sc.remove(this.group)}
}
