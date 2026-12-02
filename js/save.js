// CURSE OF AMUN - autosave/checkpoint persistence + exploration score. Pure data, no renderer: runs in node tests.
export const SAVE_KEY='coa_save_v1';

function openCells(maze){let n=0;for(let i=0;i<maze.grid.length;i++)if(!maze.grid[i])n++;return n}

// exploration score: map revealed + papyri + coffins + secret niches, equally weighted
export function exploreStats(g){
  const total=openCells(g.maze);
  let openSeen=0;if(g.seen)for(const i of g.seen)if(!g.maze.grid[i])openSeen++;
  const mapPct=total?openSeen/total:0;
  const notesTotal=g.explore?g.explore.notes.length:0,notes=g.explore?g.explore.notesFound:0;
  const cofTotal=g.explore?g.explore.coffins.length:0,cof=g.explore?g.explore.coffinsOpened:0;
  const secTotal=(g.puzzle?1:0)+(g.discs?1:0);
  const sec=(g.puzzle&&g.puzzle.solved?1:0)+(g.discs&&g.discs.solved?1:0);
  const parts=[mapPct,notesTotal?notes/notesTotal:1,cofTotal?cof/cofTotal:1,secTotal?sec/secTotal:1];
  return {pct:Math.round(100*parts.reduce((a,b)=>a+b,0)/parts.length),
    mapPct:Math.round(mapPct*100),notes,notesTotal,coffins:cof,coffinsTotal:cofTotal,secrets:sec,secretsTotal:secTotal};
}

// serializable checkpoint. Item/coffin/note indices are stable because placement is seeded.
export function snapshot(g){
  return {
    v:1,when:Date.now(),seed:g.seed,size:g.size,tPlay:g.tPlay,level:g.level||1,runSeed:g.runSeed||g.seed,burnUpg:g.burnUpg||0,
    px:g.player.x,pz:g.player.z,yaw:g.player.yaw,pitch:g.player.pitch||0,
    hearts:g.hearts,timeLeft:g.timeLeft,coins:g.coins,haveKey:g.haveKey,fuel:g.fuel,
    itemsTaken:g.items?g.items.list.map((o,i)=>o.taken?i:-1).filter(i=>i>=0):[],
    coffinsOpened:g.explore?g.explore.coffins.filter(c=>c.opened).map(c=>c.idx).sort((a,b)=>a-b):[],
    coffinLoot:g.explore?Object.fromEntries(g.explore.coffins.filter(c=>c.opened).map(c=>[c.idx,c.loot])):{},
    lootTaken:g.explore?g.explore.loot.map((l,i)=>l.taken?i:-1).filter(i=>i>=0):[],
    notesTaken:g.explore?g.explore.notes.filter(n=>n.taken).map(n=>n.idx):[],
    puzSolved:!!(g.puzzle&&g.puzzle.solved),puzLootLeft:g.puzzle?g.puzzle.loot.filter(l=>l.visible).length:0,
    discSolved:!!(g.discs&&g.discs.solved),discLootLeft:g.discs?g.discs.loot.filter(l=>l.visible).length:0,
    inv:g.inv?{entries:g.inv.entries.slice(),counts:{...g.inv.counts},flags:{...g.inv.flags}}:{entries:[],counts:{},flags:{}},
    seen:g.seen?[...g.seen]:[],
  };
}

export function saveGame(store,g){try{store.setItem(SAVE_KEY,JSON.stringify(snapshot(g)));return true}catch(e){return false}}
export function loadSave(store){try{const d=JSON.parse(store.getItem(SAVE_KEY));return d&&d.v===1&&typeof d.seed==='number'&&typeof d.px==='number'?d:null}catch(e){return null}}
export function clearSave(store){try{store.removeItem(SAVE_KEY)}catch(e){}}

// re-apply saved exploration state to a freshly built Explore of the same seed.
// Coffins re-open in index order so loot indices match the snapshot; already-taken loot is not respawned.
export function restoreExplore(explore,data){
  for(const idx of (data.coffinsOpened||[])){
    const c=explore.coffins[idx];if(!c||c.opened)continue;
    const kind=(data.coffinLoot&&data.coffinLoot[idx])||c.loot;
    c.opened=true;explore.coffinsOpened++;
    if(kind==='coins'||kind==='oil'){
      const l={x:c.x,z:c.z,kind,taken:false,mesh:explore.hk.spawnLoot?explore.hk.spawnLoot(c.x,c.z,kind):null};
      explore.loot.push(l)}}
  for(const li of (data.lootTaken||[])){const l=explore.loot[li];if(l){l.taken=true;if(l.mesh&&explore.hk.removeMesh)explore.hk.removeMesh(l.mesh)}}
  for(const ni of (data.notesTaken||[])){const n=explore.notes[ni];if(n&&!n.taken){n.taken=true;explore.notesFound++;if(n.mesh&&explore.hk.removeMesh)explore.hk.removeMesh(n.mesh)}}
}
