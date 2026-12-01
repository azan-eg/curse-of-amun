// CURSE OF AMUN - Anubis statue and mummiform sarcophagus. Procedural bodies; the Anubis head is a CC0 glTF (models.codelove.in, "God Anubis Art", CC0 1.0).
import * as THREE from 'three';
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.7,metalness:0},o));
let cache=null;
function mats(stoneMap,stoneNormal){
  return cache||(cache={
    black:std({color:0x24211f,map:stoneMap,normalMap:stoneNormal,roughness:.38,metalness:.12}),
    plinth:std({color:0x8a7a62,map:stoneMap,normalMap:stoneNormal,roughness:.85}),
    gold:std({color:0xd8b25a,metalness:.9,roughness:.3,emissive:0x1c1200}),
    linen:std({color:0xd8c9a4,roughness:.95}),
    lapis:std({color:0x24509a,roughness:.5}),
    wood:std({color:0xcdb88a,roughness:.7}),
    dark:std({color:0x15120f,roughness:.5})});
}
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
export function makeAnubis(head,stoneMap,stoneNormal){
  const M=mats(stoneMap,stoneNormal),g=new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.0,.2,.85),M.plinth,0,.1,0));
  g.add(mesh(new THREE.BoxGeometry(1.04,.04,.89),M.gold,0,.2,0));
  // legs, left foot forward (striding pose)
  for(const [s,f] of [[-1,.1],[1,-.06]]){
    g.add(mesh(new THREE.CylinderGeometry(.09,.11,.62,14),M.black,s*.13,.55,f));
    g.add(mesh(new THREE.BoxGeometry(.17,.07,.34),M.black,s*.13,.255,f+.08));
    g.add(mesh(new THREE.TorusGeometry(.1,.018,8,16),M.gold,s*.13,.8,f).rotateX(Math.PI/2))}
  // shendyt kilt: tapered, pleated look from a lathe, pleats by gold belt and edge
  const kg=new THREE.CylinderGeometry(.245,.33,.52,24,1,false);const kilt=mesh(kg,M.linen,0,.98,0);kilt.scale.z=.62;g.add(kilt);
  for(let i=0;i<7;i++){const a=mesh(new THREE.BoxGeometry(.012,.5,.02),M.wood,-.18+i*.06,.98,.2);a.position.z=.62*.33*.9;a.rotation.x=.06;g.add(a)}
  const apron=mesh(new THREE.BoxGeometry(.13,.34,.02),M.gold,0,.95,.206);g.add(apron);for(let i=0;i<3;i++)g.add(mesh(new THREE.BoxGeometry(.13,.015,.025),M.lapis,0,.84+i*.1,.208));
  const belt=mesh(new THREE.TorusGeometry(.255,.03,8,28),M.gold,0,1.26,0);belt.rotation.x=Math.PI/2;belt.scale.y=.62;g.add(belt);
  // torso: broad shoulders tapering to the waist
  const tg=new THREE.CylinderGeometry(.27,.2,.62,24);const tor=mesh(tg,M.black,0,1.58,0);tor.scale.z=.55;g.add(tor);
  // arms: left down along the body, right bent to hold the was-scepter
  for(const s of[-1,1]){const sh=mesh(new THREE.SphereGeometry(.095,14,10),M.black,s*.27,1.84,0);g.add(sh);
    const ar=mesh(new THREE.CylinderGeometry(.065,.055,.5,12),M.black,s*.31,1.6,.02);ar.rotation.z=s*.05;g.add(ar);
    const arm=mesh(new THREE.TorusGeometry(.07,.016,8,14),M.gold,s*.31,1.52,.02);arm.rotation.x=Math.PI/2;g.add(arm);
    g.add(mesh(new THREE.SphereGeometry(.06,12,10),M.black,s*.31,1.33,.05))}
  const staff=mesh(new THREE.CylinderGeometry(.018,.018,1.9,8),M.gold,.32,1.17,.1);g.add(staff);
  g.add(mesh(new THREE.BoxGeometry(.06,.1,.06),M.gold,.32,2.12,.1));
  // usekh broad collar: stacked gold and lapis arcs
  for(let i=0;i<4;i++){const t=new THREE.TorusGeometry(.2+i*.045,.014,8,28,Math.PI);const c=mesh(t,i%2?M.lapis:M.gold,0,1.86-i*.04,.0);c.rotation.set(Math.PI*1.5,0,Math.PI);c.rotation.x=-Math.PI/2+.5;c.rotation.z=0;c.scale.y=.8;g.add(c)}
  const col=mesh(new THREE.CylinderGeometry(.22,.3,.08,24,1,true),M.gold,0,1.82,0.02);col.scale.z=.7;g.add(col);
  g.add(mesh(new THREE.CylinderGeometry(.07,.09,.12,12),M.black,0,1.93,0));
  // dorsal pillar behind the back, a hallmark of pharaonic statuary
  g.add(mesh(new THREE.BoxGeometry(.14,1.62,.1),M.black,0,1.11,-.24));
  // head model (jackal with long ears), scaled to a ~0.7m head and ears
  if(head){const h=head.scene.clone(true);const s=.44;h.scale.setScalar(s);const b=head.box;h.position.set(-(b.min.x+b.max.x)/2*s,1.82-b.min.y*s,-(b.min.z+b.max.z)/2*s+.0);
    h.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;const m=o.material.clone();const c=m.color;const em=m.emissive?m.emissive.r+m.emissive.g+m.emissive.b:0;
      if(em>.15){/* keep glowing eyes and lit details as they are */}
      else if(c&&c.g>c.r*1.3&&c.g>c.b*1.3){m.color=new THREE.Color(0xe9c25a);m.emissive=new THREE.Color(0x2a1a00)}
      else{m.color=new THREE.Color(0x231d17);m.roughness=.42;m.metalness=.1}
      o.material=m}});g.add(h)}
  g.userData.height=2.5;return g;
}
// Mummiform sarcophagus: base + extruded body-shaped lid with a painted canvas (face, wig, collar, wings, bands, glyphs). Head at +X.
function lidTexture(){
  const W=1024,H=320,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const gold='#d8b25a',lap='#24509a',red='#a8342a',ink='#1b1410';
  x.fillStyle='#d9c79c';x.fillRect(0,0,W,H);
  for(let i=0;i<400;i++){x.fillStyle=`rgba(120,90,50,${Math.random()*.08})`;x.fillRect(Math.random()*W,Math.random()*H,Math.random()*60+4,1+Math.random()*2)}
  const u=v=>v*W;
  // wig: lapis and gold stripes on the head end
  x.fillStyle=lap;x.beginPath();x.ellipse(u(.92),H/2,u(.1),H*.46,0,0,7);x.fill();
  x.strokeStyle=gold;x.lineWidth=5;for(let i=-4;i<=4;i++){x.beginPath();x.moveTo(u(.84),H/2+i*18);x.lineTo(u(.99),H/2+i*18);x.stroke()}
  // face
  x.fillStyle=gold;x.beginPath();x.ellipse(u(.925),H/2,u(.052),H*.27,0,0,7);x.fill();
  x.strokeStyle=ink;x.lineWidth=5;for(const s of[-1,1]){x.beginPath();x.ellipse(u(.945),H/2+s*30,12,6,0,0,7);x.stroke();x.fillStyle=ink;x.beginPath();x.ellipse(u(.945),H/2+s*30,4,4,0,0,7);x.fill();x.beginPath();x.moveTo(u(.935),H/2+s*30-14);x.lineTo(u(.96),H/2+s*30-14);x.stroke();x.beginPath();x.moveTo(u(.955),H/2+s*30);x.lineTo(u(.985),H/2+s*30+s*4);x.stroke()}
  x.beginPath();x.moveTo(u(.945),H/2-6);x.lineTo(u(.935),H/2+16);x.lineTo(u(.95),H/2+16);x.stroke();x.beginPath();x.moveTo(u(.925),H/2+50);x.lineTo(u(.935),H/2+50);x.stroke();
  // broad collar (bands)
  const cols=[gold,lap,red,gold,lap];for(let i=0;i<5;i++){x.strokeStyle=cols[i];x.lineWidth=11;x.beginPath();x.ellipse(u(.81),H/2,u(.045+i*.016),H*(.3+i*.02),0,-Math.PI/2,Math.PI/2,true);x.stroke()}
  // winged vulture/goddess wings across the chest
  x.fillStyle=lap;x.strokeStyle=gold;x.lineWidth=4;for(const s of[-1,1]){for(let i=0;i<5;i++){x.beginPath();x.moveTo(u(.68),H/2+s*(14+i*6));x.quadraticCurveTo(u(.62-i*.0),H/2+s*(70+i*14),u(.5-i*.02),H/2+s*(84+i*10));x.stroke()}}
  // hieroglyph column + bands down the body
  x.strokeStyle=ink;x.lineWidth=3;x.fillStyle=ink;
  const gl=(px,py,k)=>{x.save();x.translate(px,py);if(k===0){x.beginPath();x.arc(0,-6,7,0,7);x.stroke();x.beginPath();x.moveTo(0,1);x.lineTo(0,18);x.moveTo(-8,8);x.lineTo(8,8);x.stroke()}else if(k===1){x.beginPath();x.moveTo(-9,10);x.lineTo(0,-10);x.lineTo(9,10);x.closePath();x.stroke()}else if(k===2){x.beginPath();x.ellipse(0,0,10,5,0,0,7);x.stroke();x.beginPath();x.arc(0,0,2,0,7);x.fill()}else{x.beginPath();x.moveTo(-9,-8);x.quadraticCurveTo(0,-2,9,-8);x.moveTo(-9,2);x.quadraticCurveTo(0,8,9,2);x.stroke()}x.restore()};
  let k=0;for(let px=u(.62);px>u(.08);px-=34){gl(px,H/2,(k++)%4);}
  for(const s of[-1,1])for(let px=u(.6);px>u(.1);px-=44){gl(px,H/2+s*52,(k++)%4)}
  const bandAt=[.44,.34,.24,.14];bandAt.forEach((p,i)=>{x.fillStyle=i%2?lap:gold;x.fillRect(u(p),20,16,H-40);x.fillStyle=ink;x.fillRect(u(p)+16,20,3,H-40)});
  x.fillStyle=gold;x.fillRect(0,0,W,6);x.fillRect(0,H-6,W,6);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.repeat.set(.5,1/.62);t.offset.set(.5,.5);return t;
}
let lidT=null;
export function makeSarcophagus(stoneMap,stoneNormal){
  const M=mats(stoneMap,stoneNormal),g=new THREE.Group();lidT=lidT||lidTexture();
  const sh=new THREE.Shape();const f=v=>-v;
  sh.moveTo(f(-1),0);sh.lineTo(f(-1),.17);sh.bezierCurveTo(f(-.9),.22,f(-.4),.27,f(-.1),.3);sh.bezierCurveTo(f(.2),.31,f(.45),.3,f(.6),.28);sh.bezierCurveTo(f(.72),.26,f(.76),.2,f(.8),.16);sh.bezierCurveTo(f(.88),.2,f(.97),.2,f(1),.14);
  sh.lineTo(f(1),-.14);sh.bezierCurveTo(f(.97),-.2,f(.88),-.2,f(.8),-.16);sh.bezierCurveTo(f(.76),-.2,f(.72),-.26,f(.6),-.28);sh.bezierCurveTo(f(.45),-.3,f(.2),-.31,f(-.1),-.3);sh.bezierCurveTo(f(-.4),-.27,f(-.9),-.22,f(-1),-.17);sh.lineTo(f(-1),0);
  const eg=new THREE.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:true,bevelThickness:.14,bevelSize:.06,bevelSegments:6,curveSegments:16});eg.rotateX(-Math.PI/2);eg.translate(0,.3,0);
  g.add(mesh(new THREE.BoxGeometry(2.25,.3,.78),M.plinth,0,.15,0));
  g.add(mesh(new THREE.BoxGeometry(2.3,.05,.82),M.gold,0,.3,0));
  const lidM=std({color:0xf2e8d2,map:lidT,roughness:.62,metalness:.05});
  g.add(mesh(eg,lidM));
  // raised gold face mask on the head end
  const mask=mesh(new THREE.SphereGeometry(1,20,14),M.gold,.8,.7,0);mask.scale.set(.15,.08,.1);g.add(mask);
  g.userData.length=2.3;return g;
}
