// CURSE OF AMUN - the Guardian of Amun: senses + state machine. Never omniscient: it only knows last-seen/last-heard positions.
import * as THREE from 'three';
import {CELL,blocked} from './player.js';
import {place} from './models.js';
const PATROL=1.6,INVEST=2.4,CHASE=4.2,SEARCH=2.0;
// line of sight on the grid: DDA between two world points, walls block
export function lineOfSight(maze,x0,z0,x1,z1){
  const {grid,size}=maze;const dx=x1-x0,dz=z1-z0;const d=Math.hypot(dx,dz);const steps=Math.ceil(d/(CELL/4));
  for(let i=1;i<steps;i++){const x=x0+dx*i/steps,z=z0+dz*i/steps;const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
    if(cx<0||cz<0||cx>=size||cz>=size||grid[cz*size+cx])return false}
  return true;
}
// BFS path between cells -> list of world waypoints (cell centers)
function findPath(maze,from,to){
  const {grid,size}=maze;const s=from[1]*size+from[0],e=to[1]*size+to[0];
  if(grid[s]||grid[e])return null;
  const prev=new Int32Array(size*size).fill(-2);prev[s]=-1;const q=[s];
  for(let i=0;i<q.length;i++){const c=q[i];if(c===e)break;const x=c%size,z=(c-x)/size;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;if(grid[k]||prev[k]!==-2)continue;prev[k]=c;q.push(k)}}
  if(prev[e]===-2)return null;
  const cells=[];for(let c=e;c!==-1;c=prev[c])cells.push(c);cells.reverse();
  return cells.map(c=>[(c%size+.5)*CELL,(Math.floor(c/size)+.5)*CELL]);
}
export class Mummy{
  constructor(scene,maze,model,seed,avoid){
    this.sc=scene;this.maze=maze;this.state='patrol';this.t=0;this.repath=0;this.path=null;this.wp=0;
    this.lastSeen=null;this.lastHeard=null;this.seenT=0;this.loseT=0;this.searchSpots=[];this.searchT=0;this.yaw=0;
    const rnd=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(seed*31+5);
    // spawn: a far cell from the start
    const dist=(()=>{const {grid,size}=maze;const d=new Int32Array(size*size).fill(-1);const q=[maze.start[1]*size+maze.start[0]];d[q[0]]=0;
      for(let i=0;i<q.length;i++){const c=q[i],x=c%size,z=(c-x)/size;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;if(grid[k]||d[k]!==-1)continue;d[k]=d[c]+1;q.push(k)}}return d})();
    let best=null,bd=-1;for(let z=1;z<maze.size-1;z++)for(let x=1;x<maze.size-1;x++){const d=dist[z*maze.size+x];
      if(d>bd&&!(x===maze.exit[0]&&z===maze.exit[1])&&!(avoid&&Math.abs(x-avoid[0])<=1&&Math.abs(z-avoid[1])<=1)){bd=d;best=[x,z]}}
    this.cell=best;this.x=(best[0]+.5)*CELL;this.z=(best[1]+.5)*CELL;
    // patrol waypoints: spread open cells
    this.wps=[];for(let t=0;t<200&&this.wps.length<5;t++){const x=1+Math.floor(rnd()*(maze.size-2)),z=1+Math.floor(rnd()*(maze.size-2));
      if(maze.grid[z*maze.size+x]||dist[z*maze.size+x]<4)continue;if(this.wps.some(w=>Math.abs(w[0]-x)+Math.abs(w[1]-z)<4))continue;this.wps.push([x,z])}
    if(!this.wps.length)this.wps=[best];
    this.wpI=0;
    // model: CC0 Anubis as the Guardian of Amun, ~1.9m tall
    this.g=new THREE.Group();
    if(model){const h=model.size.y;const s=1.9/h;const w=place(model,s);this.g.add(w)}
    this.g.position.set(this.x,0,this.z);scene.add(this.g);
    this.bobT=0;
  }
  cellOf(x,z){return [Math.floor(x/CELL),Math.floor(z/CELL)]}
  sense(px,pz,noiseR,torchOn){
    const d=Math.hypot(px-this.x,pz-this.z);
    const range=torchOn?12:5;
    let sees=false;
    if(d<range&&lineOfSight(this.maze,this.x,this.z,px,pz)){
      // view cone 70deg: facing yaw direction
      const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);
      const dot=((px-this.x)*fx+(pz-this.z)*fz)/(d||1e-6);
      if(d<1.2||dot>Math.cos(35*Math.PI/180))sees=true;
    }
    const hears=d<noiseR;
    return{sees,hears,d};
  }
  goto(cell){this.path=findPath(this.maze,this.cellOf(this.x,this.z),cell);this.wp=1;this.repath=.5}
  moveAlong(dt,speed){
    if(!this.path||this.wp>=this.path.length)return true;
    const [tx,tz]=this.path[this.wp];const dx=tx-this.x,dz=tz-this.z;const d=Math.hypot(dx,dz);
    if(d<.25){this.wp++;return this.wp>=this.path.length}
    const vx=dx/d*speed*dt,vz=dz/d*speed*dt;
    const nx=this.x+vx,nz=this.z+vz;
    const bx=!blocked(this.maze,nx,this.z,.32),bz=!blocked(this.maze,this.x,nz,.32);
    if(bx)this.x=nx;if(bz)this.z=nz;
    if(!bx&&!bz){this.stuck=(this.stuck||0)+dt;if(this.stuck>.6){this.stuck=0;this.wp++}}else this.stuck=0;
    this.yaw=Math.atan2(-dx,-dz);
    return false;
  }
  hear(x,z){this.lastHeard=[x,z];if(this.state==='patrol'||this.state==='return'||this.state==='idle'){this.state='suspicious';this.t=0}}
  update(dt,px,pz,noiseR,torchOn){
    this.t+=dt;this.repath-=dt;
    const s=this.sense(px,pz,noiseR,torchOn);
    if(s.sees){this.lastSeen=[px,pz];this.seenT=this.t;this.loseT=0}
    const done=this.moveAlong(dt,this.state==='chase'?CHASE:this.state==='investigate'?INVEST:this.state==='search'?SEARCH:PATROL);
    switch(this.state){
      case'idle':this.state='patrol';break;
      case'patrol':
        if(s.sees){this.state='chase';this.goto(this.cellOf(px,pz))}
        else if(s.hears){this.state='suspicious';this.t=0}
        else if(done){this.wpI=(this.wpI+1)%this.wps.length;this.goto(this.wps[this.wpI])}
        else if(!this.path)this.goto(this.wps[this.wpI]);
        break;
      case'suspicious':
        if(s.sees){this.state='chase';this.goto(this.cellOf(px,pz))}
        else if(this.t>1.2){const tgt=this.lastHeard?this.cellOf(this.lastHeard[0],this.lastHeard[1]):null;
          if(tgt){this.state='investigate';this.goto(tgt)}else this.state='patrol'}
        else{const fx=this.lastHeard?[this.lastHeard[0]-this.x,this.lastHeard[1]-this.z]:null;if(fx)this.yaw=Math.atan2(-fx[0],-fx[1])}
        break;
      case'investigate':
        if(s.sees){this.state='chase';this.goto(this.cellOf(px,pz))}
        else if(done){this.state='search';this.searchT=0;this.searchSpots=this.nearOpen(this.cellOf(this.x,this.z),2)}
        break;
      case'chase':
        if(s.sees){if(this.repath<=0)this.goto(this.cellOf(px,pz))}
        else{this.loseT+=dt;
          if(this.loseT>2.0){this.state='search';this.searchT=0;const ls=this.lastSeen?this.cellOf(this.lastSeen[0],this.lastSeen[1]):this.cellOf(this.x,this.z);
            this.goto(ls);this.searchSpots=this.nearOpen(ls,3)}else if(done&&this.lastSeen)this.goto(this.cellOf(this.lastSeen[0],this.lastSeen[1]))}
        break;
      case'search':
        if(s.sees){this.state='chase';this.goto(this.cellOf(px,pz))}
        else if(done){this.searchT++;
          if(this.searchSpots.length)this.goto(this.searchSpots.shift());
          else this.state='return'}
        break;
      case'return':
        if(s.sees){this.state='chase';this.goto(this.cellOf(px,pz))}
        else if(done)this.state='patrol';
        else if(!this.path){this.wpI=0;this.goto(this.wps[0])}
        break;
    }
    this.g.position.set(this.x,Math.abs(Math.sin(this.t*6))*.04*(this.path&&this.wp<this.path.length?1:0),this.z);
    this.g.rotation.y=this.yaw;
  }
  nearOpen(cell,n){
    const out=[];const [cx,cz]=cell;const {grid,size}=this.maze;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=cx+dx,z=cz+dz;
      if(x>0&&z>0&&x<size-1&&z<size-1&&!grid[z*size+x])out.push([x,z]);if(out.length>=n)break}
    return out;
  }
  dispose(){this.sc.remove(this.g)}
}
