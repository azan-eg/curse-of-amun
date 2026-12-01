import {generate,solve} from '../js/maze.js';
import {Watchers} from '../js/watchers.js';
import {CELL} from '../js/player.js';
import {lineOfSight} from '../js/los.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
// fake statues placed against walls of a real maze (logic only, no renderer)
function mkMaze(seed){
  const m=generate(11,seed);m.obstacles=[];m.statues=[];
  const spots=[];
  for(let z=1;z<m.size-1;z++)for(let x=1;x<m.size-1;x++){
    if(m.grid[z*m.size+x])continue;
    const nb=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dz])=>m.grid[(z+dz)*m.size+(x+dx)]);
    if(nb.length>=1&&nb.length<=2)spots.push([x,z,nb[0]]);
  }
  for(let i=0;i<spots.length&&m.statues.length<6;i+=2){
    const [x,z,d]=spots[i];const px=(x+.5)*CELL+d[0]*(CELL/2-.5),pz=(z+.5)*CELL+d[1]*(CELL/2-.5);
    const ob={x:px,z:pz,r:.55};
    m.obstacles.push(ob);
    m.statues.push({x:px,z:pz,baseYaw:Math.atan2(-d[0],-d[1]),obstacle:ob,obj:null,eyes:null});
  }
  return m;
}
// 1. construction: one watcher per statue, cursed only when >=2 statues, deterministic per seed
{const m=mkMaze(7);const w=new Watchers(m,42);
 ok(w.list.length===m.statues.length&&w.list.length>1,'list matches statues');
 ok(w.cursed>=0&&w.cursed<w.list.length,'cursed in range');
 const w2=new Watchers(mkMaze(7),42);ok(w2.cursed===w.cursed,'cursed deterministic');
 const solo=generate(5,1);solo.statues=[{x:1.5*CELL,z:1.5*CELL,baseYaw:0,obstacle:null,obj:null,eyes:null}];
 ok(new Watchers(solo,1).cursed===-1,'no cursed with a single statue')}
// 2. observed(): in front + clear line -> true; behind / too far / wall between -> false
{const m=mkMaze(7);const w=new Watchers(m,1);const s=m.statues[0];
 const yawAt=(px,pz)=>Math.atan2(-(s.x-px),-(s.z-pz));
 // stand 3m from the statue along an open direction and face it
 let seen=false,px=0,pz=0;
 for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){const tx=s.x+dx*3,tz=s.z+dz*3;
   const cx=Math.floor(tx/CELL),cz=Math.floor(tz/CELL);
   if(cx>=0&&cz>=0&&cx<m.size&&cz<m.size&&!m.grid[cz*m.size+cx]){px=tx;pz=tz;seen=true;break}}
 ok(seen,'found a spot to stand');
 ok(w.observed(px,pz,yawAt(px,pz),s)===true,'observed when facing');
 ok(w.observed(px,pz,yawAt(px,pz)+Math.PI,s)===false,'not observed when facing away');
 ok(w.observed(s.x+40,s.z,yawAt(s.x+40,s.z),s)===false,'not observed beyond range')}
// 3. watching: unobserved statue turns toward the player, eyes on; observed statue drifts back
{const m=mkMaze(7);const w=new Watchers(m,1);const s=m.statues[0];
 s.obj={rotation:{y:s.baseYaw},position:{set(){}}};s.eyes={visible:false};
 // player stands in an open cell 3-6m away with a clear line to the statue, facing away
 let px=0,pz2=0,found=false;
 for(let cz=1;cz<m.size-1&&!found;cz++)for(let cx=1;cx<m.size-1&&!found;cx++){
   if(m.grid[cz*m.size+cx])continue;const tx=(cx+.5)*CELL,tz=(cz+.5)*CELL;
   const dd=Math.hypot(tx-s.x,tz-s.z);
   if(dd>=3&&dd<=6&&lineOfSight(m,tx,tz,s.x,s.z)){px=tx;pz2=tz;found=true}}
 ok(found,'found an open spot with line of sight');
 const yawAway=Math.atan2(-(s.x-px),-(s.z-pz2))+Math.PI;
 for(let i=0;i<60;i++)w.update(1/30,px,pz2,yawAway);
 const want=Math.atan2(-(px-s.x),-(pz2-s.z));
 let diff=want-s.obj.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
 ok(Math.abs(diff)<.5,'statue turned toward player while unobserved, diff='+diff.toFixed(2));
 ok(s.eyes.visible===true,'eyes glow while watching');
 for(let i=0;i<240;i++)w.update(1/30,px,pz2,yawAway+Math.PI); // now observed
 let d2=s.baseYaw-s.obj.rotation.y;d2=Math.atan2(Math.sin(d2),Math.cos(d2));
 ok(Math.abs(d2)<1.2,'statue drifts back toward carved pose while observed, diff='+d2.toFixed(2));
 ok(s.eyes.visible===false,'eyes off while observed')}
// 4. vanish: cursed statue trades places after being far and unobserved; obstacles follow; maze still solvable
{const m=mkMaze(9);const w=new Watchers(m,3);
 ok(m.statues.length>=2,'need 2+ statues for this test');
 const c=w.list[w.cursed].s,fromX=c.x,fromZ=c.z;
 // stand far from every statue, facing away from the cursed one
 const px=m.start[0]*CELL+CELL/2,pz=m.start[1]*CELL+CELL/2;
 let ev=null;
 for(let i=0;i<400&&!ev;i++){const evs=w.update(1/30,px,pz,0);ev=evs.find(e=>e.type==='vanish')||null}
 if(Math.hypot(fromX-px,fromZ-pz)>6){
   ok(ev!==null,'vanish fired after long unobserved time');
   ok(ev&&(ev.from.x!==ev.to.x||ev.from.z!==ev.to.z),'statue moved to a different slot');
   ok(c.obstacle.x===c.x&&c.obstacle.z===c.z,'obstacle follows the statue');
   ok(w.vanishCount===1,'one vanish counted');
   ok(solve(m)!==null,'maze still solvable after the move');
   // cooldown: no immediate second vanish
   let again=false;for(let i=0;i<200;i++){if(w.update(1/30,px,pz,0).length){again=true;break}}
   ok(!again,'cooldown blocks instant re-vanish');
 }else{
   // start too close to the cursed statue: it must never vanish while close
   let fired=false;for(let i=0;i<400;i++){if(w.update(1/30,px,pz,0).length){fired=true;break}}
   ok(!fired,'no vanish while the player is close');
 }}
// 5. forceVanish: immediate move, returns the event, respects the >=3m player distance rule
{const m=mkMaze(11);const w=new Watchers(m,5);
 const px=m.start[0]*CELL+CELL/2,pz=m.start[1]*CELL+CELL/2;
 const ev=w.forceVanish(px,pz);
 if(ev){ok(ev.type==='vanish','forceVanish event');ok(w.vanishCount===1,'counted')}
 // with exactly two statues and the player standing at the other one: no valid target -> null
 const m2=mkMaze(13);m2.statues.length=2;
 const w2=new Watchers(m2,5);const c2=w2.list[w2.cursed].s;
 const o=m2.statues.find(s=>s!==c2);
 ok(w2.forceVanish(o.x,o.z)===null,'no forceVanish onto a spot next to the player')}
console.log(fails?`FAILED ${fails}`:'ALL PASS');process.exit(fails?1:0);
