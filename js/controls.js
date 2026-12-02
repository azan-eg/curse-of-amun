// CURSE OF AMUN - input: keyboard + mouse (pointer lock) + touch (FIXED joystick OR direction buttons, look drag, buttons)
const DZ=0.10; // radial dead zone so a resting thumb does not drift
export class Controls{
  constructor(canvas,ui){
    this.canvas=canvas;this.keys=new Set();this.dyaw=0;this.dpitch=0;this.runTog=false;this.joy={x:0,y:0,m:0,id:null};this.lookId=null;this.lookLast=null;
    this.enabled=false;this.onTorch=()=>{};this.onPause=()=>{};this.onInteract=()=>{};this.locked=false;this.sens=1;
    this.mode='joy';this.pad={u:0,d:0,l:0,r:0};
    const stick=ui.stick,knob=ui.knob,look=ui.look,zone=ui.zone;
    addEventListener('keydown',e=>{if(!this.enabled)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE'].includes(e.code))e.preventDefault();
      if(e.repeat)return;this.keys.add(e.code);if(e.code==='KeyF')this.onTorch();if(e.code==='KeyE')this.onInteract();if(e.code==='Escape'||e.code==='KeyP')this.onPause()});
    addEventListener('keyup',e=>this.keys.delete(e.code));
    addEventListener('blur',()=>this.keys.clear());
    // mouse look with pointer lock (Esc releases it and opens the pause menu)
    canvas.addEventListener('click',()=>{if(this.enabled&&!this.locked&&matchMedia('(pointer:fine)').matches&&canvas.requestPointerLock)canvas.requestPointerLock()});
    document.addEventListener('pointerlockchange',()=>{this.locked=document.pointerLockElement===canvas;if(!this.locked&&this.enabled&&matchMedia('(pointer:fine)').matches)this.onPause()});
    document.addEventListener('mousemove',e=>{if(this.locked&&this.enabled){this.dyaw-=e.movementX*0.0022*this.sens;this.dpitch-=e.movementY*0.0022*this.sens}});
    // fixed virtual joystick: the base stays in its spot (CSS); the thumb steers from its center
    const R=49; // inner radius of the 150px base with a 52px knob: the knob never crosses the ring
    let cx=0,cy=0; // cached base center (the base is fixed; measure on engage and on resize, not per move)
    const meas=()=>{const r=stick.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2};
    addEventListener('resize',()=>{if(this.joy.id!==null)meas()});
    const jreset=()=>{this.joy={x:0,y:0,m:0,id:null};knob.style.transform='translate(0,0)'};
    const upd=(e)=>{let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy);if(l>R){dx=dx/l*R;dy=dy/l*R}
      let jx=dx/R,jy=-dy/R;let m=Math.hypot(jx,jy);
      if(m<DZ){jx=0;jy=0;m=0}else{const k=((m-DZ)/(1-DZ))**0.8/Math.max(m,1e-6);jx*=k;jy*=k;m=((m-DZ)/(1-DZ))**0.8}
      this.joy.x=jx;this.joy.y=jy;this.joy.m=m;knob.style.transform=`translate(${dx}px,${dy}px)`};
    zone.addEventListener('pointerdown',e=>{if(!this.enabled||this.mode!=='joy'||this.joy.id!==null)return;this.joy.id=e.pointerId;try{zone.setPointerCapture(e.pointerId)}catch(_){ }meas();upd(e)});
    zone.addEventListener('pointermove',e=>{if(e.pointerId!==this.joy.id)return;if(!this.enabled){jreset();return}upd(e)});
    const end=e=>{if(e.pointerId===this.joy.id)jreset()};
    zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
    // safety nets: a lost capture or a backgrounded app must never leave the stick engaged
    addEventListener('pointerup',end);addEventListener('pointercancel',end);
    const allReset=()=>{jreset();this.lookId=null;if(this._dpadReset)this._dpadReset.forEach(f=>f())};
    addEventListener('blur',allReset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)allReset()});
    // direction buttons (d-pad): press-and-hold, diagonals by holding two
    if(ui.dpad)for(const[k,el]of Object.entries(ui.dpad)){
      let pid=null; // the pointer holding this button; a press holds until THAT pointer lifts
      const on=e=>{if(!this.enabled||pid!==null)return;pid=e.pointerId;this.pad[k]=1;el.classList.add('on');try{el.setPointerCapture(e.pointerId)}catch(_){ }e.preventDefault()};
      // no pointerleave release: with capture a thumb sliding off the button keeps the direction until it lifts
      const off=e=>{if(e.pointerId!==undefined&&pid!==e.pointerId)return;pid=null;this.pad[k]=0;el.classList.remove('on');if(e.cancelable)e.preventDefault()};
      el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);
      addEventListener('pointerup',off);addEventListener('pointercancel',off);
      this._dpadReset=(this._dpadReset||[]).concat(()=>{pid=null;this.pad[k]=0;el.classList.remove('on')});
    }
    // drag to look (right side)
    look.addEventListener('pointerdown',e=>{if(!this.enabled||this.lookId!==null)return;this.lookId=e.pointerId;try{look.setPointerCapture(e.pointerId)}catch(_){ }this.lookLast=[e.clientX,e.clientY]});
    look.addEventListener('pointermove',e=>{if(e.pointerId!==this.lookId)return;if(!this.enabled){this.lookId=null;return}this.dyaw-=(e.clientX-this.lookLast[0])*0.0055*this.sens;this.dpitch-=(e.clientY-this.lookLast[1])*0.0055*this.sens;this.lookLast=[e.clientX,e.clientY]});
    const lend=e=>{if(e.pointerId===this.lookId)this.lookId=null};look.addEventListener('pointerup',lend);look.addEventListener('pointercancel',lend);
    // buttons: run is a tap-toggle; pushing the stick to the rim also runs (see sample)
    ui.run.addEventListener('pointerdown',e=>{this.runTog=!this.runTog;ui.run.classList.toggle('on',this.runTog);e.preventDefault()});
    ui.torch.addEventListener('click',()=>this.onTorch());ui.pause.addEventListener('click',()=>this.onPause());
    ui.act.addEventListener('click',()=>this.onInteract());
  }
  setMode(m){this.mode=m;if(m!=='joy'){this.joy={x:0,y:0,m:0,id:null}}else{this.pad={u:0,d:0,l:0,r:0}}}
  sample(){
    const k=this.keys;let mx=this.joy.x,mz=this.joy.y;
    if(this.mode==='pad'){mx=(this.pad.r?1:0)-(this.pad.l?1:0);mz=(this.pad.u?1:0)-(this.pad.d?1:0)}
    if(k.has('KeyW')||k.has('ArrowUp'))mz+=1;if(k.has('KeyS')||k.has('ArrowDown'))mz-=1;if(k.has('KeyD'))mx+=1;if(k.has('KeyA'))mx-=1;
    let dyaw=this.dyaw,dpitch=this.dpitch;if(k.has('ArrowLeft'))dyaw+=0.04;if(k.has('ArrowRight'))dyaw-=0.04;
    this.dyaw=0;this.dpitch=0;
    return{mx:Math.max(-1,Math.min(1,mx)),mz:Math.max(-1,Math.min(1,mz)),run:this.runTog||(this.mode==='joy'&&this.joy.m>0.92)||k.has('ShiftLeft')||k.has('ShiftRight'),dyaw,dpitch};
  }
}
