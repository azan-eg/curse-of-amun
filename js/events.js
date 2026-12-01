// CURSE OF AMUN - stage 3c: dynamic horror events (whispers, falling stones, distant door slams, torch flicker).
// Pure logic module: the game loop feeds it time + tension, it returns events for main.js to render
// as positional sound, camera shake and torch flicker. No three.js import, so node tests can drive it.
import {mulberry32} from './maze.js';
const TYPES=['whisper','stone','door','flicker'];
const W={whisper:.42,stone:.22,door:.18,flicker:.18};
const MIN_GAP=5; // seconds between events, whatever the tension
export class HorrorEvents{
  constructor(seed=1){this.rnd=mulberry32(seed*131+17);this.t=0;this.lastGap=MIN_GAP;this.lastType='';
    this.next=this._delay(0);this.stats={whisper:0,stone:0,door:0,flicker:0}}
  // tension 0..1: rises when the key is taken, time runs low, or the Guardian is near / chasing
  static tension(ctx){let t=0;if(ctx.haveKey)t+=.25;
    if(ctx.fullTime>0)t+=.35*(1-Math.max(0,ctx.timeLeft)/ctx.fullTime);
    if(ctx.chase)t+=.4;else if(ctx.mummyDist<8)t+=.2;return Math.min(1,t)}
  _delay(tension){let d=16+this.rnd()*22;d*=1-.45*tension;return Math.max(8,d)}
  _pick(){const r=this.rnd();let acc=0;for(const k of TYPES){acc+=W[k];if(r<=acc)return k}return 'whisper'}
  _make(type,tension){
    const e={type,tension};
    if(type==='whisper'){e.variant=1+Math.floor(this.rnd()*3);e.pan=this.rnd()*1.6-.8;e.vol=.35+this.rnd()*.25;e.rate=.9+this.rnd()*.2}
    else if(type==='stone'){e.vol=.5+this.rnd()*.3;e.rate=.85+this.rnd()*.3;e.shake=.3+this.rnd()*.25;e.flicker=.4+this.rnd()*.5}
    else if(type==='door'){e.vol=.3+this.rnd()*.2;e.rate=.7+this.rnd()*.25;e.shake=.1+this.rnd()*.1}
    else{e.dur=.8+this.rnd()*.8;e.depth=.3+this.rnd()*.3}
    return e}
  update(dt,ctx){
    this.t+=dt;this.lastGap+=dt;const out=[];
    if(this.t>=this.next&&this.lastGap>=MIN_GAP){
      const tension=HorrorEvents.tension(ctx);let type=this._pick();
      for(let i=0;i<4&&type===this.lastType;i++)type=this._pick(); // never the same event twice in a row
      if(type===this.lastType)type=TYPES.find(k=>k!==this.lastType);
      this.lastType=type;this.lastGap=0;this.next=this.t+this._delay(tension);
      const e=this._make(type,tension);this.stats[type]++;out.push(e)}
    return out}
  force(type){const e=this._make(type,HorrorEvents.tension({}));this.stats[type]++;return e}
}
