"use strict";
window.ChainUI = (() => {
  const M=window.ChainModel, C=window.ChainCopy;
  const github="https://github.com/dinggegu-dot/chainpulse";
  const iconPaths={
    pulse:"M2 13h5l4-9 4 16 3-7h4",
    branch:"M6 8v9a2 2 0 0 0 2 2h7M6 12h9M6 4a2 2 0 1 0 .01 0M17 10a2 2 0 1 0 .01 0M17 17a2 2 0 1 0 .01 0",
    case:"M3 6h7l2 2h9v12H3zM7 12h9m-9 4h6",
    blocks:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    arrow:"M4 12h15m-6-6 6 6-6 6",next:"m9 6 6 6-6 6",prev:"m15 6-6 6 6 6",
    down:"m6 9 6 6 6-6",back:"M20 12H5m6-6-6 6 6 6",
    info:"M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 11v6m0-10v.2",
    outside:"M7 17 18 6M8 6h10v10",close:"M6 6l12 12M6 18 18 6",
    search:"M18 10a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0m-2 6 5 5",
    line:"M3 18 9 9l4 4 8-10M3 21h18",calendar:"M4 5h16v16H4zM8 3v4m8-4v4M4 10h16",
    note:"M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4",
    check:"m4 12 5 5L20 6",minus:"M5 12h14",play:"M7 4v16l13-8z",pause:"M8 5v14M16 5v14",
    reset:"M4 11a8 8 0 1 1 2 7M4 4v7h7",spark:"M4 19V9m5 10V4m6 15v-7m5 7v-12",
    eye:"M2 12c6-10 14-10 20 0-6 10-14 10-20 0zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    alert:"M12 3 2 20h20zM12 9v4m0 3v.3",
    plus:"M4 12h16M12 4v16",sort:"M8 19V5M4 9l4-4 4 4m4-4v14m-4-4 4 4 4-4"
  };
  function h(tag,cls,...kids){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    node.append(...kids.flat(Infinity).filter(k=>k!=null&&k!==false));
    return node;
  }
  function svg(tag,attrs={},...kids){
    const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [attr,value] of Object.entries(attrs))node.setAttribute(attr,String(value));
    node.append(...kids.flat().filter(k=>k!=null));
    return node;
  }
  function icon(name,size=17){
    return svg("svg",{viewBox:"0 0 24 24",width:size,height:size,fill:"none",stroke:"currentColor",
      "stroke-width":1.8,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":true,class:"icon"},
      svg("path",{d:iconPaths[name]}));
  }
  function button(label,action,cls="plain",key=""){
    const node=h("button",cls,label);
    node.type="button";
    if(key)node.dataset.focus=key;
    node.addEventListener("click",action);
    return node;
  }
  function labelled(node,text){
    node.setAttribute("aria-label",text);
    return node;
  }
  function iconButton(name,title,action,key){
    const b=labelled(button(icon(name),action,"icon-button",key),title);
    b.title=title;
    return b;
  }
  function link(label,path,cls="text-link"){
    const a=h("a",cls,label,icon("outside",14));
    a.href=github+path;a.target="_blank";a.rel="noopener noreferrer";
    return a;
  }
  function choices(label,options,selected,onChange,key,cls=""){
    const group=labelled(h("div","choices "+cls),label);
    group.setAttribute("role","group");
    for(const [value,text] of options){
      const item=button(text,()=>{if(selected!==value)onChange(value);},"choice",key+"-"+value);
      item.setAttribute("aria-pressed",String(selected===value));
      group.append(item);
    }
    return group;
  }
  const num=(v,n=2)=>Number.isFinite(v)?(Math.abs(v)<0.5*10**-n?0:v).toLocaleString("zh-CN",
    {minimumFractionDigits:n,maximumFractionDigits:n}):"—";
  const pct=(v,n=1)=>Number.isFinite(v)?num(v,n)+"%":"—";
  const signed=(v,n=2)=>Number.isFinite(v)?(v>=0.5*10**-n?"+":"")+pct(v,n):"—";
  const tone=v=>!Number.isFinite(v)||v===0?"":v>0?"positive":"negative";
  const rate=(v,n=2)=>h("span","rate "+tone(v),signed(v,n));
  const day=d=>"D"+String(d).padStart(2,"0");
  const tag=(text,cls="")=>h("span","tag "+cls,text);
  const hint=(...text)=>h("p","muted",...text);
  const heading=(title,aside)=>h("div","section-head",h("h2","",title),aside);
  const evidence=s=>s.split("-").map(v=>C.stages[v]).join("至");
  function scope(title,label,text,controls){
    return h("header","page-title",h("div","",h("div","eyebrow",title,tag(label,"sample")),h("h1","",text)),controls);
  }
  function sceneControls(s,change){
    return choices("教学情境",M.scenes.map(o=>[o.id,o.label]),s.scene,scene=>change({scene}),"scene","scenario");
  }
  function roleChoices(s,choose){
    return choices("示范角色",M.roles.map(r=>[r.entity_id,r.label]),s.entity,choose,"entity","role-choices");
  }
  function restore(key){
    if(!key)return;
    const node=Array.from(document.querySelectorAll("[data-focus]")).find(n=>n.dataset.focus===key);
    const target=node&&!node.disabled&&!node.hidden?node:
      ["day-prev","day-next","jump-end"].includes(key)?document.querySelector(".day-range"):null;
    target?.focus({preventScroll:true});
  }
  return {M,C,h,svg,icon,button,labelled,iconButton,link,choices,num,pct,signed,tone,rate,day,
    tag,hint,heading,evidence,scope,sceneControls,roleChoices,restore};
})();
