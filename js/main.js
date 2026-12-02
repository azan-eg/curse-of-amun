// CURSE OF AMUN - Stage 1: pyramid world, first-person camera, movement, controls, collision
import * as THREE from 'three';
import {generate,solve} from './maze.js';
import {Player,CELL,EYE,blocked} from './player.js';
import {buildWorld,WALL_H} from './world.js';
import {Controls} from './controls.js';
import {makeHand,makeDust} from './hand.js';
import {STR} from './i18n.js';
import {loadModels} from './models.js';
import {Drips,Bats} from './env.js';
import {Items} from './items.js';
import {Traps} from './traps.js';
import {Puzzle,DiscPuzzle,pickPuzzleCells} from './puzzle.js';
import {Inventory} from './inventory.js';
import {Mummy} from './mummy.js';
import {Sound} from './sound.js';
import {HorrorEvents} from './events.js';
import {Watchers} from './watchers.js';
import {Stalker} from './stalker.js';
import {Explore,NOTES_AR,NOTES_EN} from './explore.js';
import {saveGame,loadSave,clearSave,restoreExplore,exploreStats} from './save.js';
import {place} from './models.js';
const $=id=>document.getElementById(id);
const qs=new URLSearchParams(location.search);
let lang=localStorage.getItem('coa_lang')||'ar';
const PRESETS={low:{pr:.8,dust:70,fx:false,shadow:false},med:{pr:1,dust:150,fx:true,shadow:false},high:{pr:1.35,dust:230,fx:true,shadow:true}};
let quality=qs.get('q')||localStorage.getItem('coa_q')||'med';if(!PRESETS[quality])quality='med';
// AA stays off on Low to protect fps on mid phones (parent directive).
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:quality!=='low',alpha:false,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.02;
renderer.setClearColor(0x080604,1);let pixelRatio=Math.min(devicePixelRatio||1,PRESETS[quality].pr);if(qs.get('pr'))pixelRatio=+qs.get('pr');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x080604);
scene.fog=new THREE.FogExp2(0x100b08,.062);
// Warm bounce light and a faint cool fill keep dark stone readable without flattening the torch-lit mood.
scene.add(new THREE.HemisphereLight(0xb9a58a,0x21170f,.62));
scene.add(new THREE.AmbientLight(0x665548,.22));
function models0(){return window.__models||null}
const camera=new THREE.PerspectiveCamera(70,1,.05,60);camera.rotation.order='YXZ';scene.add(camera);
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);camera.aspect=w/h;
  // keep a wide enough horizontal view in portrait so the torch hand stays on screen
  const hf=Math.tan(THREE.MathUtils.degToRad(35));camera.fov=Math.min(88,THREE.MathUtils.radToDeg(2*Math.atan(hf/Math.min(1.2,camera.aspect))));camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const nearL=new THREE.PointLight(0xff9a48,14,9,1.6);scene.add(nearL);
const bats=new Bats(scene,6),drips=new Drips(scene,6);
const hand=makeHand(camera),dust=makeDust(scene);
function applyQuality(){const q=PRESETS[quality];pixelRatio=Math.min(devicePixelRatio||1,q.pr);dust.pts.geometry.setDrawRange(0,q.dust);if(world&&world.props){for(const o of [...world.props.vis.webs,...world.props.vis.shafts])o.visible=q.fx}hand.sparks.visible=hand.on&&q.fx;setShadows(q.shadow);bats.setVisible(q.fx);drips.setVisible(q.fx);resize();$('mQual').textContent=$('pQual').textContent=STR[lang].quality+': '+STR[lang]['q_'+quality]}
function setShadows(on){
  renderer.shadowMap.enabled=on;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  hand.light.castShadow=on;
  hand.light.shadow.mapSize.set(on?768:256,on?768:256);
  hand.light.shadow.camera.near=.1;
  hand.light.shadow.camera.far=12;
  hand.light.shadow.bias=-.00035;
  hand.light.shadow.normalBias=.025;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)}})}
function cycleQuality(){quality=quality==='low'?'med':quality==='med'?'high':'low';localStorage.setItem('coa_q',quality);applyQuality()}
const ui={stick:$('stick'),knob:$('knob'),look:$('look'),zone:$('moveZone'),run:$('btnRun'),torch:$('btnTorch'),pause:$('btnPause'),act:$('btnAct'),dpad:{u:document.querySelector('#dpad .du'),d:document.querySelector('#dpad .dd'),l:document.querySelector('#dpad .dl'),r:document.querySelector('#dpad .dr')}};
const controls=new Controls($('game'),ui);
// settings: look sensitivity + button size, persisted
let sensI=+(localStorage.getItem('coa_sens')??1),sizeI=+(localStorage.getItem('coa_size')??1),ctlI=+(localStorage.getItem('coa_ctl')??0),camI=+(localStorage.getItem('coa_cam')??0);
let explorer=null; // third-person player body (KayKit CC0 adventurer)
const SENS=[.65,1,1.45];
function makeExplorer(md){const s=1.72/Math.max(.1,md.size.y);const grp=place(md,s);grp.visible=false;scene.add(grp);
  const mixer=new THREE.AnimationMixer(grp.children[0]);
  const clip=n=>THREE.AnimationClip.findByName(md.anims,n);
  const acts={};for(const[n,c]of[['idle','Idle'],['walk','Walking_A'],['run','Running_A']]){const cl=clip(c);if(cl){acts[n]=mixer.clipAction(cl);acts[n].play();acts[n].weight=n==='idle'?1:0}}
  return{grp,mixer,acts}}
function applyCam(){const tp=camI===1;hand.root.visible=!tp&&state!=='intro';if(explorer)explorer.grp.visible=(tp&&state!=='menu')||state==='intro'}
function applySettings(){controls.sens=SENS[sensI];const hud=$('hud');hud.classList.toggle('sz-sm',sizeI===0);hud.classList.toggle('sz-lg',sizeI===2);
  hud.classList.toggle('ctl-pad',ctlI===1);controls.setMode(ctlI===1?'pad':'joy');applyCam();$('mDiff').textContent=STR[lang].diff+': '+STR[lang]['d_'+diffI];
  $('pSens').textContent=STR[lang].sens+': '+STR[lang]['s_'+sensI];$('pSize').textContent=STR[lang].bsize+': '+STR[lang]['z_'+sizeI];$('pCtl').textContent=STR[lang].ctl+': '+STR[lang]['c_'+(ctlI===1?'pad':'joy')];$('pCam').textContent=STR[lang].cam+': '+STR[lang]['v_'+(camI===1?'tp':'fp')];$('btnAct').textContent=STR[lang].act}
// minimap: explored cells reveal as you walk (fog of war)
const mapC=$('map'),mctx=mapC.getContext('2d');const seen=new Set();let mapT=0;
function revealMap(){if(!player||!maze)return;const cx=Math.floor(player.x/CELL),cz=Math.floor(player.z/CELL);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=cx+dx,z=cz+dz;if(x>=0&&z>=0&&x<maze.size&&z<maze.size)seen.add(z*maze.size+x)}}
function drawMap(){if(!maze||!player)return;const s=maze.size,k=mapC.width/s;mctx.clearRect(0,0,mapC.width,mapC.height);mctx.fillStyle='rgba(8,5,2,.4)';mctx.fillRect(0,0,mapC.width,mapC.height);
  for(const idx of seen){if(maze.grid[idx])continue;const x=idx%s,z=Math.floor(idx/s);mctx.fillStyle='rgba(214,174,94,.4)';mctx.fillRect(x*k+.5,z*k+.5,k-1,k-1)}
  const [ex,ez]=maze.exit;if(seen.has(ez*s+ex)){mctx.fillStyle='#e8c26a';mctx.fillRect(ex*k+1,ez*k+1,k-2,k-2)}
  const px=player.x/CELL*k,pz=player.z/CELL*k;mctx.fillStyle='#fff3d0';mctx.beginPath();mctx.arc(px,pz,2.6,0,7);mctx.fill();
  mctx.strokeStyle='#fff3d0';mctx.beginPath();mctx.moveTo(px,pz);mctx.lineTo(px-Math.sin(player.yaw)*6,pz-Math.cos(player.yaw)*6);mctx.stroke()}
let models,maze,world,player,state='menu',seed=+(qs.get('seed'))||Math.floor(Math.random()*1e6)+1,tPlay=0,size=+(qs.get('n'))||9,lastCan=false;
let items,traps,puzzle,hearts=3,timeLeft=300,coins=0,haveKey=false,invT=0,doorAnim=-1,doorBaseY=0,doorObst=null,flashT=0,toastTimer=null;
let fuel=100,fuelWarned=false,inv=new Inventory(),discs=null,shakeT=0,rumbleShown=false,mummy=null,anubisHitT=0;
let horror=null,fullTime=300,flickT=0,flickDur=1,flickDepth=0;
let watchers=null;
let stalker=null;
let explore=null,noteOpen=false,saveT=0;
// stage 10: levels, difficulty, run economy (coins + shop), intro sequence
let level=1,runSeed=seed,diffI=+(localStorage.getItem('coa_diff')??1),burnUpg=0,introT=-1,introGate=null,introYaw=0;
const DIFF=[{t:1.25,spd:.8,burn:.45},{t:1,spd:1,burn:.55},{t:.8,spd:1.25,burn:.7}];
const PRICES={oil:20,heal:30,upg:50};
const sound=new Sound();let stepAcc=0,prevMummyState='',lastPX=0,lastPZ=0;
const bestKey=()=>'coa_best_L'+level;
const fmtT=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function winExit(){state='win';controls.enabled=false;if(document.pointerLockElement)document.exitPointerLock();$('btnAct').classList.add('hidden');
  const LRI='\u2066',PDI='\u2069';
  const best=+(localStorage.getItem(bestKey())||0);let bestTxt='';
  if(!best||tPlay<best){localStorage.setItem(bestKey(),Math.floor(tPlay));bestTxt=' ('+LRI+STR[lang].best+'!'+PDI+')'}else bestTxt=' | '+STR[lang].best+': '+LRI+fmtT(best)+PDI;
  const deep=+(localStorage.getItem('coa_deepest')||0);if(level>deep)localStorage.setItem('coa_deepest',level);
  $('wTitle').textContent=STR[lang].lvlDone;$('wSub').textContent=STR[lang].level+' '+level;
  $('wNext').textContent=STR[lang].next;$('wShop').textContent=STR[lang].shop;
  $('wTime').textContent=`${STR[lang].time}: ${LRI}${fmtT(tPlay)}${PDI}${bestTxt} | ${STR[lang].loot}: ${LRI}${coins}${PDI}`;
  // stage 7: exploration score on the win screen, best kept per maze size
  const es=exploreStats({maze,seen,explore,puzzle,discs});
  const eKey='coa_explore_L'+level,prevEx=+(localStorage.getItem(eKey)||0);let bestEx='';
  if(es.pct>prevEx){localStorage.setItem(eKey,es.pct);bestEx=' ('+LRI+STR[lang].best+'!'+PDI+')'}else if(prevEx)bestEx=' | '+STR[lang].best+': '+LRI+prevEx+'%'+PDI;
  $('wExplore').textContent=`${STR[lang].exScore}: ${LRI}${es.pct}%${PDI}${bestEx} | ${STR[lang].exMap} ${LRI}${es.mapPct}%${PDI} · ${STR[lang].exNotes} ${LRI}${es.notes}/${es.notesTotal}${PDI} · ${STR[lang].exCoffins} ${LRI}${es.coffins}/${es.coffinsTotal}${PDI} · ${STR[lang].exSecrets} ${LRI}${es.secrets}/${es.secretsTotal}${PDI}`;
  clearSave(localStorage);show('win')}
function lose(reason){if(state!=='play')return;state='lose';controls.enabled=false;if(document.pointerLockElement)document.exitPointerLock();$('btnAct').classList.add('hidden');
  $('lTitle').textContent=STR[lang].loseTitle;$('lSub').textContent=STR[lang][reason];show('lose')}
function showToast(txt){const t=$('toast');t.textContent=txt;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),2200)}
function updateStats(){$('stHearts').textContent='♥'.repeat(hearts)+'♡'.repeat(Math.max(0,3-hearts));$('stTime').textContent=fmtT(Math.max(0,timeLeft));$('stCoins').textContent='◈ '+coins;$('stKey').textContent=haveKey?'⚿':'';
  $('stLvl').textContent=(lang==='ar'?'م':'L')+level;$('stTime').style.color=timeLeft<30?'#e0483a':'';$('stFuel').firstElementChild.style.width=Math.max(0,fuel)+'%'}
// stage 7: autosave snapshot of the live run + continue buttons on menu/lose screens
const gameState=()=>({seed,size,tPlay,player,hearts,timeLeft,coins,haveKey,fuel,items,explore,puzzle,discs,inv,seen,level,runSeed,burnUpg});
function refreshCont(){const d=loadSave(localStorage);$('mCont').classList.toggle('hidden',!d);$('lCont').classList.toggle('hidden',!d);showRecords()}
const show=id=>{for(const s of ['menu','loading','pause','win','lose'])$('screen-'+s).classList.toggle('hidden',s!==id);if(id==='menu'||id==='lose')refreshCont()};
function applyEvent(e){
  if(e.type==='whisper')sound.play('whisper'+e.variant,e.vol,e.rate,e.pan);
  else if(e.type==='stone'){sound.play('stone',e.vol,e.rate);shakeT=Math.max(shakeT,e.shake);flickT=Math.max(flickT,e.flicker);flickDur=Math.max(.2,e.flicker);flickDepth=Math.max(flickDepth,.4)}
  else if(e.type==='door'){sound.play('door',e.vol,e.rate);shakeT=Math.max(shakeT,e.shake)}
  else if(e.type==='flicker'){flickT=e.dur;flickDur=e.dur;flickDepth=e.depth}
}
function applyLang(){const s=STR[lang];document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  $('tag').textContent=s.tag;$('mStart').textContent=s.start;$('mControls').textContent=s.controls;$('mLang').textContent=s.lang;$('ctrlText').textContent=s.ctrlText;$('mBack').textContent=s.back;
  $('loadText').textContent=s.loading;$('pTitle').textContent=s.pause;$('pResume').textContent=s.resume;$('pNew').textContent=s.restart;$('pShop').textContent=s.shop;$('pLang').textContent=s.lang;$('pMenu').textContent=s.menu;
  $('lTitle').textContent=s.loseTitle;$('lRetry').textContent=s.retry;$('lMenu').textContent=s.menu;
  $('bagTitle').textContent=s.bag;$('bagClose').textContent=s.close;$('mCont').textContent=s.cont;$('lCont').textContent=s.cont;
  $('wTitle').textContent=s.found;$('wSub').textContent=s.foundSub;$('wAgain').textContent=s.again;$('wMenu').textContent=s.menu;$('hint').textContent=s.hint;$('btnRun').textContent=s.run;$('btnTorch').textContent=s.torch;
  $('logoAr').textContent=s.ar;if(typeof applyQuality==='function'&&typeof hand!=='undefined')applyQuality();if(typeof applySettings==='function')applySettings()}
function toggleLang(){lang=lang==='ar'?'en':'ar';localStorage.setItem('coa_lang',lang);applyLang()}
async function newGame(restore,advance){
  if(restore){seed=restore.seed;size=restore.size;level=restore.level||1;burnUpg=restore.burnUpg||0;runSeed=restore.runSeed||seed}
  else{clearSave(localStorage);size=(level===1&&qs.get('n'))?+qs.get('n'):Math.min(15,8+level)}
  state='loading';show('loading');$('hud').classList.add('hidden');controls.enabled=false;
  await new Promise(r=>setTimeout(r,30));
  if(world)world.dispose();
  maze=generate(size,seed);if(!models){models=await loadModels(renderer);hand.useModel(models['handheld-torch'])}world=await buildWorld(maze,scene,models);world.props.vis=maze.vis;player=new Player(maze);if(!explorer&&models['explorer']&&models['explorer'].anims.length)explorer=makeExplorer(models['explorer']);applyQuality();applyCam();
  if(items)items.dispose();if(traps)traps.dispose();if(puzzle)puzzle.dispose();
  items=new Items(scene,maze,seed);traps=new Traps(scene,maze,seed);
  const prnd=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(seed*97+7);
  if(discs)discs.dispose();
  const pcs=pickPuzzleCells(maze,prnd,2);
  puzzle=pcs[0]?new Puzzle(scene,maze,[pcs[0][0],pcs[0][1]],pcs[0][2],prnd):null;
  discs=pcs[1]?new DiscPuzzle(scene,maze,[pcs[1][0],pcs[1][1]],pcs[1][2],prnd):null;
  shakeT=0;rumbleShown=false;anubisHitT=0;
  if(mummy)mummy.dispose();mummy=new Mummy(scene,maze,models['mummy']||models['anubis'],seed,items.keyCell,!!models['mummy']);
  // stage 5b: the Wraith of the Deep - a light-shy stalker that drains the torch on touch
  if(stalker)stalker.dispose();
  let wraithObj=null;
  if(models['anubis']){
    wraithObj=place(models['anubis'],1.55/(models['anubis'].size.y||2));
    wraithObj.traverse(o=>{if(o.isMesh){o.castShadow=false;const m=o.material.clone();m.transparent=true;m.opacity=.78;m.color=new THREE.Color(0x9fb2b8);m.emissive=new THREE.Color(0x0c161a);o.material=m}});
  }else{
    wraithObj=new THREE.Group();
    const wm=new THREE.MeshStandardMaterial({color:0x9fb2b8,transparent:true,opacity:.6,emissive:0x0c161a});
    const bd=new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,1.15,12),wm);bd.position.y=.85;wraithObj.add(bd);
    const hd=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),wm);hd.position.y=1.55;wraithObj.add(hd);
  }
  stalker=new Stalker(scene,maze,wraithObj,seed,items.keyCell,mummy.cell);
  // stage 6a: exploration - openable coffins with loot, curse story notes
  if(explore)explore=null;
  {const exGroup=new THREE.Group();exGroup.name='explore';scene.add(exGroup);
  const noteMat=new THREE.MeshStandardMaterial({color:0xe8d9ae,roughness:.8,emissive:0x2a1e08,side:THREE.DoubleSide});
  // stage 8: real papyrus texture on the notes (CC0)
  new THREE.TextureLoader().load('assets/papyrus.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;noteMat.map=t;noteMat.color.set(0xffffff);noteMat.emissive.set(0x1c1408);noteMat.needsUpdate=true});
  const lootGold=new THREE.MeshStandardMaterial({color:0xe0b84f,metalness:.9,roughness:.25,emissive:0x241800});
  const lootOilM=new THREE.MeshStandardMaterial({color:0xb0642a,roughness:.5,emissive:0x201004});
  explore=new Explore(maze,seed,{
    spawnNote(x,z,idx){const g=new THREE.Group();
      const p=new THREE.Mesh(new THREE.PlaneGeometry(.34,.24),noteMat);g.add(p);
      const gl=new THREE.Mesh(new THREE.PlaneGeometry(.5,.36),new THREE.MeshBasicMaterial({color:0xd8b25a,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));gl.position.z=-.02;g.add(gl);
      g.position.set(x,1.0,z);exGroup.add(g);return g},
    spawnLoot(x,z,kind){const g=new THREE.Group();
      if(kind==='coins'){for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.03,12),lootGold);c.rotation.x=Math.PI/2;c.position.set((k-1)*.16,0,(k%2)*.12);g.add(c)}}
      else{const b=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),lootOilM);b.scale.y=1.15;g.add(b);const n2=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.13,10),lootOilM);n2.position.y=.2;g.add(n2)}
      g.position.set(x,1.0,z);exGroup.add(g);return g},
    removeMesh(m){exGroup.remove(m)},
    coffinFx(c){sound.play('stone',.5)}})}
  maze.obstacles=maze.obstacles||[];maze.obstacles.push({x:items.keyCell[0]*CELL+CELL/2,z:items.keyCell[1]*CELL+CELL/2,r:.32});
  doorObst={x:world.door.x,z:world.door.z,r:.5};maze.obstacles.push(doorObst);doorBaseY=world.door.slab.position.y;doorAnim=-1;
  if(!advance){hearts=3;coins=0;fuel=100;burnUpg=0;inv=new Inventory()}haveKey=false;invT=0;flashT=0;timeLeft=Math.round((180+size*14)*DIFF[diffI].t);fullTime=timeLeft;fuelWarned=false;
  horror=new HorrorEvents(seed);flickT=0;flickDur=1;flickDepth=0;
  watchers=new Watchers(maze,seed);
  items.canTake=t=>t!=='heal'||hearts<3;
  updateStats();$('hint').textContent=STR[lang].objKey;
  // face the longest open direction at the start
  const dirs=[[0,-1,0],[1,0,-Math.PI/2],[0,1,Math.PI],[-1,0,Math.PI/2]];let best=-1;for(const [dx,dz,yaw] of dirs){let n=0,x=maze.start[0],z=maze.start[1];while(!maze.grid[(z+dz)*maze.size+(x+dx)]&&n<40){x+=dx;z+=dz;n++}if(n>best){best=n;player.yaw=yaw}}
  tPlay=0;lastCan=false;seen.clear();mapT=0;
  // stage 7: re-apply a checkpoint onto the freshly built world (same seed = same layout)
  if(restore){
    player.x=restore.px;player.z=restore.pz;player.yaw=restore.yaw;player.pitch=restore.pitch||0;
    hearts=restore.hearts;timeLeft=restore.timeLeft;fullTime=Math.max(fullTime,timeLeft);coins=restore.coins;haveKey=restore.haveKey;fuel=restore.fuel;tPlay=restore.tPlay||0;
    for(const i of restore.itemsTaken||[]){const o=items.list[i];if(o&&!o.taken){o.taken=true;items.group.remove(o.mesh);if(o.type==='key')items.group.remove(items.keyGlow)}}
    restoreExplore(explore,restore);
    if(restore.puzSolved&&puzzle&&!puzzle.solved){puzzle.solved=true;puzzle.slabOpen=1;puzzle.slab.position.y=puzzle.slabY-1.6;puzzle.lootVisible=true;const left=restore.puzLootLeft??3;puzzle.loot.forEach((l,i)=>l.visible=i<left)}
    if(restore.discSolved&&discs&&!discs.solved){discs.solved=true;discs.slabOpen=1;discs.slab.position.y=1.0-1.9;discs.lootVisible=true;const left=restore.discLootLeft??3;discs.loot.forEach((l,i)=>l.visible=i<left)}
    if(restore.inv){inv=new Inventory();inv.entries=restore.inv.entries||[];inv.counts=restore.inv.counts||{};inv.flags=restore.inv.flags||{}}
    for(const i of restore.seen||[])seen.add(i);
    $('hint').textContent=haveKey?STR[lang].objDoor:STR[lang].objKey;
    updateStats()}
  revealMap();drawMap();state='play';show(null);$('hud').classList.remove('hidden');controls.enabled=true;
  if(!restore&&level===1&&!advance&&!qs.get('seed')&&!qs.get('nointro'))startIntro();
  sound.init();sound.resume();sound.stopAll();sound.loop('wind',.22);sound.loop('wind2',.10);stepAcc=0;prevMummyState='';lastPX=player.x;lastPZ=player.z;
  // a click is needed for pointer lock; touch devices do not need it
}
// stage 10: scripted intro - the explorer walks in, the gate slams shut, he lights the torch
function startIntro(){
  if(!explorer||!explorer.grp)return; // model failed to load (slow connection): skip the intro, stay in play
  state='intro';introT=0;controls.enabled=false;$('hud').classList.add('hidden');
  introYaw=player.yaw;explorer.grp.visible=true;explorer.override='walk';
  const fx=-Math.sin(introYaw),fz=-Math.cos(introYaw);
  explorer.grp.position.set(player.x-fx*2.4,0,player.z-fz*2.4);
  explorer.grp.rotation.y=introYaw+Math.PI;
  const gx=player.x-fx*3.3,gz=player.z-fz*3.3;
  const slab=new THREE.Mesh(new THREE.BoxGeometry(CELL+.4,3.6,.6),new THREE.MeshStandardMaterial({color:0x6b5b45,roughness:.92}));
  slab.position.set(gx,3.4,gz);slab.rotation.y=introYaw;scene.add(slab);
  introGate={mesh:slab,y0:3.4,y1:1.7,t:0,x:gx,z:gz,dropped:false,lit:false};
  hand.set(false);
  $('btnSkip').textContent=STR[lang].skip;$('btnSkip').classList.remove('hidden');
}
function introUpdate(dt){
  if(!explorer||!explorer.grp){endIntro();return}
  introT+=dt;const g=explorer.grp;explorer.mixer.update(dt);
  const fx=-Math.sin(introYaw),fz=-Math.cos(introYaw);
  if(introT<2.2){
    g.position.x+=fx*1.15*dt;g.position.z+=fz*1.15*dt;
    camera.position.set(g.position.x-fx*3.2,2.35,g.position.z-fz*3.2);
    camera.lookAt(g.position.x,1.15,g.position.z);
  }else if(introT<2.9){
    explorer.override='idle';
    if(!introGate.dropped){introGate.dropped=true;sound.play('door',.95)}
    introGate.t=Math.min(1,introGate.t+dt/.45);introGate.mesh.position.y=introGate.y0-(introGate.y0-introGate.y1)*introGate.t;
    camera.position.set(g.position.x-fx*3.0,2.2,g.position.z-fz*3.0);
    camera.lookAt(g.position.x,1.15,g.position.z);
  }else if(introT<4.4){
    if(!introGate.lit){introGate.lit=true;hand.set(true);hand.light.intensity=0}
    hand.light.intensity=Math.min(30,hand.light.intensity+dt*45);
    const wp=camera.worldToLocal(new THREE.Vector3(g.position.x,1.3,g.position.z));
    hand.light.position.copy(wp);hand.glow.position.copy(wp);
    camera.position.set(g.position.x-fx*2.7,2.05,g.position.z-fz*2.7);
    camera.lookAt(g.position.x,1.1,g.position.z);
  }else endIntro();
}
function endIntro(){
  if(state!=='intro')return;
  if(!explorer||!explorer.grp){state='play';introT=-1;controls.enabled=true;$('hud').classList.remove('hidden');$('btnSkip').classList.add('hidden');hand.set(true);hand.light.intensity=30;applyCam();updateStats();return}
  const g=explorer.grp;
  player.x=g.position.x;player.z=g.position.z;player.yaw=introYaw;
  if(blocked(maze,player.x,player.z)){const[sx,sz]=maze.start;player.x=(sx+.5)*CELL;player.z=(sz+.5)*CELL}
  const f=$('fade');f.classList.add('on');
  setTimeout(()=>{
    state='play';introT=-1;controls.enabled=true;$('hud').classList.remove('hidden');$('btnSkip').classList.add('hidden');
    if(introGate){maze.obstacles.push({x:introGate.x,z:introGate.z,r:1.3});introGate.mesh.position.y=introGate.y1}
    explorer.override=null;hand.set(true);hand.light.intensity=30;applyCam();updateStats();
    f.classList.remove('on')},450);
}
// stage 10: shop - coins buy oil, hearts and torch upgrades (virtual currency only)
function openShop(){refreshShop();$('panel-shop').classList.remove('hidden')}
function closeShop(){$('panel-shop').classList.add('hidden')}
function refreshShop(){const s=STR[lang];$('shopTitle').textContent=s.shop+' · ◈ '+coins;
  $('shopOilN').textContent=s.shopOil;$('shopOil').textContent='◈ '+PRICES.oil;$('shopOil').disabled=coins<PRICES.oil||fuel>=100;
  $('shopHealN').textContent=s.shopHeal;$('shopHeal').textContent='◈ '+PRICES.heal;$('shopHeal').disabled=coins<PRICES.heal||hearts>=3;
  $('shopUpgN').textContent=s.shopUpg+(burnUpg?' ('+burnUpg+'/2)':'');$('shopUpg').textContent=burnUpg>=2?s.maxed:'◈ '+PRICES.upg;$('shopUpg').disabled=coins<PRICES.upg||burnUpg>=2;
  $('shopClose').textContent=s.close}
function buy(k){
  if(k==='oil'){if(coins<PRICES.oil||fuel>=100)return;coins-=PRICES.oil;fuel=100}
  else if(k==='heal'){if(coins<PRICES.heal||hearts>=3)return;coins-=PRICES.heal;hearts=Math.min(3,hearts+1)}
  else{if(coins<PRICES.upg||burnUpg>=2)return;coins-=PRICES.upg;burnUpg++}
  sound.play('stone',.25);updateStats();refreshShop()}
function showRecords(){const deep=+(localStorage.getItem('coa_deepest')||0);
  $('mRecords').textContent=deep?STR[lang].records+': '+STR[lang].recLvl+' \u2066'+deep+'\u2069':''}
function pause(){if(state==='play'){state='pause';controls.enabled=false;if(document.pointerLockElement)document.exitPointerLock();saveGame(localStorage,gameState());show('pause')}else if(state==='pause')resume()}
function resume(){state='play';controls.enabled=true;show(null)}
controls.onPause=pause;controls.onTorch=()=>{if(state==='play')hand.set(!hand.on)};
let nearAct=null; // {kind:'door'} or {kind:'puz',sym}
controls.onInteract=()=>{if(state!=='play'||!player||!maze)return;
  if(!nearAct)return;
  if(nearAct.kind==='door'){if(haveKey){doorAnim=0;sound.play('door',.7);const i=maze.obstacles.indexOf(doorObst);if(i>=0)maze.obstacles.splice(i,1)}else showToast(STR[lang].toastLocked)}
  else if(nearAct.kind==='puz'&&puzzle){const r=puzzle.press(nearAct.sym);
    if(r==='wrong')showToast(STR[lang].toastPuzWrong);else if(r==='solved')showToast(STR[lang].toastPuzSolved)}
  else if(nearAct.kind==='disc'&&discs){const r=discs.press(nearAct.disc);if(r==='solved')showToast(STR[lang].toastPuzSolved)}
  else if(nearAct.kind==='coffin'&&explore){const r=explore.openCoffin(nearAct.c);
    if(r){if(r.loot==='empty')showToast(STR[lang].toastCoffinEmpty);
      else if(r.loot==='whisper'){sound.play('whisper'+(1+Math.floor(Math.random()*3)),.6);showToast(STR[lang].toastCoffinWhisper)}
      else sound.play('door',.35)}}
  else if(nearAct.kind==='note'&&explore){const idx=explore.takeNote(nearAct.n);
    if(idx>=0){sound.play('whisper1',.3);$('noteTitle').textContent=STR[lang].noteTitle+' '+explore.notesFound+'/'+explore.notes.length;
      $('noteText').textContent=(lang==='ar'?NOTES_AR:NOTES_EN)[idx];
      $('noteClose').textContent=STR[lang].noteClose;
      $('notePanel').classList.remove('hidden');noteOpen=true}}};
$('mStart').onclick=()=>{seed=+(qs.get('seed'))||Math.floor(Math.random()*1e6)+1;level=1;runSeed=seed;newGame()};
$('mControls').onclick=()=>{$('ctrlBox').classList.remove('hidden')};$('mBack').onclick=()=>{$('ctrlBox').classList.add('hidden')};
$('mLang').onclick=toggleLang;$('mQual').onclick=cycleQuality;$('pQual').onclick=cycleQuality;$('pLang').onclick=toggleLang;
$('pSens').onclick=()=>{sensI=(sensI+1)%3;localStorage.setItem('coa_sens',sensI);applySettings()};
$('pCtl').onclick=()=>{ctlI=(ctlI+1)%2;localStorage.setItem('coa_ctl',ctlI);applySettings()};
$('pCam').onclick=()=>{camI=(camI+1)%2;localStorage.setItem('coa_cam',camI);applySettings()};
$('pSize').onclick=()=>{sizeI=(sizeI+1)%3;localStorage.setItem('coa_size',sizeI);applySettings()};
$('pResume').onclick=resume;$('pNew').onclick=()=>{seed=Math.floor(Math.random()*1e6)+1;level=1;runSeed=seed;newGame()};$('pMenu').onclick=()=>{state='menu';show('menu')};
$('wAgain').onclick=()=>{seed=Math.floor(Math.random()*1e6)+1;newGame()};$('wMenu').onclick=()=>{state='menu';show('menu')};
$('lRetry').onclick=()=>{seed=runSeed+level*7919;newGame()};
$('wNext').onclick=()=>{level++;seed=runSeed+level*7919;newGame(null,true)};
$('mDiff').onclick=()=>{diffI=(diffI+1)%3;localStorage.setItem('coa_diff',diffI);applySettings()};
$('btnShop').onclick=()=>{if(state==='play')pause();openShop()};
$('pShop').onclick=openShop;$('wShop').onclick=openShop;$('shopClose').onclick=closeShop;
$('shopOil').onclick=()=>buy('oil');$('shopHeal').onclick=()=>buy('heal');$('shopUpg').onclick=()=>buy('upg');
$('btnSkip').onclick=()=>endIntro();$('lMenu').onclick=()=>{state='menu';show('menu')};
// stage 7: continue from the last checkpoint
$('mCont').onclick=()=>{const d=loadSave(localStorage);if(d)newGame(d)};
$('lCont').onclick=()=>{const d=loadSave(localStorage);if(d)newGame(d)};
addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')saveGame(localStorage,gameState())});
function openBag(){if(state!=='play')return;state='bag';controls.enabled=false;if(document.pointerLockElement)document.exitPointerLock();
  inv.render($('bagRows'),fmtT);if(!inv.entries.length)$('bagRows').textContent=STR[lang].bagEmpty;$('bagPanel').classList.remove('hidden')}
function closeBag(){if(state!=='bag')return;state='play';controls.enabled=true;$('bagPanel').classList.add('hidden')}
$('btnBag').onclick=openBag;$('bagClose').onclick=closeBag;
addEventListener('keydown',e=>{if(e.key==='b'||e.key==='B'){if(state==='play')openBag();else if(state==='bag')closeBag()}});
applyLang();refreshCont();
let last=performance.now(),acc=0,frames=0,fpsT=0,fps=60;
function frame(now,noRender){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(state==='intro'&&player)introUpdate(dt);
  if(state==='play'&&player){
    player.update(dt,controls.sample());tPlay+=dt;
    saveT+=dt;if(saveT>=8){saveT=0;saveGame(localStorage,gameState())}
    const bobA=Math.min(1,player.speed/3)*.035;
    const eyeY=player.y+Math.abs(Math.sin(player.bob))*bobA-bobA*.5;
    if(camI===1){
      // third person: camera on a boom behind the player, shortened when a wall blocks it
      const cp=Math.max(-.9,Math.min(.9,player.pitch));
      const bx=Math.sin(player.yaw),bz=Math.cos(player.yaw); // backward (yaw 0 faces -Z)
      let cx=player.x,cy=eyeY+.45,cz=player.z;
      for(let d=2.7;d>=.35;d-=.35){
        const tx=player.x+bx*d,ty=Math.min(WALL_H-.25,eyeY+.45+d*Math.sin(cp)*.5),tz=player.z+bz*d;
        cx=tx;cy=ty;cz=tz;
        if(!blocked(maze,tx,tz,.4))break;
      }
      camera.position.set(cx,cy,cz);
      if(shakeT>0){shakeT-=dt;camera.position.x+=(Math.random()-.5)*.06;camera.position.y+=(Math.random()-.5)*.05}
      camera.lookAt(player.x-bx*2.2,player.y-.05+Math.sin(cp)*2.2,player.z-bz*2.2);
      // the torch light stays with the player, not the detached camera
      const wp=camera.worldToLocal(new THREE.Vector3(player.x,player.y-.1,player.z));
      hand.light.position.copy(wp);hand.glow.position.set(wp.x,wp.y-.25,wp.z);
      if(explorer){explorer.grp.position.set(player.x,0,player.z);explorer.grp.rotation.y=player.yaw+Math.PI;
        const want=explorer.override||(player.speed>3.6?'run':player.speed>.25?'walk':'idle');
        for(const[n,a]of Object.entries(explorer.acts)){const t=n===want?1:0;a.weight+=(t-a.weight)*Math.min(1,dt*10)}
        explorer.mixer.update(dt)}
    }else{
      camera.position.set(player.x,eyeY,player.z);
      if(shakeT>0){shakeT-=dt;camera.position.x+=(Math.random()-.5)*.06;camera.position.y+=(Math.random()-.5)*.05}
      camera.rotation.set(player.pitch+Math.sin(player.bob*.5)*.004*Math.min(1,player.speed/3),player.yaw+Math.sin(player.bob*.5)*.004*Math.min(1,player.speed/3),0);
      hand.light.position.set(.1,-.0,-.75);hand.glow.position.set(.0,-.12,-.32);
    }
    hand.update(now/1000,dt,player.speed,player.bob);
    if(world){for(let i=0;i<world.flames.length;i++){const f=world.flames[i],b=world.flameBase[i];const k=1+Math.sin(now/1000*(9+i)+i)*.12+Math.sin(now/1000*(23+i))*.06;f.scale.set(b.x*k,b.y*k,1)}}
    if(world){let bd=1e9,bp=null;const cands=world.torchSpots.map(p=>[p.x,2.1,p.z]).concat((maze.statues||[]).map(o=>[o.x,1.7,o.z]));for(const c of cands){const d=(c[0]-player.x)**2+(c[2]-player.z)**2;if(d<bd){bd=d;bp=c}}if(bp){nearL.position.set(bp[0],bp[1],bp[2]);nearL.visible=true;nearL.intensity=14*(1+Math.sin(now/1000*7)*.08+Math.sin(now/1000*19)*.04)*(quality==='low'?.8:1)}else nearL.visible=false}
    if(PRESETS[quality].fx){bats.update(now/1000,dt,player.x,player.z);drips.update(dt,player.x,player.z,maze.puddles||[])}
    dust.update(dt,player.x,player.y,player.z);
    mapT+=dt;if(mapT>.15){mapT=0;revealMap();drawMap();updateStats()}
    timeLeft-=dt;if(timeLeft<=0){timeLeft=0;updateStats();lose('timeUp')}
    invT=Math.max(0,invT-dt);flashT=Math.max(0,flashT-dt);$('flash').style.opacity=Math.min(1,flashT*2.4);
    if(hand.on){fuel-=dt*DIFF[diffI].burn*Math.pow(.8,burnUpg);if(fuel<=0){fuel=0;hand.set(false);showToast(STR[lang].torchOut)}else if(fuel<20&&!fuelWarned){fuelWarned=true;showToast(STR[lang].fuelLow)}if(fuel>25)fuelWarned=false}
    if(items){const got=items.update(now/1000,dt,player.x,player.z);
      for(const g of got){if(g==='key'){haveKey=true;showToast(STR[lang].toastKey);$('hint').textContent=STR[lang].objDoor;inv.flag('key');inv.add('key',STR[lang].itKey,STR[lang].srcKey,tPlay)}
        else if(g==='oil'){fuel=Math.min(100,fuel+50);showToast(STR[lang].toastOil);inv.add('oil',STR[lang].itOil,STR[lang].srcCorr,tPlay)}
        else if(g==='heal'){hearts=Math.min(3,hearts+1);showToast(STR[lang].toastHeal);inv.add('heal',STR[lang].itHeal,STR[lang].srcCorr,tPlay)}
        else if(g==='gem'){coins+=3}else{coins++}updateStats()}}
    if(traps){const hit=traps.update(dt,now/1000,player.x,player.z);if(hit){if(mummy)mummy.hear(player.x,player.z);if(invT<=0){hearts--;invT=1.5;flashT=.5;updateStats();if(hearts<=0)lose('dead')}}}
    if(puzzle){puzzle.update(dt);const loot=puzzle.takeLoot(player.x,player.z);if(loot.length){coins+=loot.length*3;showToast(STR[lang].toastGem);inv.add('gems',STR[lang].itGems,STR[lang].srcSecret,tPlay);updateStats()}}
    if(discs){discs.update(dt);const loot=discs.takeLoot(player.x,player.z);if(loot.length){coins+=loot.length*3;showToast(STR[lang].toastGem);inv.add('gems',STR[lang].itGems,STR[lang].srcSecret,tPlay);updateStats()}}
    if(traps&&traps.shake){shakeT=Math.max(shakeT,.18);if(!rumbleShown){rumbleShown=true;showToast(STR[lang].rumble)}}
    const pdx=player.x-lastPX,pdz=player.z-lastPZ,pd=Math.hypot(pdx,pdz);lastPX=player.x;lastPZ=player.z;
    if(pd<2){stepAcc+=pd;const stride=player.speed>3.6?2.5:1.9;if(stepAcc>=stride){stepAcc=0;sound.play('steps',.45,.92+Math.random()*.16)}}
    if(mummy){
      const sp=player.speed,noiseR=sp<.5?1.5:sp<3.6?4:9;
      if(mummy.state!==prevMummyState){if(mummy.state==='chase')sound.play('roar',.75);prevMummyState=mummy.state}
      mummy.update(dt*DIFF[diffI].spd,player.x,player.z,noiseR,hand.on);
      anubisHitT=Math.max(0,anubisHitT-dt);
      const md=Math.hypot(player.x-mummy.x,player.z-mummy.z);
      // The Guardian only lands a hit at close range during a committed chase.
      if(mummy.state==='chase'&&md<1.12&&anubisHitT<=0&&invT<=0){
        anubisHitT=1.65;invT=1.15;hearts=Math.max(0,hearts-1);sound.play('growl',.9);
        flashT=.72;shakeT=.42;updateStats();
        showToast(lang==='ar'?'أمسك بك حارس آمون!':'The Guardian of Amun caught you!');
        if(hearts<=0){sound.play('roar2',.9);lose('dead')}
      }
    }
    // stage 3c: dynamic horror events — whispers, falling stones, distant door slams, torch flicker
    if(horror){
      const evs=horror.update(dt,{haveKey,timeLeft,fullTime,chase:mummy&&mummy.state==='chase',mummyDist:mummy?Math.hypot(player.x-mummy.x,player.z-mummy.z):99});
      for(const e of evs)applyEvent(e);
      if(flickT>0){flickT-=dt;const m=1-flickDepth*Math.abs(Math.sin((1-flickT/flickDur)*Math.PI*3));hand.light.intensity*=m;hand.glow.intensity*=m;nearL.intensity*=m;if(flickT<=0)flickDepth=0}
    }
    // stage 5b: the Wraith - freezes in torchlight; on touch it drains fuel and slips away
    if(stalker){
      const sev=stalker.update(dt*DIFF[diffI].spd,player.x,player.z,player.yaw,hand.on);
      for(const e of sev)if(e.type==='strike'){
        fuel=Math.max(0,fuel-35);flashT=.5;shakeT=.3;updateStats();
        sound.play('growl',.5);sound.play('whisper'+(1+Math.floor(Math.random()*3)),.6);
        showToast(lang==='ar'?'شبحٌ بارد امتصّ من ضوء مشعلك!':'A cold wraith drained your torch!');
      }
    }
    // stage 5: the Anubis watchers - statues turn to face you while unobserved; one slips away and trades places
    // (applyWatcherEvent lives below)
    if(watchers){
      const wev=watchers.update(dt,player.x,player.z,player.yaw);
      for(const e of wev)applyWatcherEvent(e)
    }
    // stage 6a: exploration pickups from coffins
    if(explore){
      for(const e of explore.update(dt,player.x,player.z)){
        if(e.kind==='coins'){coins+=3;sound.play('steps',.3);showToast(STR[lang].toastCoffinCoins)}
        else if(e.kind==='oil'){fuel=Math.min(100,fuel+25);sound.play('door',.2);showToast(STR[lang].toastCoffinOil)}
        updateStats()}
    }
    if(doorAnim>=0&&doorAnim<1){doorAnim=Math.min(1,doorAnim+dt/1.4);world.door.slab.position.y=doorBaseY-doorAnim*2.6;if(doorAnim>=1)winExit()}
    // nearest interactable: exit door or a puzzle stone
    nearAct=null;const [ex,ez]=maze.exit;const dDoor=Math.hypot(player.x-(ex+.5)*CELL,player.z-(ez+.5)*CELL);
    if(dDoor<1.9)nearAct={kind:'door'};
    if(!nearAct&&puzzle&&!puzzle.solved){let bd=1e9;for(const a of puzzle.anchors){const d=Math.hypot(player.x-a.x,player.z-a.z);if(d<1.4&&d<bd){bd=d;nearAct={kind:'puz',sym:a.sym}}}}
    if(!nearAct&&discs&&!discs.solved){let bd=1e9;for(const a of discs.anchors){const d=Math.hypot(player.x-a.x,player.z-a.z);if(d<1.4&&d<bd){bd=d;nearAct={kind:'disc',disc:a.disc}}}}
    if(!nearAct&&explore){const c=explore.nearestCoffin(player.x,player.z);
      if(c)nearAct={kind:'coffin',c};
      else{const nt=explore.nearestNote(player.x,player.z);if(nt)nearAct={kind:'note',n:nt}}}
    const can=!!nearAct;
    if(can!==lastCan){lastCan=can;$('btnAct').classList.toggle('hidden',!can)}
    $('hint').textContent=nearAct?(nearAct.kind==='door'?STR[lang].promptDoor:nearAct.kind==='coffin'?STR[lang].promptCoffin:nearAct.kind==='note'?STR[lang].promptNote:STR[lang].promptPuz):(haveKey?STR[lang].objDoor:STR[lang].objKey);
  }
  // adaptive resolution: drop pixel ratio if fps stays low
  frames++;fpsT+=dt;if(fpsT>=1){fps=frames/fpsT;frames=0;fpsT=0;if(state==='play'){if(fps<27&&pixelRatio>.8){pixelRatio=Math.max(.8,pixelRatio-.15);resize()}else if(fps>53&&pixelRatio<Math.min(devicePixelRatio||1,PRESETS[quality].pr)){pixelRatio=Math.min(devicePixelRatio||1,PRESETS[quality].pr,pixelRatio+.05);resize()}}}
  if(!noRender){renderer.render(scene,camera);requestAnimationFrame(frame)}
}
requestAnimationFrame(frame);
$('noteClose').addEventListener('click',()=>{$('notePanel').classList.add('hidden');noteOpen=false});
function applyWatcherEvent(e){if(e.type==='vanish'){sound.play('whisper'+(1+Math.floor(Math.random()*3)),.55);sound.play('stone',.3)}}
window.__game={sound,get state(){return state},get horror(){return horror},get player(){return player},get maze(){return maze},get fps(){return fps},newGame,camera,renderer,scene,hand,controls,get world(){return world},get items(){return items},get traps(){return traps},get puzzle(){return puzzle},get discs(){return discs},get mummy(){return mummy},get watchers(){return watchers},get stalker(){return stalker},get explore(){return explore},get nearAct(){return nearAct},get hearts(){return hearts},get coins(){return coins},get haveKey(){return haveKey},get timeLeft(){return timeLeft},get fuel(){return fuel},get inv(){return inv},get camI(){return camI},get ctlI(){return ctlI},get level(){return level},get diffI(){return diffI},get burnUpg(){return burnUpg},get introT(){return introT},get explorer(){return explorer},lose,winExit,debug:{setHearts(v){hearts=v;updateStats()},setFuel(v){fuel=v},setCam(v){camI=v;localStorage.setItem('coa_cam',v);applySettings()},step(ms=16){frame(last+ms,true)},render(){renderer.render(scene,camera)},setCtl(v){ctlI=v;localStorage.setItem('coa_ctl',v);applySettings()},setCoins(v){coins=v;updateStats()},setDiff(v){diffI=v;applySettings()},buy,openShop,closeShop,skipIntro(){endIntro()},saveNow(){return saveGame(localStorage,gameState())},exploreStats(){return exploreStats({maze,seen,explore,puzzle,discs})},forceEvent(t){if(!horror)return null;const e=horror.force(t);applyEvent(e);return e},forceVanish(){if(!watchers)return null;const e=watchers.forceVanish(player.x,player.z);if(e)applyWatcherEvent(e);return e}}};
// ---- test hooks (only active with query params) ----
if(qs.get('shot')){(async()=>{seed=+qs.get('seed')||5;await newGame();const n=+qs.get('shot');const path=solve(maze);
  const idx=n===1?0:n===2?Math.floor(path.length*.4):Math.floor(path.length*.92);const c=path[idx],nx=path[Math.min(idx+1,path.length-1)];
  player.x=(c[0]+.5)*CELL;player.z=(c[1]+.5)*CELL;
  // look along the path, towards the next cell and beyond
  const a=path[Math.min(idx+3,path.length-1)];player.yaw=Math.atan2(-((a[0]-c[0])||(nx[0]-c[0])),-((a[1]-c[1])||(nx[1]-c[1])));if(qs.get('yaw'))player.yaw=+qs.get('yaw');
  if(qs.get('at')==='anubis'&&maze.statues&&maze.statues.length){const o=maze.statues[qs.get('si')?+qs.get('si'):0];let best=null;for(const d of [[0,1],[1,0],[0,-1],[-1,0]]){for(let k=1.2;k<=3.2;k+=.2){const x=o.x+d[0]*k,z=o.z+d[1]*k;if(!blocked(maze,x,z)){best=best||[x,z,d]}else break}}if(best){player.x=o.x+best[2][0]*2.4;player.z=o.z+best[2][1]*2.4;player.yaw=Math.atan2(best[2][0],best[2][1]);player.pitch=.12}}
  if(qs.get('at')==='door'){const [ex,ez]=maze.exit;const tx=(ex+.5)*CELL,tz=(ez+.5)*CELL;let best=null;for(const d of [[0,1],[1,0],[0,-1],[-1,0]]){const x=tx+d[0]*1.5,z=tz+d[1]*1.5;if(!blocked(maze,x,z)){best=[x,z,d];break}}if(best){player.x=best[0];player.z=best[1];player.yaw=Math.atan2(-best[2][0],-best[2][1])+Math.PI;player.pitch=.05}}
  if(qs.get('at')==='mummy'&&mummy){const m=mummy;let best=null;for(const d of [[0,1],[1,0],[0,-1],[-1,0]]){const x=m.x+d[0]*2.4,z=m.z+d[1]*2.4;if(!blocked(maze,x,z)){best=[x,z,d];break}}if(best){player.x=best[0];player.z=best[1];player.yaw=Math.atan2(-(m.x-best[0]),-(m.z-best[1]));player.pitch=-.02}}
  if(qs.get('at')==='statue'){const o=maze.obstacles.find(o=>o.r>.4);if(o){player.x=o.x;player.z=o.z;let best=null;for(const d of [[0,1],[1,0],[0,-1],[-1,0]]){for(let k=1.2;k<=2.6;k+=.2){const x=o.x+d[0]*k,z=o.z+d[1]*k;if(!blocked(maze,x,z)){best=best||[x,z,d]}else break}}if(best){player.x=o.x+best[2][0]*2.2;player.z=o.z+best[2][1]*2.2;player.yaw=Math.atan2(best[2][0],best[2][1])}}}
  player.update(1/60,{mx:0,mz:.0});$('hud').classList.remove('hidden');renderer.render(scene,camera);const i=renderer.info.render;document.title='READY calls='+i.calls+' tris='+i.triangles+' tex='+renderer.info.memory.textures+' props='+JSON.stringify(world.props.count)})()}
if(qs.get('menu')==='1')document.title='READY';
