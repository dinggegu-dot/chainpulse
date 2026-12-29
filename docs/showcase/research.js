"use strict";
window.ChainResearch = (() => {
  const {M,C,h,icon,button,iconButton,labelled,link,choices,tag,hint,heading,scope,
    sceneControls,roleChoices,evidence,day,num,signed,rate}=window.ChainUI;
  function tree(s,items,choose){
    const byParent=new Map();
    for(const n of items){
      if(!byParent.has(n.parent_node_id))byParent.set(n.parent_node_id,[]);
      byParent.get(n.parent_node_id).push(n);
    }
    const field=labelled(h("input","tree-input"),"搜索产品、材料或设备");
    field.type="search";field.placeholder="搜索产品、材料或设备";field.value=s.query;
    field.dataset.focus="tree-search";
    const total=h("span","muted"),content=h("div","tree-content");
    const locate=button("定位当前节点",()=>{
      field.value="";
      for(const n of M.path(s.chain,s.node))s.folded.delete(n.node_id);
      update();
      window.ChainUI.restore("node-"+s.node);
      content.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:"nearest"});
    },"quiet");
    total.setAttribute("role","status");
    const clear=button("清除",()=>{
      field.value="";field.focus();update();
    },"quiet");
    function update(){
      const key=field.value.trim().toLowerCase();
      s.query=field.value;
      clear.hidden=!key;
      const hits=items.filter(r=>[r.name,r.layer_name,r.bottleneck].join(" ").toLowerCase().includes(key));
      const matches=new Set(hits.map(n=>n.node_id));
      const keys=new Set(hits.flatMap(n=>M.path(s.chain,n.node_id).map(k=>k.node_id)));
      total.textContent=key?hits.length+" 项匹配":items.length+" 个节点";
      function branch(parent=null){
        const list=h("ul","tree-list");
        for(const row of byParent.get(parent)||[]){
          const id=row.node_id;
          if(!keys.has(id))continue;
          const nested=byParent.has(id);
          const folded=!key&&s.folded.has(id);
          const label=button([h("span","depth",String(row.node_depth)),h("span","node-title",row.name),
            M.roles.some(r=>r.node_id===id&&r.sector===s.chain)?icon("case",15):null],
            ()=>choose(row),"node"+(matches.has(id)?"":" context"),"node-"+id);
          label.setAttribute("aria-pressed",String(s.node===id));
          label.title="第 "+row.node_depth+" 层 · "+row.name;
          const line=h("div","node-line",label);
          if(nested&&!key){
            const toggle=iconButton(folded?"next":"down",(folded?"展开":"收起")+row.name,()=>{
              if(folded)s.folded.delete(id);else s.folded.add(id);
              update();
              window.ChainUI.restore("fold-"+id);
            },"fold-"+id);
            toggle.setAttribute("aria-expanded",String(!folded));
            line.append(toggle);
          }
          list.append(h("li","",line,nested&&!folded?branch(id):null));
        }
        return list;
      }
      content.replaceChildren(keys.size?branch():hint("无匹配节点，请换一个产品名或清除搜索。"));
      locate.hidden=Boolean(content.querySelector('[aria-pressed="true"]'));
    }
    field.oninput=update;
    update();
    return h("section","tree",heading("产品与上游",total),h("div","finder",icon("search"),field,clear),
      content,locate,hint("圆点数字表示树的层级。文件夹表示该环节有示范角色。"));
  }

  function breadcrumbs(path,choose){
    return h("div","crumbs",path.map((item,i)=>[i?icon("next",13):null,
      button(item.name,()=>choose(item),"crumb","crumb-"+item.node_id)]));
  }
  function mapPage(s,{change,go}){
    const chain=M.board(s.chain);
    const pick=row=>{
      for(const part of M.path(s.chain,row.node_id))s.folded.delete(part.node_id);
      change({node:row.node_id},"part");
    };
    const select=choices("产业链",M.chains.map(c=>[c.sector_id,M.sectorName(c.sector_id)]),s.chain,id=>{
      const role=M.roles.find(r=>r.sector===id);
      change({chain:id,node:role.node_id,entity:role.entity_id,query:"",folded:new Set()});
    },"chain","scenario");
    if(!chain){
      const group=M.groups.find(g=>g.id===s.group);
      return h("div","view",scope("产业图谱","市场对照组",group.label,select),
        h("section","surface tool-pane",heading("这个分组未绑定产业图谱"),
          hint("可以返回市场继续核对组内表现，或从上方切换到已有的产业样板。"),
          button([icon("back"),"返回市场观察"],()=>go("pulse"),"accent-link","back-to-market")));
    }
    const current=M.node(s.chain,s.node);
    const actor=M.roles.find(r=>r.node_id===current.node_id&&r.sector===s.chain);
    const primary=chain.main_contradictions.find(c=>c.priority==="primary");
    const title=scope("产业图谱","公开样板 · "+chain.asof,M.sectorName(s.chain),select);
    const path=M.path(s.chain,s.node);
    const back=button([icon("back",15),"返回节点列表"],()=>{
      const selected=document.querySelector('.tree [aria-pressed="true"]')||document.querySelector(".tree-input");
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:"center"});
    },"quiet tree-back");
    const box=h("article","node-detail",back,
      breadcrumbs(path,pick),
      h("div","eyebrow","第 "+current.node_depth+" 层",tag(current.layer_name||"产品节点")),
      h("h2","part-title",current.name),
      h("div","data-pair",h("div","",h("span","muted","环节产业化阶段"),
        h("b","",current.stage+" · "+evidence(current.stage))),
        h("div","",h("span","muted","利润留存判断"),h("b","",C.quality[current.profit_retention]))),
      h("h3","","卡在哪里"),h("p","",current.bottleneck),
      h("h3","","替代与供给"),h("p","",current.localization_rate||"尚无补充材料。"),
      actor?h("section","callout",h("div","overline",icon("case"),actor.label," · "+actor.evidence_level),
        h("h3","",M.research(actor.entity_id).idea.title+"？"),hint(actor.falsification),
        button(["查看证据与风险",icon("arrow")],()=>go("boundary",{entity:actor.entity_id}),"primary","to-role")):
        h("div","callout",h("h3","","这个环节没有企业样板"),hint("可以查约束与上游关系。只有产品映射，无法确认企业的订单或收入。")),
      h("details","compact-details",h("summary","","整条链的判断依据"),
        chain.main_contradictions.map(c=>h("div","constraint",h("strong","",c.title),
          h("p","",c.constraint),hint("观察 "+c.leading_indicator),hint("条件变化 "+c.shift_condition)))));
    box.id="focus-part";box.tabIndex=-1;
    return h("div","view",title,
      h("section","question-band",icon("branch",23),h("div","",h("strong","",primary.title),hint(primary.constraint))),
      h("div","surface map-layout",tree(s,chain.chain_nodes,pick),box));
  }

  function risk(s,record,row){
    const flags=record.company.risk;
    const frame=M.frame(s.scene,s.day,s.n);
    const group=frame.buckets.find(group=>group.id===row.group);
    const state=M.assessment(flags,row.daily,row.amount,group.protocolShare);
    const flagsText=flags.map((v,i)=>h("li","risk-line",C.risk[i],tag(v==null?"待核":v?"命中":"未命中",
      v==null?"warn":v?i<2?"stop":"warn":"subtle")));
    const message={
      REDACTED:"客观检查已完成。公开接口保留判断，不输出交易信号。",
      BLOCKED_BY_RISK:"命中前两项中的硬约束。即使其他信息不全，也先标记风险。",
      INSUFFICIENT_DATA:"行情或风险信息不完整。先补足同一时点的数据。"
    };
    const summary={entity_id:row.id,session:day(s.day),daily_return_pct:row.daily==null?null:Number(row.daily.toFixed(6)),
      window_days:s.n,window_return_pct:row.ret==null?null:Number(row.ret.toFixed(6)),turnover:row.amount,
      node_id:record.part.node_id,evidence:record.who.evidence_level,
      known_group_share_pct:group.share==null?null:Number(group.share.toFixed(6)),
      market_turnover_coverage:[frame.reported,frame.count],group_turnover_coverage:[group.reported,group.count],
      macro_camp_share_pct:group.protocolShare==null?null:Number(group.protocolShare.toFixed(6)),flags,state,confidence:null};
    return h("div","risk",
      heading("客观风险核对",tag(day(s.day)+" · 合成示例","sample")),
      h("ul","risks",flagsText),hint("前两项是硬约束，解禁、减持为核查提示。未知项不视作通过。"),
      h("div","daily-check","当日涨跌 ",rate(row.daily)," · 当日成交 "+num(row.amount,0)),
      hint("协议按当日数据核对，切换图中区间不改变当日风险状态。"),
      group.protocolShare==null?hint("成交覆盖 "+frame.reported+" / "+frame.count+
        "，无法核对全样本成交份额，协议保留空值。"):null,
      h("div","decision "+state,h("div","overline","BYOS · 参考状态"),h("code","",state),h("p","",message[state])),
      h("details","compact-details",h("summary","","查看本次演示字段"),
        hint("以下是页面读数与状态摘要。完整 Python 输入还要校验时区、节点和价格口径。"),
        h("pre","",JSON.stringify(summary,null,2))),
      link("BYOS 协议源码","/blob/main/interfaces/signal_plugin_protocol.py"));
  }
  function dossier(s,{go,change}){
    const record=M.research(s.entity);
    if(!record){
      const node=M.node(s.chain,s.node);
      const group=M.groups.find(g=>g.id===s.group);
      return h("div","view",scope("观察档案","未绑定样板",node?"这个环节还没有企业档案":"对照组没有企业档案",sceneControls(s,change)),
        h("section","surface tool-pane",heading(node?.name||group.label),
          hint((node?"当前节点可查产品与约束。":"本组仅用于市场对照。")+"要核对行情、事件和风险，请选择下方的示范角色。"),
          button([icon("back"),node?"返回"+group.label:"返回市场观察"],()=>go(node?"chains":"pulse"),"accent-link","back-to-part")),
        roleChoices(s,entity=>change({entity})));
    }
    const {who,part,idea,trail}=record;
    const row=M.frame(s.scene,s.day,s.n).rows.find(r=>r.id===s.entity);
    const title=scope("观察档案","示范角色",who.label,sceneControls(s,change));
    const path=button([icon("branch"),M.sectorName(who.sector)," · 第 "+part.node_depth+" 层",icon("arrow",15)],
      ()=>go("chains",{chain:who.sector,node:who.node_id,query:"",folded:new Set()}),"accent-link","to-part");
    const fact=h("div","dossier-title",h("div","",path,h("h2","",who.product)),tag(who.evidence_level+" · "+evidence(who.evidence_level)));
    const states=h("ul","states",Object.entries(C.statuses).map(([id,text])=>h("li",idea.status===id?"current":"",text)));
    const events=trail.map(e=>h("article","event",h("div","event-title",
      h("time","",e.published_day),tag(C.statuses[e.reviewed_status]),h("b","",e.title)),
      hint(e.source_name+" · "+C.authority[e.source_authority]+" · "+e.grade+" 级事件"),
      h("p","",e.summary),h("div","steps",C.steps.map(([code,name])=>
        h("span",e.evidence_stage===code?"current":"",code+" "+name))),
      e.evidence_stage==="NONE"?hint("尚未落到可核实的兑现阶段。"):null));
    const thesis=h("article","thesis",
      heading("研究假设",tag("产业样板 · "+M.board(who.sector).asof,"subtle")),
      h("h3","",idea.title+"？"),h("p","",idea.premise),
      states,hint("高亮为当前判断。下方记录按发布时间排列，产业样板日期与行情日序独立。"),
      h("h3","","证据与判断变化"),h("p","",who.evidence_summary),h("div","trail",events),
      h("h3","","下次要核实"),h("ul","watch",idea.watch_triggers.map(t=>h("li","",t))),
      h("div","falsify",h("strong","","什么会推翻判断"),h("p","",idea.falsification)));
    return h("div","view",title,roleChoices(s,entity=>change({entity})),
      h("section","surface dossier",h("div","case-main",fact,window.ChainChart.plot(s,change,s.entity),
        h("div","foot-note",hint("图上每个点是该日的区间表现，成交柱按同一日序排列。金额只用示意单位。"),
          window.ChainIntraday.practice(s,row))),
        risk(s,record,row)),h("section","surface",thesis));
  }
  return {mapPage,dossier};
})();
