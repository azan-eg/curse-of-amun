// CURSE OF AMUN - inventory bag: pickup log + counts. Rendering is DOM, logic stays here.
export class Inventory{
  constructor(){this.entries=[];this.counts={};this.flags={}}
  add(type,name,source,t){this.counts[type]=(this.counts[type]||0)+1;this.entries.push({name,source,t})}
  flag(k){this.flags[k]=true}
  has(k){return !!this.flags[k]}
  count(type){return this.counts[type]||0}
  render(el,fmtT){
    let h='';
    for(const e of this.entries)h+=`<div class="bagRow"><span>${e.name}</span><span class="bagSrc">${e.source} · ${fmtT(e.t)}</span></div>`;
    el.innerHTML=h;
  }
}
