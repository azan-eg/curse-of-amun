// CURSE OF AMUN - grid line of sight (DDA); walls block. No renderer deps, safe for node tests.
import {CELL} from './player.js';
export function lineOfSight(maze,x0,z0,x1,z1){
  const {grid,size}=maze;const dx=x1-x0,dz=z1-z0;const d=Math.hypot(dx,dz);const steps=Math.ceil(d/(CELL/4));
  for(let i=1;i<steps;i++){const x=x0+dx*i/steps,z=z0+dz*i/steps;const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
    if(cx<0||cz<0||cx>=size||cz>=size||grid[cz*size+cx])return false}
  return true;
}

// BFS path between cells -> list of world waypoints (cell centers)
export function findPath(maze,from,to){
  const {grid,size}=maze;const s=from[1]*size+from[0],e=to[1]*size+to[0];
  if(grid[s]||grid[e])return null;
  const prev=new Int32Array(size*size).fill(-2);prev[s]=-1;const q=[s];
  for(let i=0;i<q.length;i++){const c=q[i];if(c===e)break;const x=c%size,z=(c-x)/size;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;if(grid[k]||prev[k]!==-2)continue;prev[k]=c;q.push(k)}}
  if(prev[e]===-2)return null;
  const cells=[];for(let c=e;c!==-1;c=prev[c])cells.push(c);cells.reverse();
  return cells.map(c=>[(c%size+.5)*CELL,(Math.floor(c/size)+.5)*CELL]);
}
