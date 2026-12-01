// CURSE OF AMUN - player movement and wall collision (pure logic)
export const CELL=3, EYE=1.65, RADIUS=0.32, WALK=3.0, RUN=5.2, GRAVITY=22;
export function blocked(maze,x,z,r=RADIUS){
  const {grid,size}=maze;const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
  for(let iz=cz-1;iz<=cz+1;iz++)for(let ix=cx-1;ix<=cx+1;ix++){
    const wall=(ix<0||iz<0||ix>=size||iz>=size)?1:grid[iz*size+ix];if(!wall)continue;
    const minX=ix*CELL,maxX=minX+CELL,minZ=iz*CELL,maxZ=minZ+CELL;
    const px=Math.max(minX,Math.min(x,maxX)),pz=Math.max(minZ,Math.min(z,maxZ));
    if((x-px)**2+(z-pz)**2<r*r)return true;
  }
  if(maze.obstacles)for(const o of maze.obstacles){if((x-o.x)**2+(z-o.z)**2<(o.r+r)**2)return true}
  return false;
}
export class Player{
  constructor(maze){this.maze=maze;this.reset()}
  reset(){const [sx,sz]=this.maze.start;this.x=(sx+.5)*CELL;this.z=(sz+.5)*CELL;this.y=EYE;this.vy=0;this.yaw=0;this.pitch=0;this.bob=0;this.speed=0;this.stepped=false}
  // input: {mx,mz in -1..1 (mz forward), run, dyaw, dpitch}
  update(dt,inp){
    dt=Math.min(dt,0.05);
    this.yaw+=inp.dyaw||0;this.pitch=Math.max(-1.2,Math.min(1.2,this.pitch+(inp.dpitch||0)));
    let mx=inp.mx||0,mz=inp.mz||0;const len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len}
    const sp=(inp.run?RUN:WALK)*Math.min(1,len);
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    // yaw 0 faces -Z
    const vx=(mx*c+mz*-s)*sp,vz=(mx*s+mz*-c)*sp;
    // axis-separated sliding collision, sub-stepped so fast frames cannot tunnel
    const steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/0.1));
    for(let i=0;i<steps;i++){const dx=vx*dt/steps,dz=vz*dt/steps;
      if(!blocked(this.maze,this.x+dx,this.z))this.x+=dx;
      if(!blocked(this.maze,this.x,this.z+dz))this.z+=dz}
    // gravity keeps the eye on the floor (no floating, no falling through)
    this.vy-=GRAVITY*dt;this.y+=this.vy*dt;if(this.y<=EYE){this.y=EYE;this.vy=0}
    this.speed=sp;this.bob+=sp*dt*(inp.run?2.3:2.1);
  }
}
