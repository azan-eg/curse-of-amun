// CURSE OF AMUN - input: keyboard + mouse (pointer lock) + touch (direction buttons, look drag, buttons)
export class Controls{
  constructor(canvas,ui){
    this.canvas=canvas;this.keys=new Set();this.dyaw=0;this.dpitch=0;this.runTog=false;this.lookId=null;this.lookLast=null;
    this.enabled=false;this.onTorch=()=>{};this.onPause=()=>{};this.onInteract=()=>{};this.locked=false;this.sens=1;
    this.pad={u:0,d:0,l:0,r:0};
    const look=ui.look;
    addEventListener('keydown',e=>{if(!this.enabled)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE'].includes(e.code))e.preventDefault();
      if(e.repeat)return;this.keys.add(e.code);if(e.code==='KeyF')this.onTorch();if(e.code==='KeyE')this.onInteract();if(e.code==='Escape'||e.code==='KeyP')this.onPause()});
    addEventListener('keyup',e=>this.keys.delete(e.code));
    addEventListener('blur',()=>this.keys.clear());
    // mouse look with pointer lock (Esc releases it and opens the pause menu)
    canvas.addEventListener('click',()=>{if(this.enabled&&!this.locked&&matchMedia('(pointer:fine)').matches&&canvas.requestPointerLock)canvas.requestPointerLock()});
    document.addEventListener('pointerlockchange',()=>{this.locked=document.pointerLockElement===canvas;if(!this.locked&&this.enabled&&matchMedia('(pointer:fine)').matches)this.onPause()});
    document.addEventListener('mousemove',e=>{if(this.locked&&this.enabled){this.dyaw-=e.movementX*0.0022*this.sens;this.dpitch-=e.movementY*0.0022*this.sens}});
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
    // safety nets: a lost capture or a backgrounded app must never leave a direction held
    const allReset=()=>{this.lookId=null;if(this._dpadReset)this._dpadReset.forEach(f=>f())};
    addEventListener('blur',allReset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)allReset()});
    // drag to look (anywhere on screen; buttons and the d-pad sit above and keep their own touches)
    look.addEventListener('pointerdown',e=>{if(!this.enabled||this.lookId!==null)return;this.lookId=e.pointerId;try{look.setPointerCapture(e.pointerId)}catch(_){ }this.lookLast=[e.clientX,e.clientY]});
    look.addEventListener('pointermove',e=>{if(e.pointerId!==this.lookId)return;if(!this.enabled){this.lookId=null;return}this.dyaw-=(e.clientX-this.lookLast[0])*0.0055*this.sens;this.dpitch-=(e.clientY-this.lookLast[1])*0.0055*this.sens;this.lookLast=[e.clientX,e.clientY]});
    const lend=e=>{if(e.pointerId===this.lookId)this.lookId=null};look.addEventListener('pointerup',lend);look.addEventListener('pointercancel',lend);
    // buttons: run is a tap-toggle
    ui.run.addEventListener('pointerdown',e=>{this.runTog=!this.runTog;ui.run.classList.toggle('on',this.runTog);e.preventDefault()});
    ui.torch.addEventListener('click',()=>this.onTorch());ui.pause.addEventListener('click',()=>this.onPause());
    ui.act.addEventListener('click',()=>this.onInteract());
  }
  sample(){
    const k=this.keys;let mx=(this.pad.r?1:0)-(this.pad.l?1:0),mz=(this.pad.u?1:0)-(this.pad.d?1:0);
    if(k.has('KeyW')||k.has('ArrowUp'))mz+=1;if(k.has('KeyS')||k.has('ArrowDown'))mz-=1;if(k.has('KeyD'))mx+=1;if(k.has('KeyA'))mx-=1;
    let dyaw=this.dyaw,dpitch=this.dpitch;if(k.has('ArrowLeft'))dyaw+=0.04;if(k.has('ArrowRight'))dyaw-=0.04;
    this.dyaw=0;this.dpitch=0;
    return{mx:Math.max(-1,Math.min(1,mx)),mz:Math.max(-1,Math.min(1,mz)),run:this.runTog||k.has('ShiftLeft')||k.has('ShiftRight'),dyaw,dpitch};
  }
}
