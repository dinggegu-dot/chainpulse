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
    return {chain,node,entity:actor?.entity_id??null};
  }
  function selectRole(id){
    const actor=M.role(id);
    return selection(actor.sector,actor.node_id);
  }
  function read(hash){
    const [fragment,query]=hash.replace(/^#/,"").split("?");
    const fields=new URLSearchParams(query);
    const selected=(key,options)=>options.includes(fields.get(key))?fields.get(key):defaults[key];
    const chosen=M.role(fields.get("entity"));
    const chain=M.board(fields.get("chain"))?.sector_id||chosen?.sector||defaults.chain;
    const part=M.node(chain,fields.get("node"))?.node_id||
      (chosen?.sector===chain?chosen.node_id:M.roles.find(r=>r.sector===chain)?.node_id)||
      M.board(chain).chain_nodes[0].node_id;
    const d=Number(fields.get("day")),n=Number(fields.get("n"));
    return {
      page:pages.includes(fragment)?fragment:defaults.page,
      scene:selected("scene",M.scenes.map(r=>r.id)),
      group:selected("group",M.groups.map(r=>r.id)),
      sort:selected("sort",["label","mean","breadth","share"]),
      dir:fields.get("dir")==="1"?1:-1,
      plot:selected("plot",["return","width"]),
      tool:selected("tool",["score","bus","library"]),
      day:d>=1&&d<=M.sessions&&Number.isInteger(d)?d:M.sessions,
      n:[1,5,20].includes(n)?n:1,
      ...selection(chain,part)
    };
  }
  function url(s,page=s.page){
    const params=new URLSearchParams();
    for(const key of ["scene","day","n","plot","group","sort","dir","tool"]){
      if(s[key]!==defaults[key])params.set(key,s[key]);
    }
    if(s.entity){
      if(s.entity!==defaults.entity||page==="boundary"||page==="chains")params.set("entity",s.entity);
    }else{
      params.set("chain",s.chain);
      params.set("node",s.node);
    }
    const query=params.toString();
    return "#"+page+(query?"?"+query:"");
  }
  return Object.freeze({read,url,defaults,selection,selectRole});
})();
