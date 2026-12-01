// stage 3c logic tests: HorrorEvents timing, bounds, tension scaling, determinism. No browser needed.
import {HorrorEvents} from '../js/events.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const calm={haveKey:false,timeLeft:300,fullTime:300,chase:false,mummyDist:99};
// 1. events fire in a 10-minute calm run, first one not too early, gaps respected
{const h=new HorrorEvents(5);let t=0,fired=[];while(t<600){const evs=h.update(1/30,calm);for(const e of evs)fired.push({...e,at:t});t+=1/30}
  ok(fired.length>5,`calm 600s fires events (got ${fired.length})`);
  ok(fired[0].at>=15,`first event not before 15s (got ${fired[0].at.toFixed(1)})`);
  for(let i=1;i<fired.length;i++)ok(fired[i].at-fired[i-1].at>=4.9,'min gap respected');
  for(const e of fired){ok(['whisper','stone','door','flicker'].includes(e.type),'valid type');
    if(e.type==='whisper'){ok(e.variant>=1&&e.variant<=3,'whisper variant');ok(e.pan>=-1&&e.pan<=1,'pan bounds');ok(e.vol>=.3&&e.vol<=.65,'whisper vol');ok(e.rate>=.85&&e.rate<=1.15,'whisper rate')}
    if(e.type==='flicker'){ok(e.dur>=.7&&e.dur<=1.7,'flicker dur');ok(e.depth>=.25&&e.depth<=.65,'flicker depth')}
    if(e.type==='stone')ok(e.shake>=.25,'stone shake')}}
// 2. never the same type twice in a row
{const h=new HorrorEvents(9);let t=0,prev='',same=0;while(t<1200){for(const e of h.update(1/30,calm)){if(e.type===prev)same++;prev=e.type}t+=1/30}
  ok(same===0,'no immediate repeat')}
// 3. tension raises frequency
{const hot={haveKey:true,timeLeft:30,fullTime:300,chase:true,mummyDist:3};
  const a=new HorrorEvents(21),b=new HorrorEvents(21);let na=0,nb=0;let t=0;
  while(t<600){na+=a.update(1/30,calm).length;nb+=b.update(1/30,hot).length;t+=1/30}
  ok(nb>na,`tension raises frequency (calm ${na} vs hot ${nb})`)}
// 4. determinism
{const a=new HorrorEvents(33),b=new HorrorEvents(33);let t=0,eq=true;
  while(t<300){const ea=a.update(1/30,calm),eb=b.update(1/30,calm);
    if(JSON.stringify(ea)!==JSON.stringify(eb))eq=false;t+=1/30}
  ok(eq,'deterministic per seed')}
// 5. force() returns a valid event of the asked type
{const h=new HorrorEvents(1);for(const ty of ['whisper','stone','door','flicker']){const e=h.force(ty);ok(e&&e.type===ty,'force '+ty)}}
// 6. tension function bounds
{ok(HorrorEvents.tension({})===0,'empty ctx zero tension');
  ok(HorrorEvents.tension({haveKey:true,timeLeft:0,fullTime:300,chase:true,mummyDist:1})===1,'max tension clamps to 1')}
console.log(fails?`FAILED ${fails}`:'events logic: ALL PASS');process.exit(fails?1:0);
