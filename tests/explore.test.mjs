import {generate,solve} from '../js/maze.js';
import {Explore,NOTES_AR,NOTES_EN} from '../js/explore.js';
import {CELL} from '../js/player.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const mk=(seed,withCoffins=true)=>{const m=generate(11,seed);m.obstacles=[];
  if(withCoffins)m.coffins=[{x:10.5,z:7.5},{x:25.5,z:31.5},{x:16.5,z:40.5}];
  return m};
// 1. construction: coffins carry loot, notes on open cells away from start, counts sane
{const m=mk(7);const e=new Explore(m,42);
 ok(e.coffins.length===3&&e.coffins.every(c=>['coins','oil','empty','whisper'].includes(c.loot)),'coffins with valid loot');
 ok(e.notes.length>0&&e.notes.length<=8,'notes placed: '+e.notes.length);
 ok(e.notes.every(n=>!m.grid[Math.floor(n.z/CELL)*m.size+Math.floor(n.x/CELL)]),'notes on open cells');
 ok(e.notes.every(n=>Math.hypot(n.x-(m.start[0]+.5)*CELL,n.z-(m.start[1]+.5)*CELL)>6),'notes away from start');
 ok(e.notes.every(n=>e.coffins.every(c=>Math.hypot(c.x-n.x,c.z-n.z)>=2.6)),'notes never shadowed by a coffin prompt');
 const e2=new Explore(mk(7),42);
 ok(e2.coffins.every((c,i)=>c.loot===e.coffins[i].loot)&&e2.notes.length===e.notes.length&&e2.notes.every((n,i)=>n.x===e.notes[i].x&&n.z===e.notes[i].z),'deterministic per seed');
 ok(NOTES_AR.length===8&&NOTES_EN.length===8,'8 story fragments in both languages')}
// 2. nearest queries respect range and once-only state
{const m=mk(7);const e=new Explore(m,42);const c=e.coffins[0];
 ok(e.nearestCoffin(c.x+.5,c.z)===c,'coffin found in range');
 ok(e.nearestCoffin(c.x+5,c.z)===null,'coffin not found out of range');
 const n=e.notes[0];
 ok(e.nearestNote(n.x,n.z)===n,'note found in range');
 ok(e.nearestNote(n.x+4,n.z)===null,'note not found out of range')}
// 3. openCoffin: once-only, coins/oil spawn collectable loot, empty/whisper do not
{const m=mk(7);
 for(const forced of ['coins','oil','empty','whisper']){
   const e=new Explore(m,42);const c=e.coffins[0];c.loot=forced;
   const r=e.openCoffin(c);
   ok(r&&r.loot===forced,'opens and reports '+forced);
   ok(e.openCoffin(c)===null,'second open refused');
   const spawned=e.loot.length===1;
   ok(spawned===(forced==='coins'||forced==='oil'),'collectable only for coins/oil, got '+forced);
   ok(e.coffinsOpened===1,'open counted')}}
// 4. takeNote: once-only, counted, removeMesh hook called
{const m=mk(7);let removed=0;
 const e=new Explore(m,42,{spawnNote:()=>({rotation:{y:0}}),removeMesh:()=>removed++});
 const n=e.notes[0];
 ok(e.takeNote(n)===n.idx,'note taken returns its story index');
 ok(e.takeNote(n)===-1,'second take refused');
 ok(e.notesFound===1&&removed===1,'counted and mesh removed')}
// 5. update: loot collected only within range, once
{const m=mk(7);const e=new Explore(m,42,{spawnLoot:()=>({rotation:{y:0}})});
 const c=e.coffins[0];c.loot='coins';e.openCoffin(c);
 ok(e.update(1/30,c.x+2,c.z).length===0,'loot not collected from afar');
 const out=e.update(1/30,c.x+.3,c.z);
 ok(out.length===1&&out[0].type==='loot'&&out[0].kind==='coins','loot collected in range');
 ok(e.update(1/30,c.x,c.z).length===0,'loot collected once')}
// 6. no-coffin mazes are fine; maze solvability untouched
{const m=mk(9,false);const e=new Explore(m,5);
 ok(e.coffins.length===0&&e.nearestCoffin(0,0)===null,'no coffins handled');
 ok(solve(m)!==null,'maze still solvable')}
console.log(fails?`FAILED ${fails}`:'ALL PASS');process.exit(fails?1:0);
