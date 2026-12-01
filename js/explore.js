// CURSE OF AMUN - exploration: openable coffins with loot, and curse story notes to find.
// Pure logic and state; all visuals go through the injected hooks so the rules run in node tests.
import {CELL} from './player.js';
import {mulberry32} from './maze.js';

// the curse of Amun, told in eight fragments (kept in order; placement is shuffled)
export const NOTES_EN=[
  "Day 1. We broke the seal of Amun's rest. The torches burned blue at the threshold.",
  "Day 3. The corridors are longer at night. Mahmoud swears the statues moved.",
  "Day 5. We found gold beyond counting. The foreman forbade touching it. We laughed.",
  "Day 7. The door we entered through is gone. The stone remembers no opening.",
  "Day 9. Something walks with us. It does not hurry. It has never needed to hurry.",
  "Day 11. The priests wrote the truth on the walls: the gold IS the curse. Leave it.",
  "Day 12. I alone remain. I hear stone breathing. I leave this warning to whoever reads it.",
  "Turn back. The Guardian keeps what Amun buried. The Wraith drinks the light itself."];
export const NOTES_AR=[
  "اليوم 1. كسرنا ختم رقاد آمون. المشاعل اشتعلت زرقاء عند العتبة.",
  "اليوم 3. الممرات تطول في الليل. محمود يقسم أن التماثيل تحركت.",
  "اليوم 5. وجدنا ذهبًا لا يُحصى. كبير العمال حرّم لمسه. ضحكنا منه.",
  "اليوم 7. الباب الذي دخلنا منه اختفى. الحجر لا يتذكر أي فتحة.",
  "اليوم 9. شيء ما يمشي معنا. لا يستعجل أبدًا. لم يحتج يومًا للاستعجال.",
  "اليوم 11. الكهنة كتبوا الحقيقة على الجدران: الذهب هو اللعنة نفسها. اتركه.",
  "اليوم 12. بقيت وحدي. أسمع الحجر يتنفس. أترك هذا التحذير لمن يقرأه.",
  "ارجع من حيث أتيت. الحارس يحرس ما دفن آمون، والشبح يشرب النور نفسه."];

const COFFIN_RANGE=1.7, NOTE_RANGE=1.3, LOOT_RANGE=.75;

export class Explore{
  // hooks: {spawnNote(x,z,idx)->mesh, spawnLoot(x,z,kind)->mesh, removeMesh(m), coffinFx(coffin)}
  constructor(maze,seed,hooks={}){
    this.maze=maze;this.rnd=mulberry32((seed*73+11)|0);this.hk=hooks;
    // coffins: from props (maze.coffins); deterministic loot per coffin
    this.coffins=(maze.coffins||[]).map((c,i)=>{
      const r=this.rnd();
      const loot=r<.38?'coins':r<.62?'oil':r<.82?'empty':'whisper';
      return {x:c.x,z:c.z,idx:i,opened:false,loot};
    });
    // notes: open cells, spread out, not the start/exit cells
    const {grid,size}=maze;const cells=[];
    for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
      if(grid[z*size+x])continue;
      if(Math.abs(x-maze.start[0])+Math.abs(z-maze.start[1])<4)continue;
      if(x===maze.exit[0]&&z===maze.exit[1])continue;
      cells.push([x,z])}
    const n=Math.min(NOTES_AR.length,Math.floor(cells.length/12));
    this.notes=[];const used=new Set();
    for(let i=0;i<n;i++){
      let c=null;for(let t=0;t<50;t++){const k=cells[Math.floor(this.rnd()*cells.length)];
        if(used.has(k[0]+','+k[1]))continue;c=k;break}
      if(!c)break;used.add(c[0]+','+c[1]);
      const x=(c[0]+.5)*CELL+(this.rnd()-.5)*.9,z=(c[1]+.5)*CELL+(this.rnd()-.5)*.9;
      // never next to a coffin: the coffin prompt would shadow the note
      if(this.coffins.some(cf=>Math.hypot(cf.x-x,cf.z-z)<2.6)){i--;continue}
      const note={x,z,idx:i,taken:false,mesh:this.hk.spawnNote?this.hk.spawnNote(x,z,i):null};
      this.notes.push(note)}
    this.loot=[];this.notesFound=0;this.coffinsOpened=0;
  }
  nearestCoffin(px,pz){
    let best=null,bd=COFFIN_RANGE;
    for(const c of this.coffins){if(c.opened)continue;const d=Math.hypot(c.x-px,c.z-pz);if(d<bd){bd=d;best=c}}
    return best;
  }
  nearestNote(px,pz){
    let best=null,bd=NOTE_RANGE;
    for(const n of this.notes){if(n.taken)continue;const d=Math.hypot(n.x-px,n.z-pz);if(d<bd){bd=d;best=n}}
    return best;
  }
  // open a coffin: returns {loot, x, z}; spawns a collectable for coins/oil
  openCoffin(c){
    if(!c||c.opened)return null;
    c.opened=true;this.coffinsOpened++;
    if(this.hk.coffinFx)this.hk.coffinFx(c);
    if(c.loot==='coins'||c.loot==='oil'){
      const l={x:c.x,z:c.z,kind:c.loot,taken:false,mesh:this.hk.spawnLoot?this.hk.spawnLoot(c.x,c.z,c.loot):null};
      this.loot.push(l)}
    return {loot:c.loot,x:c.x,z:c.z};
  }
  takeNote(n){
    if(!n||n.taken)return -1;
    n.taken=true;this.notesFound++;
    if(n.mesh&&this.hk.removeMesh)this.hk.removeMesh(n.mesh);
    return n.idx;
  }
  // spin/bob handled by hooks' meshes; here: collect loot on proximity
  update(dt,px,pz){
    const out=[];
    for(const n of this.notes)if(!n.taken&&n.mesh){n.mesh.rotation.y+=dt*1.2}
    for(const l of this.loot){if(l.taken)continue;
      if(l.mesh)l.mesh.rotation.y+=dt*2.2;
      const d=Math.hypot(l.x-px,l.z-pz);
      if(d<LOOT_RANGE){l.taken=true;if(l.mesh&&this.hk.removeMesh)this.hk.removeMesh(l.mesh);out.push({type:'loot',kind:l.kind})}}
    return out;
  }
}
