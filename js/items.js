// CURSE OF AMUN - pickups: the golden key, coins, gems. Cheap shared geometry, deterministic placement.
import * as THREE from 'three';
import {CELL} from './player.js';
const goldM=()=>new THREE.MeshStandardMaterial({color:0xe0b84f,metalness:.9,roughness:.25,emissive:0x241800});
const gemM=c=>new THREE.MeshStandardMaterial({color:c,metalness:.3,roughness:.15,emissive:c,emissiveIntensity:.25});
function makeKey(){
  const g=new THREE.Group(),m=goldM();
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.09,.028,10,20),m);g.add(bow);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.26,10),m);stem.position.y=-.16;g.add(stem);
  for(const [y,w] of [[-.24,.07],[-.29,.05]]){const t=new THREE.Mesh(new THREE.BoxGeometry(w,.035,.03),m);t.position.set(w/2,y,0);g.add(t)}
  return g;
}
// BFS distance field from a cell over open grid cells
function distField(maze,from){
  const {grid,size}=maze;const dist=new Int32Array(size*size).fill(-1);const q=[from[1]*size+from[0]];dist[q[0]]=0;
  for(let i=0;i<q.length;i++){const c=q[i],x=c%size,z=(c-x)/size;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;if(grid[k]||dist[k]!==-1)continue;dist[k]=dist[c]+1;q.push(k)}}
  return dist;
}
function makeFlask(){
  const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0xb0642a,roughness:.5,emissive:0x201004});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),m);body.scale.y=1.15;g.add(body);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.14,10),m);neck.position.y=.22;g.add(neck);
  const cork=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.06,8),new THREE.MeshStandardMaterial({color:0x3a2a18,roughness:.9}));cork.position.y=.3;g.add(cork);
  return g;
}
function makeHeal(){
  const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0xc03028,roughness:.4,emissive:0x400a06});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.07,.022,8,16),m);ring.position.y=.1;g.add(ring);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(.05,.24,.03),m));
  const bar=new THREE.Mesh(new THREE.BoxGeometry(.16,.045,.03),m);bar.position.y=-.03;g.add(bar);
  return g;
}
export class Items{
  constructor(scene,maze,seed){
    this.sc=scene;this.maze=maze;this.list=[];this.group=new THREE.Group();this.group.name='items';scene.add(this.group);
    const rnd=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(seed*101+77);
    const {grid,size}=maze;const dist=distField(maze,maze.start);
    const open=[];for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){if(!grid[z*size+x]&&dist[z*size+x]>=3&&!(x===maze.exit[0]&&z===maze.exit[1]))open.push([x,z,dist[z*size+x]])}
    open.sort((a,b)=>b[2]-a[2]);
    // key: farthest open cell from the start
    const kc=open[0]||[maze.exit[0],maze.exit[1]];
    const key=makeKey();key.position.set((kc[0]+.5)*CELL,1.15,(kc[1]+.5)*CELL);
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,.9,10),new THREE.MeshStandardMaterial({color:0x6a5636,roughness:.8}));ped.position.set((kc[0]+.5)*CELL,.45,(kc[1]+.5)*CELL);
    const glow=new THREE.PointLight(0xffd070,3,4,2);glow.position.set((kc[0]+.5)*CELL,1.6,(kc[1]+.5)*CELL);
    this.group.add(key,ped,glow);this.keyMesh=key;this.keyGlow=glow;this.keyCell=kc;
    this.list.push({type:'key',mesh:key,x:key.position.x,z:key.position.z,taken:false});
    // coins + gems in open cells, away from the key cell
    const coinG=new THREE.CylinderGeometry(.17,.17,.035,14);const gemG=new THREE.OctahedronGeometry(.16);
    const spots=open.filter(c=>!(c[0]===kc[0]&&c[1]===kc[1]));
    // oil flasks + heal ankhs in their own random cells
    const used=new Set();const take=()=>{for(let t=0;t<40;t++){const c=spots[Math.floor(rnd()*spots.length)];const k=c[0]+','+c[1];if(!used.has(k)){used.add(k);return c}}return null};
    for(let i=0;i<3;i++){const c=take();if(!c)break;const m=makeFlask();m.position.set((c[0]+.5)*CELL+(rnd()-.5),.8,(c[1]+.5)*CELL+(rnd()-.5));this.group.add(m);this.list.push({type:'oil',mesh:m,x:m.position.x,z:m.position.z,taken:false,ph:rnd()*6})}
    for(let i=0;i<3;i++){const c=take();if(!c)break;const m=makeHeal();m.position.set((c[0]+.5)*CELL+(rnd()-.5),.9,(c[1]+.5)*CELL+(rnd()-.5));this.group.add(m);this.list.push({type:'heal',mesh:m,x:m.position.x,z:m.position.z,taken:false,ph:rnd()*6})}
    for(let i=0;i<spots.length&&this.list.length<21;i++){
      const c=spots[Math.floor(rnd()*spots.length)];if(this.list.some(o=>o.cx===c[0]&&o.cz===c[1]))continue;
      const gem=rnd()<.22;const m=gem?new THREE.Mesh(gemG,gemM(rnd()<.5?0x2a5aa0:0xa03434)):new THREE.Mesh(coinG,goldM());
      m.position.set((c[0]+.5)*CELL+(rnd()-.5)*.8,.75,(c[1]+.5)*CELL+(rnd()-.5)*.8);if(!gem)m.rotation.x=Math.PI/2;
      this.group.add(m);this.list.push({type:gem?'gem':'coin',mesh:m,x:m.position.x,z:m.position.z,cx:c[0],cz:c[1],taken:false,ph:rnd()*6});
    }
  }
  update(t,dt,px,pz){
    const out=[];
    for(const o of this.list){if(o.taken)continue;o.mesh.rotation.y+=dt*1.6;o.mesh.position.y=(o.type==='key'?1.15:.75)+Math.sin(t*2+(o.ph||0))*.06;
      const d=(o.x-px)**2+(o.z-pz)**2;if(d<.6){if(this.canTake&&!this.canTake(o.type))continue;o.taken=true;this.group.remove(o.mesh);if(o.type==='key'){this.group.remove(this.keyGlow)}out.push(o.type)}}
    return out;
  }
  dispose(){this.sc.remove(this.group)}
}
