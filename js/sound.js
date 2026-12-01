// CURSE OF AMUN - sound manager. WebAudio, lazy-loaded MP3s (Pixabay Content License, see ASSET_CREDITS.md).
// Sounds only start after the user's first gesture (game start), per browser autoplay rules.
const FILES={wind:'wind_cave',wind2:'wind_cemetery',steps:'footsteps',stone:'falling_stone',door:'tomb_door',
  whisper1:'whisper_creepy',whisper2:'whisper_ghost1',whisper3:'whisper_ghost2',
  roar:'monster_roar',growl:'monster_growl',roar2:'monster_roar_reverb'};
export class Sound{
  constructor(){this.ctx=null;this.buffers={};this.loops={};this.enabled=true;this.master=null}
  init(){if(this.ctx)return;const C=window.AudioContext||window.webkitAudioContext;if(!C){this.enabled=false;return}
    this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.8;this.master.connect(this.ctx.destination)}
  resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()}
  async load(name){if(!this.ctx||this.buffers[name]!==undefined)return this.buffers[name];
    try{const r=await fetch('assets/sounds/'+FILES[name]+'.mp3');if(!r.ok)throw 0;
      this.buffers[name]=await this.ctx.decodeAudioData(await r.arrayBuffer())}catch(e){this.buffers[name]=null}
    return this.buffers[name]}
  async play(name,vol=1,rate=1,pan=0){if(!this.ctx)return;const b=await this.load(name);if(!b)return;
    const s=this.ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;
    const g=this.ctx.createGain();g.gain.value=vol;s.connect(g);
    if(pan&&this.ctx.createStereoPanner){const p=this.ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(this.master)}
    else g.connect(this.master);s.start()}
  async loop(name,vol=.3){if(!this.ctx||this.loops[name])return;const b=await this.load(name);if(!b)return;
    const s=this.ctx.createBufferSource();s.buffer=b;s.loop=true;
    const g=this.ctx.createGain();g.gain.value=vol;s.connect(g);g.connect(this.master);s.start();
    this.loops[name]={src:s,gain:g}}
  setLoopVol(name,v){if(this.loops[name])this.loops[name].gain.gain.value=v}
  stopAll(){for(const k in this.loops){try{this.loops[k].src.stop()}catch(e){}delete this.loops[k]}}
}
