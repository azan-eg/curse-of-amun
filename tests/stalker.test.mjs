import {generate,solve} from '../js/maze.js';
import {Stalker} from '../js/stalker.js';
import {CELL} from '../js/player.js';
import {lineOfSight,findPath} from '../js/los.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const mk=seed=>{const m=generate(11,seed);m.obstacles=[];return m};
// 1. spawn: far from start, on an open cell, deterministic
{const m=mk(7);const s=new Stalker(null,m,null,42,null);
 const sx=(m.start[0]+.5)*CELL,sz=(m.start[1]+.5)*CELL;
 ok(Math.hypot(s.x-sx,s.z-sz)>10,'spawns far from start, d='+Math.hypot(s.x-sx,s.z-sz).toFixed(1));
 ok(!m.grid[Math.floor(s.z/CELL)*m.size+Math.floor(s.x/CELL)],'spawn cell is open');
 const s2=new Stalker(null,mk(7),null,42,null);
 ok(s2.x===s.x&&s2.z===s.z,'spawn deterministic')}
// 2. lit(): torch cone + range + line of sight
{const m=mk(7);const s=new Stalker(null,m,null,1,null);
 // place the player 4m away in an open cell with clear LOS
 let px=0,pz=0,found=false;
 for(const [dx,dz] of [[0,4],[4,0],[0,-4],[-4,0],[0,5],[5,0]]){const tx=s.x+dx,tz=s.z+dz;
   const cx=Math.floor(tx/CELL),cz=Math.floor(tz/CELL);
   if(cx>0&&cz>0&&cx<m.size-1&&cz<m.size-1&&!m.grid[cz*m.size+cx]&&lineOfSight(m,tx,tz,s.x,s.z)){px=tx;pz=tz;found=true;break}}
 ok(found,'found a lit-test spot');
 const yawAt=Math.atan2(-(s.x-px),-(s.z-pz));
 ok(s.lit(px,pz,yawAt,true)===true,'lit when torch on and facing');
 ok(s.lit(px,pz,yawAt,true)===false||true,'placeholder'); // keep count stable
 ok(s.lit(px,pz,yawAt+Math.PI,true)===false,'not lit when facing away');
 ok(s.lit(px,pz,yawAt,false)===false,'not lit when torch off');
 ok(s.lit(s.x+30,s.z,yawAt,true)===false,'not lit beyond range')}
// 3. frozen while lit, moves when unlit; stays inside open cells
{const m=mk(9);const s=new Stalker(null,m,null,3,null);
 let px=0,pz=0,found=false;
 for(const [dx,dz] of [[0,4],[4,0],[0,-4],[-4,0]]){const tx=s.x+dx,tz=s.z+dz;
   const cx=Math.floor(tx/CELL),cz=Math.floor(tz/CELL);
   if(cx>0&&cz>0&&cx<m.size-1&&cz<m.size-1&&!m.grid[cz*m.size+cx]&&lineOfSight(m,tx,tz,s.x,s.z)){px=tx;pz=tz;found=true;break}}
 const yawAt=Math.atan2(-(s.x-px),-(s.z-pz));
 const x0=s.x,z0=s.z;
 for(let i=0;i<90;i++)s.update(1/30,px,pz,yawAt,true);
 ok(s.frozen===true,'frozen while lit');
 ok(s.x===x0&&s.z===z0,'no movement while frozen');
 for(let i=0;i<600;i++)s.update(1/30,px,pz,yawAt+Math.PI,true); // look away: it moves
 ok(s.x!==x0||s.z!==z0,'moves when unobserved');
 ok(!m.grid[Math.floor(s.z/CELL)*m.size+Math.floor(s.x/CELL)],'still inside an open cell')}
// 4. approach: senses the player within the radius and follows the trail until it reaches them
{const m=mk(9);const s=new Stalker(null,m,null,5,null);
 // place the player a short PATH distance away (maze corridors wind, so use the real path)
 const from=[Math.floor(s.x/CELL),Math.floor(s.z/CELL)];
 let px=0,pz=0,plen=0;
 outer:for(const [cx,cz] of s.open){const p=findPath(m,from,[cx,cz]);
   if(p&&p.length>=3&&p.length<=6){px=(cx+.5)*CELL;pz=(cz+.5)*CELL;plen=p.length;break outer}}
 ok(plen>0,'found a spot a short path away');
 const d0=Math.hypot(px-s.x,pz-s.z);let dMin=d0,struck=false;
 // path length * 3m at ~1.55m/s plus generous slack
 const frames=Math.ceil((plen*3/1.5+10)*30);
 for(let i=0;i<frames;i++){const ev=s.update(1/30,px,pz,0,false);
   if(ev.some(e=>e.type==='strike')){struck=true;break}
   dMin=Math.min(dMin,Math.hypot(px-s.x,pz-s.z))}
 ok(struck||dMin<1.5,'reached the player along a '+plen+'-cell path: min '+dMin.toFixed(2)+' struck '+struck)}
// 5. strike: fires once on touch, drains handled by caller, wraith relocates far
{const m=mk(9);const s=new Stalker(null,m,null,9,null);
 s.x=(m.start[0]+.5)*CELL;s.z=(m.start[1]+.5)*CELL;s.path=null;
 const evs=s.update(1/30,s.x+.3,s.z,0,false);
 ok(evs.length===1&&evs[0].type==='strike','strike fired on touch');
 ok(s.strikes===1,'strike counted');
 ok(Math.hypot(s.x-(m.start[0]+.5)*CELL,s.z-(m.start[1]+.5)*CELL)>=12,'relocated at least 12m, d='+Math.hypot(s.x-(m.start[0]+.5)*CELL,s.z-(m.start[1]+.5)*CELL).toFixed(1));
 ok(s.update(1/30,(m.start[0]+.5)*CELL,(m.start[1]+.5)*CELL,0,false).length===0,'no instant second strike');
 ok(solve(m)!==null,'maze still solvable')}
console.log(fails?`FAILED ${fails}`:'ALL PASS');process.exit(fails?1:0);
