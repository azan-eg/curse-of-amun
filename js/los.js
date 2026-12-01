// CURSE OF AMUN - grid line of sight (DDA); walls block. No renderer deps, safe for node tests.
import {CELL} from './player.js';
export function lineOfSight(maze,x0,z0,x1,z1){
  const {grid,size}=maze;const dx=x1-x0,dz=z1-z0;const d=Math.hypot(dx,dz);const steps=Math.ceil(d/(CELL/4));
  for(let i=1;i<steps;i++){const x=x0+dx*i/steps,z=z0+dz*i/steps;const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
    if(cx<0||cz<0||cx>=size||cz>=size||grid[cz*size+cx])return false}
  return true;
}
