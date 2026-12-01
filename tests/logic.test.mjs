import {generate,solve,mulberry32} from '../js/maze.js';
import {Player,blocked,CELL,RADIUS} from '../js/player.js';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
let solved=0,total=0;
for(const n of [5,7,9,11,13]){for(let seed=1;seed<=60;seed++){total++;const m=generate(n,seed);const p=solve(m);if(p&&p.length>1)solved++;else ok(false,`unsolvable n=${n} seed=${seed}`);
  ok(m.grid[m.start[1]*m.size+m.start[0]]===0&&m.grid[m.exit[1]*m.size+m.exit[0]]===0,'start/exit open');
  ok(p&&p.every(([x,z])=>m.grid[z*m.size+x]===0),'path only through open cells')}}
console.log(`maze solvable: ${solved}/${total}`);
// collision fuzz: random inputs incl. running into walls, big frame times; player must never be inside a wall
let steps=0,inside=0,escaped=0;
for(let seed=1;seed<=30;seed++){const m=generate(9,seed);m.obstacles=[];{const r2=mulberry32(seed);for(let i=0;i<20;i++){const x=(1+r2()*(m.size-2))*CELL,z=(1+r2()*(m.size-2))*CELL;if(!blocked(m,x,z,.8)&&Math.hypot(x-4.5,z-4.5)>2)m.obstacles.push({x,z,r:.3})}}const pl=new Player(m);const rng=mulberry32(seed*77);
  let mx=0,mz=1,t=0;
  for(let i=0;i<4000;i++){ if(i%25===0){mx=rng()*2-1;mz=rng()*2-1}
    pl.update(i%97===0?0.2:1/60,{mx,mz,run:rng()<.7,dyaw:(rng()-.5)*.2,dpitch:(rng()-.5)*.1});steps++;
    if(blocked(m,pl.x,pl.z,RADIUS-1e-6))inside++;
    if(pl.x<0||pl.z<0||pl.x>m.size*CELL||pl.z>m.size*CELL)escaped++;
    if(pl.y<1.65-1e-6)ok(false,'fell under floor')}}
console.log(`collision fuzz: ${steps} steps, inside-wall=${inside}, left-maze=${escaped}`);
ok(inside===0&&escaped===0,'collision');
// walk the solved path with the real Player (steer by input only) and reach the exit
let reached=0,runs=0;
for(const n of [7,11]){for(let seed=1;seed<=10;seed++){runs++;const m=generate(n,seed),path=solve(m),pl=new Player(m);let idx=1,t=0;
  while(idx<path.length&&t<600){const tx=(path[idx][0]+.5)*CELL,tz=(path[idx][1]+.5)*CELL;
    const want=Math.atan2(-(tx-pl.x),-(tz-pl.z));let d=want-pl.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));
    pl.update(1/60,{mx:0,mz:1,run:true,dyaw:Math.max(-.2,Math.min(.2,d))});t+=1/60;
    if(Math.hypot(tx-pl.x,tz-pl.z)<.7)idx++}
  if(idx>=path.length)reached++;else console.log('stuck',n,seed,idx,path.length)}}
console.log(`path walk by real player: reached exit ${reached}/${runs}`);ok(reached===runs,'walk');
console.log(fails?`FAILED ${fails}`:'ALL PASS');process.exit(fails?1:0);
