// CURSE OF AMUN - the Anubis watchers: wall statues that face you when you are not looking,
// and one cursed statue that quietly trades places with another when left unobserved.
// Pure logic operates on the statue entries in maze.statues ({x,z,obj,baseYaw,obstacle,eyes});
// obj/eyes are optional so the rules are testable without a renderer.
import {lineOfSight} from './los.js';
import {mulberry32} from './maze.js';

const VIEW_CONE=Math.cos(50*Math.PI/180); // player "sees" a statue inside this cone
const SEE_RANGE=14;    // beyond this the player cannot observe a statue
const WATCH_RANGE=9;   // statues only turn when the player is this close
const TURN_RATE=1.6;   // rad/s while unobserved
const RETURN_RATE=.5;  // rad/s drifting back to the wall pose
const VANISH_DIST=6;   // cursed statue must be at least this far to move
const VANISH_AFTER=4;  // seconds of being unobserved before it moves
const VANISH_COOL=30;  // seconds between moves

export class Watchers{
  constructor(maze,seed){
    this.maze=maze;this.rnd=mulberry32((seed*57+13)|0);
    this.list=(maze.statues||[]).map(s=>({s,unseen:0,cool:0,watching:0}));
    this.cursed=this.list.length>1?Math.floor(this.rnd()*this.list.length):-1;
    this.vanishCount=0;
  }
  // is the player currently observing this statue? (in view cone, in range, clear line)
  observed(px,pz,yaw,s){
    const dx=s.x-px,dz=s.z-pz,d=Math.hypot(dx,dz);
    if(d>SEE_RANGE||d<1e-4)return false;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
    if((dx*fx+dz*fz)/d<VIEW_CONE)return false;
    return lineOfSight(this.maze,px,pz,s.x,s.z);
  }
  // swap two statues' slots: positions, wall-facing yaw, and their collision obstacles
  swap(a,b){
    const A=this.list[a].s,B=this.list[b].s;
    for(const k of['x','z','baseYaw']){const t=A[k];A[k]=B[k];B[k]=t}
    for(const s of[A,B]){
      if(s.obj){s.obj.position.set(s.x,0,s.z);s.obj.rotation.y=s.baseYaw}
      if(s.obstacle){s.obstacle.x=s.x;s.obstacle.z=s.z}
    }
  }
  // pick a swap target for the cursed statue: any other statue far enough from the player
  pickTarget(px,pz,fromIdx){
    const opts=[];
    for(let i=0;i<this.list.length;i++){
      if(i===fromIdx)continue;
      const s=this.list[i].s;
      if(Math.hypot(s.x-px,s.z-pz)>=3)opts.push(i);
    }
    if(!opts.length)return -1;
    return opts[Math.floor(this.rnd()*opts.length)];
  }
  // test/debug helper: move the cursed statue right now if a valid target exists
  forceVanish(px,pz){
    if(this.cursed<0)return null;
    const t=this.pickTarget(px,pz,this.cursed);
    if(t<0)return null;
    const s=this.list[this.cursed].s,from={x:s.x,z:s.z};
    this.swap(this.cursed,t);this.list[this.cursed].cool=VANISH_COOL;this.vanishCount++;
    return {type:'vanish',from,to:{x:s.x,z:s.z}};
  }
  update(dt,px,pz,yaw){
    const events=[];
    for(let i=0;i<this.list.length;i++){
      const w=this.list[i],s=w.s;
      const d=Math.hypot(s.x-px,s.z-pz);
      const seen=this.observed(px,pz,yaw,s);
      w.cool=Math.max(0,w.cool-dt);
      if(s.obj){
        if(!seen&&d<WATCH_RANGE){
          // unobserved and close: turn toward the player
          const want=Math.atan2(-(px-s.x),-(pz-s.z));
          let diff=want-s.obj.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
          s.obj.rotation.y+=Math.max(-TURN_RATE*dt,Math.min(TURN_RATE*dt,diff));
          w.watching=Math.min(1,w.watching+dt*1.5);
        }else{
          w.watching=Math.max(0,w.watching-dt*2);
          // drift back to the carved pose while observed or far away
          let diff=s.baseYaw-s.obj.rotation.y;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
          s.obj.rotation.y+=Math.max(-RETURN_RATE*dt,Math.min(RETURN_RATE*dt,diff));
        }
        if(s.eyes)s.eyes.visible=w.watching>.55;
      }
      // the cursed statue slips away when left unobserved
      if(i===this.cursed&&w.cool<=0){
        if(!seen&&d>VANISH_DIST){
          w.unseen+=dt;
          if(w.unseen>VANISH_AFTER){
            const t=this.pickTarget(px,pz,i);
            if(t>=0){
              const from={x:s.x,z:s.z};
              this.swap(i,t);
              events.push({type:'vanish',from,to:{x:s.x,z:s.z}});
              w.unseen=0;w.cool=VANISH_COOL;this.vanishCount++;
            }else w.unseen=0;
          }
        }else w.unseen=0;
      }
    }
    return events;
  }
}
