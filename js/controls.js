// CURSE OF AMUN - input: keyboard + mouse (pointer lock) + touch (floating joystick, look drag, buttons)
const DZ=0.16; // radial dead zone so a resting thumb does not drift
export class Controls{
  constructor(canvas,ui){
    this.canvas=canvas;this.keys=new Set();this.dyaw=0;this.dpitch=0;this.runTog=false;this.joy={x:0,y:0,m:0,id:null};this.lookId=null;this.lookLast=null;
    this.enabled=false;this.onTorch=()=>{};this.onPause=()=>{};this.onInteract=()=>{};this.locked=false;this.sens=1;
    const stick=ui.stick,knob=ui.knob,look=ui.look,zone=ui.zone;
    addEventListener('keydown',e=>{if(!this.enabled)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE'].includes(e.code))e.preventDefault();
      if(e.repeat)return;this.keys.add(e.code);if(e.code==='KeyF')this.onTorch();if(e.code==='KeyE')this.onInteract();if(e.code==='Escape'||e.code==='KeyP')this.onPause()});
    addEventListener('keyup',e=>this.keys.delete(e.code));
    addEventListener('blur',()=>this.keys.clear());
    // mouse look with pointer lock (Esc releases it and opens the pause menu)
    canvas.addEventListener('click',()=>{if(this.enabled&&!this.locked&&matchMedia('(pointer:fine)').matches&&canvas.requestPointerLock)canvas.requestPointerLock()});
    document.addEventListener('pointerlockchange',()=>{this.locked=document.pointerLockElement===canvas;if(!this.locked&&this.enabled&&matchMedia('(pointer:fine)').matches)this.onPause()});
    document.addEventListener('mousemove',e=>{if(this.locked&&this.enabled){this.dyaw-=e.movementX*0.0022*this.sens;this.dpitch-=e.movementY*0.0022*this.sens}});
    // floating virtual joystick: the stick appears where the left thumb lands
    const R=44;
    const upd=(e)=>{const r=stick.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const l=Math.hypot(dx,dy);if(l>R){dx=dx/l*R;dy=dy/l*R}
      let jx=dx/R,jy=-dy/R;let m=Math.hypot(jx,jy);
      if(m<DZ){jx=0;jy=0;m=0}else if(m>0){const k=(m-DZ)/(1-DZ)/m;jx*=k;jy*=k;m=(m-DZ)/(1-DZ)}
      this.joy.x=jx;this.joy.y=jy;this.joy.m=m;knob.style.transform=`translate(${dx}px,${dy}px)`};
    const place=e=>{const w=stick.offsetWidth,h=stick.offsetHeight;let x=e.clientX-w/2,y=e.clientY-h/2;
      x=Math.max(6,Math.min(innerWidth*.42-w-6,x));y=Math.max(76,Math.min(innerHeight-h-10,y));
      stick.style.left=x+'px';stick.style.top=y+'px';stick.style.right='auto';stick.style.bottom='auto'};
    zone.addEventListener('pointerdown',e=>{if(this.joy.id!==null)return;this.joy.id=e.pointerId;zone.setPointerCapture(e.pointerId);place(e);upd(e)});
    zone.addEventListener('pointermove',e=>{if(e.pointerId===this.joy.id)upd(e)});
    const end=e=>{if(e.pointerId===this.joy.id){this.joy={x:0,y:0,m:0,id:null};knob.style.transform='translate(0,0)'}};
    zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
    // drag to look (right side)
    look.addEventListener('pointerdown',e=>{if(this.lookId!==null)return;this.lookId=e.pointerId;look.setPointerCapture(e.pointerId);this.lookLast=[e.clientX,e.clientY]});
    look.addEventListener('pointermove',e=>{if(e.pointerId!==this.lookId)return;this.dyaw-=(e.clientX-this.lookLast[0])*0.0055*this.sens;this.dpitch-=(e.clientY-this.lookLast[1])*0.0055*this.sens;this.lookLast=[e.clientX,e.clientY]});
    const lend=e=>{if(e.pointerId===this.lookId)this.lookId=null};look.addEventListener('pointerup',lend);look.addEventListener('pointercancel',lend);
    // buttons: run is a tap-toggle; pushing the stick to the rim also runs (see sample)
    ui.run.addEventListener('pointerdown',e=>{this.runTog=!this.runTog;ui.run.classList.toggle('on',this.runTog);e.preventDefault()});
    ui.torch.addEventListener('click',()=>this.onTorch());ui.pause.addEventListener('click',()=>this.onPause());
    ui.act.addEventListener('click',()=>this.onInteract());
  }
  sample(){
    const k=this.keys;let mx=this.joy.x,mz=this.joy.y;
    if(k.has('KeyW')||k.has('ArrowUp'))mz+=1;if(k.has('KeyS')||k.has('ArrowDown'))mz-=1;if(k.has('KeyD'))mx+=1;if(k.has('KeyA'))mx-=1;
    let dyaw=this.dyaw,dpitch=this.dpitch;if(k.has('ArrowLeft'))dyaw+=0.04;if(k.has('ArrowRight'))dyaw-=0.04;
    this.dyaw=0;this.dpitch=0;
    return{mx:Math.max(-1,Math.min(1,mx)),mz:Math.max(-1,Math.min(1,mz)),run:this.runTog||this.joy.m>0.92||k.has('ShiftLeft')||k.has('ShiftRight'),dyaw,dpitch};
  }
}
