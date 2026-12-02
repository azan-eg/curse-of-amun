// CURSE OF AMUN - CC0 glTF model loader (meshopt + KTX2). Falls back to null so procedural props are used.
import * as THREE from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {KTX2Loader} from '../vendor/loaders/KTX2Loader.js';
import {MeshoptDecoder} from '../vendor/libs/meshopt_decoder.module.js';
import {clone as skeletonClone} from '../vendor/loaders/SkeletonUtils.js';
export const MODEL_NAMES=['anubis','mummy','standing-amphora','lying-amphora','half-buried-storage-jar','handheld-torch','wall-torch-bracket','coin-purse-spilled-gold','clay-oil-lamp','vault-pillar','carved-limestone-sarcophagus','stone-figure-red-bib','stone-feline-guardian','explorer'];
export async function loadModels(renderer){
  const out={};const ktx=new KTX2Loader().setTranscoderPath('vendor/libs/basis/').detectSupport(renderer);
  const gl=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(MODEL_NAMES.map(async n=>{try{const g=await gl.loadAsync('models/'+n+'.glb');const b=new THREE.Box3().setFromObject(g.scene);
    g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});out[n]={scene:g.scene,box:b,size:b.getSize(new THREE.Vector3()),anims:g.animations||[]}}catch(e){console.warn('model failed',n,e);out[n]=null}}));
  ktx.dispose();return out;
}
// clone a model, scale uniformly by s, sit on the floor, centered on x/z
export function place(m,s=1){const c=skeletonClone(m.scene);const w=new THREE.Group();c.scale.setScalar(s);const cx=(m.box.min.x+m.box.max.x)/2*s,cz=(m.box.min.z+m.box.max.z)/2*s;c.position.set(-cx,-m.box.min.y*s,-cz);w.add(c);return w}
