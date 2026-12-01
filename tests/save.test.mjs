import {generate} from '../js/maze.js';
import {Explore} from '../js/explore.js';
import {CELL} from '../js/player.js';
import {SAVE_KEY,snapshot,saveGame,loadSave,clearSave,restoreExplore,exploreStats} from '../js/save.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const memStore=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const mkGame=(seed=42)=>{
  const maze=generate(11,seed);maze.obstacles=[];maze.coffins=[{x:10.5,z:7.5},{x:25.5,z:31.5}];
  const explore=new Explore(maze,seed,{spawnNote:()=>({rotation:{y:0}}),spawnLoot:()=>({rotation:{y:0}}),removeMesh:()=>{}});
  return {maze,explore};
};
// 1. snapshot -> save -> load round trip preserves every field
{const {maze,explore}=mkGame();
 explore.coffins[0].loot='coins';explore.openCoffin(explore.coffins[0]);
 const n=explore.notes[0];explore.takeNote(n);
 const store=memStore();
 const g={seed:42,size:11,tPlay:33.5,player:{x:12.3,z:45.6,yaw:1.1,pitch:-.2},hearts:2,timeLeft:150,coins:7,haveKey:true,fuel:55,
   items:{list:[{taken:true},{taken:false},{taken:true}]},explore,
   puzzle:{solved:true,loot:[{visible:true},{visible:false},{visible:true}]},discs:null,
   inv:{entries:[{name:'k',source:'s',t:1}],counts:{key:1},flags:{key:true}},seen:new Set([5,9,12])};
 ok(saveGame(store,g),'saveGame writes');
 const d=loadSave(store);
 ok(d&&d.seed===42&&d.size===11&&Math.abs(d.tPlay-33.5)<1e-9,'identity fields');
 ok(d.px===12.3&&d.pz===45.6&&d.yaw===1.1&&d.pitch===-.2,'player pose');
 ok(d.hearts===2&&d.timeLeft===150&&d.coins===7&&d.haveKey===true&&d.fuel===55,'run stats');
 ok(JSON.stringify(d.itemsTaken)==='[0,2]','taken item indices');
 ok(JSON.stringify(d.coffinsOpened)==='[0]','opened coffins');
 ok(JSON.stringify(d.notesTaken)===JSON.stringify([n.idx]),'taken notes');
 ok(d.puzSolved===true&&d.puzLootLeft===2,'puzzle state + visible loot count');
 ok(d.discSolved===false,'no disc puzzle');
 ok(d.inv.counts.key===1&&d.inv.flags.key===true&&d.inv.entries.length===1,'inventory');
 ok(JSON.stringify(d.seen.sort((a,b)=>a-b))==='[5,9,12]','seen minimap cells')}
// 2. loadSave rejects corrupt/wrong-version data; clearSave works
{const store=memStore();
 ok(loadSave(store)===null,'empty store');
 store.setItem(SAVE_KEY,'not json');ok(loadSave(store)===null,'corrupt json');
 store.setItem(SAVE_KEY,JSON.stringify({v:99,seed:1,px:1}));ok(loadSave(store)===null,'wrong version');
 store.setItem(SAVE_KEY,JSON.stringify({v:1}));ok(loadSave(store)===null,'missing fields');
 clearSave(store);ok(loadSave(store)===null,'cleared')}
// 3. restoreExplore: opened coffins stay open, untaken loot respawns, taken loot does not, notes stay taken
{const {maze,explore}=mkGame(7);
 explore.coffins[0].loot='coins';explore.coffins[1].loot='oil';
 explore.openCoffin(explore.coffins[0]);explore.openCoffin(explore.coffins[1]);
 explore.loot[0].taken=true; // coins taken, oil left on the ground
 const n=explore.notes[0];explore.takeNote(n);
 const g={seed:7,size:11,tPlay:0,player:{x:0,z:0,yaw:0,pitch:0},hearts:3,timeLeft:100,coins:0,haveKey:false,fuel:100,items:null,explore,puzzle:null,discs:null,inv:null,seen:new Set()};
 const data=snapshot(g);
 ok(JSON.stringify(data.lootTaken)==='[0]','snapshot: only the taken loot index');
 // fresh world, same seed
 const fresh=new Explore(mkGame(7).maze,7,{spawnNote:()=>({rotation:{y:0}}),spawnLoot:()=>({rotation:{y:0}}),removeMesh:()=>{}});
 restoreExplore(fresh,data);
 ok(fresh.coffins.every(c=>c.opened),'both coffins re-opened');
 ok(fresh.coffinsOpened===2,'open count restored');
 ok(fresh.loot.length===2,'both loot drops respawned');
 ok(fresh.loot[0].taken===true&&fresh.loot[1].taken===false,'taken flags on respawned loot');
 ok(fresh.notes[n.idx].taken===true&&fresh.notesFound===1,'note still taken');
 ok(fresh.openCoffin(fresh.coffins[0])===null,'re-opened coffin refuses a second open')}
// 4. exploreStats: weighted average of map/notes/coffins/secrets; missing systems count as complete
{const {maze,explore}=mkGame(9);
 const open=maze.grid.filter(v=>!v).length;
 const seen=new Set();let i=0;for(let k=0;k<maze.grid.length&&i<open/2;k++)if(!maze.grid[k]){seen.add(k);i++}
 explore.notesFound=explore.notes.length;explore.coffinsOpened=1;
 const es=exploreStats({maze,seen,explore,puzzle:{solved:true},discs:null});
 ok(es.mapPct===50,'map half revealed: '+es.mapPct);
 ok(es.notes===es.notesTotal&&es.notesTotal>0,'notes counted');
 ok(es.coffins===1&&es.coffinsTotal===2,'coffins counted');
 ok(es.secrets===1&&es.secretsTotal===1,'secrets counted');
 const expect=Math.round(100*(.5+1+.5+1)/4);
 ok(es.pct===expect,'weighted pct: '+es.pct+' vs '+expect);
 const bare=exploreStats({maze,seen:new Set(),explore:null,puzzle:null,discs:null});
 ok(bare.pct===75,'no explore/puzzles: only map part missing -> ' +bare.pct)}
// 5. snapshot is JSON-safe and self-contained
{const {maze,explore}=mkGame(3);
 const g={seed:3,size:11,tPlay:0,player:{x:1,z:2,yaw:0,pitch:0},hearts:3,timeLeft:100,coins:0,haveKey:false,fuel:100,items:null,explore,puzzle:null,discs:null,inv:null,seen:new Set([1,2])};
 const s=JSON.parse(JSON.stringify(snapshot(g)));
 ok(s.v===1&&typeof s.when==='number','versioned and timestamped')}
console.log(fails?('FAILURES: '+fails):'save tests OK');
process.exit(fails?1:0);
