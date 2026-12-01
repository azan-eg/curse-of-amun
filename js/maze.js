// CURSE OF AMUN - maze generation (pure logic, no rendering)
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// grid is (2n+1)x(2n+1), 1 = wall, 0 = open. Cells are at odd indices.
export function generate(n,seed){
  const rng=mulberry32(seed),size=2*n+1,grid=new Uint8Array(size*size).fill(1);
  const at=(x,z)=>z*size+x;const stack=[[1,1]];grid[at(1,1)]=0;
  const dirs=[[2,0],[-2,0],[0,2],[0,-2]];
  while(stack.length){
    const [x,z]=stack[stack.length-1];
    const opts=dirs.map(d=>[x+d[0],z+d[1],d]).filter(o=>o[0]>0&&o[1]>0&&o[0]<size-1&&o[1]<size-1&&grid[at(o[0],o[1])]===1);
    if(!opts.length){stack.pop();continue}
    const [nx,nz,d]=opts[Math.floor(rng()*opts.length)];
    grid[at(x+d[0]/2,z+d[1]/2)]=0;grid[at(nx,nz)]=0;stack.push([nx,nz]);
  }
  // knock out a few walls so there are loops (still solvable)
  for(let i=0;i<Math.floor(n*n*0.06);i++){
    const x=1+Math.floor(rng()*(size-2)),z=1+Math.floor(rng()*(size-2));
    if(grid[at(x,z)]===1&&((x%2===1)!==(z%2===1))&&x>0&&z>0&&x<size-1&&z<size-1)grid[at(x,z)]=0;
  }
  return {grid,size,n,start:[1,1],exit:[size-2,size-2],seed};
}
// BFS shortest path from start to exit; returns array of [x,z] cells or null
export function solve(maze,from=maze.start,to=maze.exit){
  const {grid,size}=maze;const prev=new Int32Array(size*size).fill(-1);const q=[from[1]*size+from[0]];prev[q[0]]=-2;
  for(let i=0;i<q.length;i++){const c=q[i];if(c===to[1]*size+to[0])break;const x=c%size,z=(c-x)/size;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=size||nz>=size)continue;const k=nz*size+nx;if(grid[k]||prev[k]!==-1)continue;prev[k]=c;q.push(k)}}
  if(prev[to[1]*size+to[0]]===-1)return null;
  const path=[];for(let c=to[1]*size+to[0];c>=0;c=prev[c]){path.push([c%size,(c-c%size)/size]);if(prev[c]===-2)break}
  return path.reverse();
}
