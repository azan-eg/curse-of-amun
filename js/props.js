// CURSE OF AMUN - dressing: arches, statues, jars, rubble, sand drifts, cobwebs. Sparse and deterministic per seed.
import * as THREE from 'three';
import {CELL} from './player.js';
import {place} from './models.js';
import {makeBonePile,makePuddle} from './env.js';
import {makeAnubis,makeSarcophagus} from './anubis.js';
const H=3.6;
function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
export function buildProps(maze,scene,stoneMap,stoneNormal,models={}){
  const M=n=>models&&models[n]||null;
  const {grid,size}=maze;const rnd=rng32(maze.seed*31+7);const darkStone=std({map:stoneMap,normalMap:stoneNormal,color:0x4a4036,roughness:.7});const g=new THREE.Group();g.name='props';maze.obstacles=[];
  const open=(x,z)=>x>=0&&z>=0&&x<size&&z<size&&!grid[z*size+x];
  const sandM=std({color:0xb08a52,roughness:1}),stone=std({map:stoneMap,normalMap:stoneNormal,color:0xb39466}),dark=std({map:stoneMap,normalMap:stoneNormal,color:0x5a4830}),gold=std({color:0xd8b25a,metalness:.85,roughness:.35}),clay=std({color:0x8a4e2c,roughness:.8}),blue=std({color:0x2a5aa0,roughness:.6});
  let count={arch:0,statue:0,jar:0,rubble:0,drift:0,web:0};
  // shared geometry
  const jarPts=[[.0,0],[.13,0],[.2,.1],[.24,.3],[.2,.5],[.11,.58],[.13,.66],[.0,.66]].map(p=>new THREE.Vector2(p[0],p[1]));const jarG=new THREE.LatheGeometry(jarPts,14);
  const rockG=new THREE.IcosahedronGeometry(.18,0);const driftG=new THREE.SphereGeometry(1,12,8);
  const webC=document.createElement('canvas');webC.width=webC.height=128;{const c=webC.getContext('2d');c.strokeStyle='rgba(230,225,210,.7)';c.lineWidth=1;for(let i=0;i<=6;i++){c.beginPath();c.moveTo(0,0);c.lineTo(128,i*21);c.stroke();c.beginPath();c.moveTo(0,0);c.lineTo(i*21,128);c.stroke()}for(let r=1;r<=5;r++){c.beginPath();c.arc(0,0,r*24,0,Math.PI/2);c.stroke()}}
  const webT=new THREE.CanvasTexture(webC);const webM=new THREE.MeshBasicMaterial({map:webT,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide,fog:true});
  const rockPos=[];
  const mkTex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  const sandT=mkTex(256,256,(c,w,h)=>{for(let i=0;i<70;i++){const x=w*.2+rnd()*w*.6,y=h*.2+rnd()*h*.6,r=18+rnd()*52;const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(196,160,98,.85)');gr.addColorStop(1,'rgba(196,160,98,0)');c.fillStyle=gr;c.fillRect(0,0,w,h)}});
  const printT=mkTex(128,256,(c,w,h)=>{c.fillStyle='rgba(60,40,18,.65)';for(let i=0;i<5;i++){const x=i%2?38:90,y=24+i*46;c.beginPath();c.ellipse(x,y,12,22,0,0,7);c.fill();c.beginPath();c.ellipse(x,y+30,9,9,0,0,7);c.fill()}});
  const crackT=mkTex(256,256,(c,w,h)=>{c.strokeStyle='rgba(28,20,12,.8)';for(let i=0;i<4;i++){let x=w*(.15+rnd()*.7),y=10+Math.floor(rnd()*40);c.lineWidth=1.5+rnd()*1.5;c.beginPath();c.moveTo(x,y);while(y<h-10){const nx=x+(rnd()-.5)*46,ny=y+14+rnd()*30;c.lineTo(nx,ny);if(rnd()<.4){const bx=nx+(rnd()-.5)*60,by=ny+10+rnd()*24;c.moveTo(nx,ny);c.lineTo(bx,by);c.moveTo(nx,ny)}x=nx;y=ny}c.stroke()}});
  const sandPlane=new THREE.PlaneGeometry(2.6,2.6),printPlane=new THREE.PlaneGeometry(.9,1.8),crackPlane=new THREE.PlaneGeometry(1.9,1.9);
  const decalM=new THREE.MeshStandardMaterial({map:sandT,transparent:true,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const printM=new THREE.MeshStandardMaterial({map:printT,transparent:true,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
  const crackM=new THREE.MeshStandardMaterial({map:crackT,transparent:true,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const shaftT=mkTex(32,128,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,220,150,.9)');gr.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=gr;c.fillRect(0,0,w,h)});
  const shaftM=new THREE.MeshBasicMaterial({map:shaftT,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
  const shaftG=new THREE.CylinderGeometry(.35,.95,H,16,1,true);
  const slabG=new THREE.BoxGeometry(1,.14,.8);
  maze.shafts=[];maze.puddles=[];maze.vis={webs:[],shafts:[]};
  const nb=[[0,-1],[1,0],[0,1],[-1,0]];
  for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
    if(!open(x,z))continue;if((x===1&&z===1)||(x===size-2&&z===size-2))continue;
    const cx=(x+.5)*CELL,cz=(z+.5)*CELL;const walls=nb.map(([dx,dz])=>!open(x+dx,z+dz));const nw=walls.filter(Boolean).length;
    const r=rnd();
    // arch: straight corridor cell, every so often
    const ns=!open(x-1,z)&&!open(x+1,z)&&open(x,z-1)&&open(x,z+1),ew=!open(x,z-1)&&!open(x,z+1)&&open(x-1,z)&&open(x+1,z);
    if((ns||ew)&&r<.2){const a=new THREE.Group();const along=ns?'z':'x';
      const pil=M('vault-pillar');
      if(pil)for(const s of[-1,1]){const p=place(pil,(H-.35)/4);p.position.set(s*(CELL/2-.36),0,0);a.add(p)}
      else for(const s of[-1,1]){const col=new THREE.Mesh(new THREE.BoxGeometry(.45,H-.35,.5),stone);col.position.set(s*(CELL/2-.22),(H-.35)/2,0);a.add(col);
        const base=new THREE.Mesh(new THREE.BoxGeometry(.6,.3,.65),dark);base.position.set(s*(CELL/2-.28),.15,0);a.add(base);const cap=new THREE.Mesh(new THREE.BoxGeometry(.62,.25,.65),stone);cap.position.set(s*(CELL/2-.28),H-.5,0);a.add(cap)}
      const lin=new THREE.Mesh(new THREE.BoxGeometry(CELL,.45,.55),stone);lin.position.y=H-.22;a.add(lin);
      const band=new THREE.Mesh(new THREE.BoxGeometry(CELL-.9,.06,.58),gold);band.position.y=H-.5;a.add(band);
      const cor=new THREE.Mesh(new THREE.BoxGeometry(CELL+.1,.12,.7),dark);cor.position.y=H-.02;a.add(cor);
      a.position.set(cx,0,cz);if(along==='x')a.rotation.y=Math.PI/2;g.add(a);count.arch++;continue}
    // statue against a wall in a corridor cell (Anubis-style jackal guardian)
    // dead end: carved sarcophagus against the back wall
    if(nw===3&&rnd()<.8){const wi=walls.findIndex(Boolean);const d=nb[wi];
      // Prefer the authored detailed GLB sarcophagus; keep the procedural fallback for safety.
      const sm=M('carved-limestone-sarcophagus');let sar;
      if(sm){const span=Math.max(sm.size.x,sm.size.z)||1;sar=place(sm,2.25/span)}else{sar=makeSarcophagus(stoneMap,stoneNormal);sar.scale.setScalar(.86)}
      const px=cx+d[0]*(CELL/2-.62),pz=cz+d[1]*(CELL/2-.62);sar.position.set(px,0,pz);sar.rotation.y=d[0]?Math.PI/2:0;g.add(sar);
      for(const k of[-.7,0,.7]){maze.obstacles.push({x:px+(d[0]?0:k),z:pz+(d[1]?k:0),r:.5})}count.sarc=(count.sarc||0)+1;
      maze.coffins=(maze.coffins||[]).concat([{x:px,z:pz}]);
      if(M('coin-purse-spilled-gold')){const c=place(M('coin-purse-spilled-gold'),2.2);c.position.set(cx-d[0]*.2,0,cz-d[1]*.2);c.position.x+= d[1]?.9:0;c.position.z+= d[0]?.9:0;c.rotation.y=rnd()*6;g.add(c)}
      continue}
    if(nw>=1&&nw<=2&&r>=.2&&r<.24&&M('anubis')){const wi=walls.findIndex(Boolean);const d=nb[wi];const gd=makeAnubis(M('anubis'),stoneMap,stoneNormal);
      // gold eyes that glow only while the statue is watching the player
      const eyes=new THREE.Group();const eyeM=new THREE.MeshBasicMaterial({color:0xffc23a,fog:false});
      for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.02,8,6),eyeM);e.position.set(s*.06,2.02,.16);eyes.add(e)}
      eyes.visible=false;gd.add(eyes);
      const px=cx+d[0]*(CELL/2-.5),pz=cz+d[1]*(CELL/2-.5);gd.position.set(px,0,pz);const yaw0=Math.atan2(-d[0],-d[1]);gd.rotation.y=yaw0;g.add(gd);
      const ob={x:px,z:pz,r:.55};maze.obstacles.push(ob);
      maze.statues=(maze.statues||[]).concat([{x:px,z:pz,obj:gd,baseYaw:yaw0,obstacle:ob,eyes}]);count.statue++;continue}
    if(nw>=1&&nw<=2&&r>=.2&&r<.24){const wi=walls.findIndex(Boolean);const d=nb[wi];const st=new THREE.Group();
      const ped=new THREE.Mesh(new THREE.BoxGeometry(.95,.38,.82),dark);ped.position.y=.19;st.add(ped);
      // Use actual detailed statue GLBs instead of the old box-built placeholder figure.
      const statueModel=M(rnd()<.58?'stone-figure-red-bib':'stone-feline-guardian');
      if(statueModel){const h=statueModel.size.y||2.5;const figure=place(statueModel,2.35/h);figure.position.y=.38;st.add(figure)}
      else {const leg=new THREE.Mesh(new THREE.BoxGeometry(.5,1.0,.3),darkStone);leg.position.y=.85;st.add(leg);const tor=new THREE.Mesh(new THREE.BoxGeometry(.62,.75,.34),darkStone);tor.position.y=1.7;st.add(tor);const head=new THREE.Mesh(new THREE.BoxGeometry(.26,.28,.3),darkStone);head.position.y=2.35;st.add(head)}
      const px=cx+d[0]*(CELL/2-.45),pz=cz+d[1]*(CELL/2-.45);st.position.set(px,0,pz);st.rotation.y=Math.atan2(-d[0],-d[1]);g.add(st);maze.obstacles.push({x:px,z:pz,r:.48});count.statue++;continue}
    // jars (clustered near walls)
    if(nw>=1&&r>=.24&&r<.34&&M('standing-amphora')){const wi=walls.findIndex(Boolean),d=nb[wi];const n=1+Math.floor(rnd()*2);
      for(let k=0;k<n;k++){const t=rnd();const nm=t<.45?'standing-amphora':t<.7?'lying-amphora':'half-buried-storage-jar';if(!M(nm))continue;const sc=nm==='half-buried-storage-jar'?.42:nm==='lying-amphora'?1.15:1.25+rnd()*.3;
        const j=place(M(nm),sc);const along=(rnd()-.5)*1.6;const px=cx+d[0]*(CELL/2-.45-k*.5)+(d[1]!==0?along:0),pz=cz+d[1]*(CELL/2-.45-k*.5)+(d[0]!==0?along:0);j.position.set(px,0,pz);j.rotation.y=rnd()*6;g.add(j);maze.obstacles.push({x:px,z:pz,r:nm==='half-buried-storage-jar'?.45:.28});count.jar++}
      if(M('clay-oil-lamp')&&rnd()<.5){const l=place(M('clay-oil-lamp'),2.5);l.position.set(cx+(rnd()-.5)*.8,0,cz+(rnd()-.5)*.8);g.add(l)}continue}
    if(nw>=1&&r>=.24&&r<.34){const wi=walls.findIndex(Boolean),d=nb[wi];const n=1+Math.floor(rnd()*2);for(let k=0;k<n;k++){const j=new THREE.Mesh(jarG,rnd()<.5?clay:dark);const s=.9+rnd()*.7;j.scale.set(s,s,s);
      const px=cx+d[0]*(CELL/2-.3-k*.15)+(d[1]!==0?(rnd()-.5)*2:0)+(k?(rnd()-.5)*.4:0),pz=cz+d[1]*(CELL/2-.3-k*.15)+(d[0]!==0?(rnd()-.5)*2:0)+(k?(rnd()-.5)*.4:0);j.position.set(px,0,pz);j.rotation.z=rnd()<.25?(rnd()-.5)*1.4:0;g.add(j);maze.obstacles.push({x:px,z:pz,r:.2*s});count.jar++}continue}
    // sand patch on the floor, footprints, broken slabs, light shaft
    if(rnd()<.3){const m=new THREE.Mesh(sandPlane,decalM);m.rotation.x=-Math.PI/2;m.rotation.z=rnd()*6;m.position.set(cx+(rnd()-.5)*.6,.012,cz+(rnd()-.5)*.6);g.add(m)}
    if(rnd()<.28){const m=new THREE.Mesh(crackPlane,crackM);m.rotation.x=-Math.PI/2;m.rotation.z=rnd()*6;m.position.set(cx+(rnd()-.5)*.8,.014,cz+(rnd()-.5)*.8);g.add(m)}
    if(rnd()<.12&&(ns||ew)){const m=new THREE.Mesh(printPlane,printM);m.rotation.x=-Math.PI/2;m.rotation.z=ns?0:Math.PI/2;m.position.set(cx+(ns?(rnd()-.5)*.8:0),.016,cz+(ns?0:(rnd()-.5)*.8));g.add(m)}
    if(rnd()<.11&&nw<=2){const pd=makePuddle(rnd,.45+rnd()*.5);pd.position.set(cx+(rnd()-.5)*1.2,.02,cz+(rnd()-.5)*1.2);g.add(pd);maze.puddles.push({x:pd.position.x,z:pd.position.z});count.puddle=(count.puddle||0)+1}
    if(rnd()<.1&&nw>=1){const wi=walls.findIndex(Boolean),d=nb[wi];const bp=makeBonePile(rnd);bp.position.set(cx+d[0]*(CELL/2-.5)+(d[1]?(rnd()-.5)*1.4:0),0,cz+d[1]*(CELL/2-.5)+(d[0]?(rnd()-.5)*1.4:0));g.add(bp);count.bones=(count.bones||0)+1}
    if(rnd()<.08){const sl=new THREE.Mesh(slabG,dark);sl.position.set(cx+(rnd()-.5),.03,cz+(rnd()-.5));sl.rotation.set((rnd()-.5)*.25,rnd()*3,(rnd()-.5)*.25);sl.scale.set(.8+rnd()*.8,1,.8+rnd()*.7);g.add(sl);count.slab=(count.slab||0)+1}
    if(rnd()<.07&&nw<=2){const sh=new THREE.Mesh(shaftG,shaftM);sh.position.set(cx,H/2,cz);g.add(sh);maze.vis.shafts.push(sh);count.shaft=(count.shaft||0)+1;const pool=new THREE.Mesh(new THREE.CircleGeometry(.95,20),new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.set(cx,.02,cz);g.add(pool);maze.vis.shafts.push(pool)}
    if((ns||ew)&&rnd()<.1){const w=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.2),webM);w.position.set(cx+(rnd()-.5)*.8,H-.25,cz+(rnd()-.5)*.8);w.rotation.x=Math.PI/2.4;w.rotation.z=rnd()*6;g.add(w);maze.vis.webs.push(w);count.web++}
    // rubble + broken slabs
    if(r>=.34&&r<.5){const n=5+Math.floor(rnd()*7);for(let k=0;k<n;k++)rockPos.push([cx+(rnd()-.5)*2.2,.06,cz+(rnd()-.5)*2.2,.6+rnd()*1.2,rnd()*6]);count.rubble++}
    // sand drift banked against a wall
    if(nw>=1&&r>=.5&&r<.62){const wi=walls.findIndex(Boolean),d=nb[wi];const m=new THREE.Mesh(driftG,sandM);m.scale.set(d[0]?.9:1.3,.22,d[1]?.9:1.3);m.position.set(cx+d[0]*(CELL/2-.5),0,cz+d[1]*(CELL/2-.5));g.add(m);count.drift++}
    // cobweb in a corner (two adjacent walls)
    if(nw>=2&&r>=.62&&r<.82){for(let i=0;i<4;i++){if(walls[i]&&walls[(i+1)%4]){const a=nb[i],b=nb[(i+1)%4];const w=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),webM);w.position.set(cx+(a[0]+b[0])*(CELL/2-.04),H-.55,cz+(a[1]+b[1])*(CELL/2-.04));w.lookAt(cx,H-1,cz);g.add(w);maze.vis.webs.push(w);count.web++;break}}}
  }
  if(rockPos.length){const im=new THREE.InstancedMesh(rockG,dark,rockPos.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new THREE.Vector3();
    rockPos.forEach((p,i)=>{e.set(p[4],p[4]*2,p[4]*.5);q.setFromEuler(e);sc.set(p[3],p[3]*.6,p[3]);m.compose(new THREE.Vector3(p[0],p[1],p[2]),q,sc);im.setMatrixAt(i,m)});g.add(im)}
  scene.add(g);return{group:g,count,dispose(){scene.remove(g);g.traverse(o=>{if(o.geometry&&o.geometry!==jarG&&o.geometry!==rockG&&o.geometry!==driftG)o.geometry.dispose()})}};
}
