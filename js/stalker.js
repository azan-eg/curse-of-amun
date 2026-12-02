// CURSE OF AMUN - the Wraith of the Deep: a second enemy, distinct from the Guardian.
// Slow, light-shy, supernatural: it senses the player within a short radius without line of sight,
// freezes while the torch shines on it, and on touch drains torch fuel and slips away.
// Pure movement logic; the visual object is injected (null-safe) so the rules run in node tests.
import {CELL} from './player.js';
import {findPath,lineOfSight} from './los.js';
import {mulberry32} from './maze.js';

const DRIFT=1.15;      // m/s wander speed
const SENSE=8;         // supernatural presence radius (no LOS needed, by design)
const LIGHT_RANGE=10;  // torch freezes it within this distance
const LIGHT_CONE=Math.cos(40*Math.PI/180);
const STRIKE_DIST=1.05;
const FLEE_DIST=12;    // minimum distance from the player after a strike

export class Stalker{
  constructor(scene,maze,obj,seed,avoid,avoid2){
    this.sc=scene;this.maze=maze;this.rnd=mulberry32((seed*131+29)|0);
    this.repath=0;this.path=null;this.wp=0;this.frozen=false;this.strikes=0;this.yaw=0;
    this.hunting=false;this.scentT=99;
    // open cells cache for wander targets and relocation
    const {grid,size}=maze;this.open=[];
    for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++)if(!grid[z*size+x])this.open.push([x,z]);
    // spawn: an open cell far from the start (and not next to the avoid cell)
    const dist=this._bfs(maze.start);
    let best=null,bd=-1;
    for(const [x,z] of this.open){const d=dist[z*size+x];
      if(d>bd&&!(x===maze.exit[0]&&z===maze.exit[1])
        &&!(avoid&&Math.abs(x-avoid[0])<=1&&Math.abs(z-avoid[1])<=1)
        &&!(avoid2&&Math.abs(x-avoid2[0])<=1&&Math.abs(z-avoid2[1])<=1)){bd=d;best=[x,z]}}
    this.cell=best||this.open[0];this.x=(this.cell[0]+.5)*CELL;this.z=(this.cell[1]+.5)*CELL;
    this.obj=obj||null;
    if(this.obj){this.obj.position.set(this.x,0,this.z);if(scene)scene.add(this.obj)}
  }
  _bfs(from){
    const {grid,size}=this.maze;const d=new Int32Array(size*size).fill(-1);const q=[from[1]*size+from[0]];d[q[0]]=0;
    for(let i=0;i<q.length;i++){const c=q[i],x=c%size,z=(c-x)/size;
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;
        if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;
        if(grid[k]||d[k]!==-1)continue;d[k]=d[c]+1;q.push(k)}}
    return d;
  }
  _randomCell(){return this.open[Math.floor(this.rnd()*this.open.length)]}
  // is the torch currently shining on it? (cone + range + line of sight)
  lit(px,pz,yaw,torchOn){
    if(!torchOn)return false;
    const dx=this.x-px,dz=this.z-pz,d=Math.hypot(dx,dz);
    if(d>LIGHT_RANGE||d<1e-4)return false;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
    if((dx*fx+dz*fz)/d<LIGHT_CONE)return false;
    return lineOfSight(this.maze,px,pz,this.x,this.z);
  }
  // after a strike: slip away to an open cell far from the player
  relocate(px,pz){
    let best=null,bd=-1;
    for(let t=0;t<40;t++){const c=this._randomCell();
      const wx=(c[0]+.5)*CELL,wz=(c[1]+.5)*CELL,d=Math.hypot(wx-px,wz-pz);
      if(d>=FLEE_DIST&&d>bd){bd=d;best=c}}
    if(!best)best=this._randomCell();
    this.cell=best;this.x=(best[0]+.5)*CELL;this.z=(best[1]+.5)*CELL;this.path=null;this.wp=0;
    if(this.obj)this.obj.position.set(this.x,0,this.z);
  }
  update(dt,px,pz,yaw,torchOn){
    const events=[];
    const d=Math.hypot(px-this.x,pz-this.z);
    this.frozen=this.lit(px,pz,yaw,torchOn);
    if(!this.frozen){
      const sense=d<SENSE;
      // once it catches your presence it follows your trail; the trail goes cold after 60s unsensed
      if(sense){this.hunting=true;this.scentT=0}else this.scentT+=dt;
      if(this.scentT>60)this.hunting=false;
      this.repath-=dt;
      if(this.repath<=0){this.repath=2;
        const target=this.hunting?[Math.floor(px/CELL),Math.floor(pz/CELL)]:this._randomCell();
        const p=findPath(this.maze,[Math.floor(this.x/CELL),Math.floor(this.z/CELL)],target);
        if(p&&p.length>1){this.path=p;this.wp=1}}
      if(this.path&&this.wp>=this.path.length&&this.hunting)this.hunting=false; // trail ended
      if(this.path&&this.wp<this.path.length){
        const [tx,tz]=this.path[this.wp];const dx=tx-this.x,dz=tz-this.z,dd=Math.hypot(dx,dz);
        if(dd<.22)this.wp++;
        else{const sp=Math.min(dd,(this.hunting?DRIFT*1.35:DRIFT)*dt);const nx=this.x+dx/dd*sp,nz=this.z+dz/dd*sp;
          const cx=Math.floor(nx/CELL),cz=Math.floor(nz/CELL);
          if(!this.maze.grid[cz*this.maze.size+cx]){this.x=nx;this.z=nz;this.yaw=Math.atan2(-dx,-dz)}
          else{this.path=null}}
      }
      if(d<STRIKE_DIST){this.strikes++;events.push({type:'strike'});this.relocate(px,pz)}
    }
    if(this.obj){
      this.obj.position.set(this.x,0,this.z);
      if(this.path&&this.wp<this.path.length)this.obj.rotation.y=this.yaw;
    }
    return events;
  }
  dispose(){if(this.obj&&this.sc)this.sc.remove(this.obj)}
}
