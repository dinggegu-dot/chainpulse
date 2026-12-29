"use strict";
/* 地址里只有允许分享的演示条件。搜索词、评分、自定义核对和时钟不写入链接。 */
window.ChainRoute = (() => {
  const M=window.ChainModel;
  const pages=window.ChainCopy.sections.map(([id])=>id);
  const sample=M.roles[0];
  const defaults=Object.freeze({page:"pulse",scene:"narrow",day:M.sessions,n:1,plot:"return",sort:"mean",
    dir:-1,group:"compute",chain:sample.sector,node:sample.node_id,entity:sample.entity_id,tool:"score"});
  // 链和节点是事实来源。没有企业样板时清空档案，杜绝继承上一个节点的风险或证据。
  function selection(chain,node){
    const actor=M.roles.find(r=>r.sector===chain&&r.node_id===node);
    const group=M.groups.find(g=>g.chain===chain).id;
    return {group,chain,node,entity:actor?.entity_id??null};
  }
  function selectRole(id){
    const actor=M.role(id);
    return selection(actor.sector,actor.node_id);
  }
  function selectGroup(id){
    const g=M.groups.find(g=>g.id===id);
    if(!g.chain)return {group:id,chain:null,node:null,entity:null};
    const first=M.roles.find(r=>r.sector===g.chain);
    return selection(g.chain,first?.node_id||M.board(g.chain).chain_nodes[0].node_id);
  }
  function read(hash){
    const [fragment,query]=hash.replace(/^#/,"").split("?");
    const fields=new URLSearchParams(query);
    const selected=(key,options)=>options.includes(fields.get(key))?fields.get(key):defaults[key];
    const chosen=M.role(fields.get("entity"));
    const linked=M.board(fields.get("chain"))?.sector_id||chosen?.sector;
    const group=M.groups.find(g=>g.id===fields.get("group"))?.id;
    // 旧链接有时同时含有新分组与旧角色。市场页优先分组，图谱和档案优先实体。
    const context=linked&&(fragment!=="pulse"||!group)?M.groups.find(g=>g.chain===linked).id:group||defaults.group;
    let active=selectGroup(context);
    if(active.chain){
      const part=M.node(active.chain,fields.get("node"));
      if(part)active=selection(active.chain,part.node_id);
      else if(chosen?.sector===active.chain)active=selectRole(chosen.entity_id);
    }
    const d=Number(fields.get("day")),n=Number(fields.get("n"));
    return {
      page:pages.includes(fragment)?fragment:defaults.page,
      scene:selected("scene",M.scenes.map(r=>r.id)),
      sort:selected("sort",["label","mean","breadth","share"]),
      dir:fields.get("dir")==="1"?1:-1,
      plot:selected("plot",["return","width"]),
      tool:selected("tool",["score","bus","library"]),
      day:d>=1&&d<=M.sessions&&Number.isInteger(d)?d:M.sessions,
      n:[1,5,20].includes(n)?n:1,
      ...active
    };
  }
  function url(s,page=s.page){
    const params=new URLSearchParams();
    for(const key of ["scene","day","n","plot","group","sort","dir","tool"]){
      if(s[key]!==defaults[key])params.set(key,s[key]);
    }
    if(s.entity){
      if(s.entity!==defaults.entity||page==="boundary"||page==="chains")params.set("entity",s.entity);
    }else if(s.chain){
      params.set("chain",s.chain);
      params.set("node",s.node);
    }
    const query=params.toString();
    return "#"+page+(query?"?"+query:"");
  }
  return Object.freeze({read,url,defaults,selection,selectRole,selectGroup});
})();
