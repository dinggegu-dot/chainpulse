"use strict";
window.ChainMarket = (() => {
  const {M,h,svg,icon,rate,signed,num,pct,tag,hint,scope,sceneControls,heading,button,labelled,day}=window.ChainUI;
  const {plot,mini}=window.ChainChart;
  const finite=Number.isFinite;
  function headline(f){
    if(f.day<f.n)return "所选日期还不足 "+f.n+" 日";
    if(f.missing)return `${f.missing} 家缺少可比涨跌幅，基准暂缺`;
    if(f.benchmark>0&&f.down>f.count/2)return `基准上涨，${f.down} 家样本下跌`;
    if(f.benchmark<0&&f.up>f.count/2)return `基准回落，${f.up} 家样本上涨`;
    if(f.up>f.count/2)return `${f.up} 家样本上涨，覆盖 ${pct(f.breadth)}`;
    if(f.down>f.count/2)return `${f.down} 家样本下跌，中位数 ${signed(f.median)}`;
    return `${f.up} 家上涨，${f.down} 家下跌`;
  }
  function marks(f){
    const strip=svg("svg",{class:"marks",viewBox:"0 0 "+(f.count*20-1)+" 20",preserveAspectRatio:"none","aria-hidden":true});
    const values=[...Array(f.up).fill("gain"),...Array(f.flat).fill("flat"),
      ...Array(f.down).fill("loss"),...Array(f.missing).fill("unknown")];
    values.forEach((value,i)=>strip.append(svg("rect",{x:i*20,y:1,width:16,height:18,rx:2,class:value})));
    return strip;
  }
  function participation(s,f){
    const gap=finite(f.amountBreadth)&&finite(f.pairedBreadth)?f.amountBreadth-f.pairedBreadth:null;
    const note=!finite(gap)?"没有足够的可比数据，暂不判断参与程度。":
      Math.abs(gap)<.005?"两种上涨占比在显示精度内一致。":
      `按成交额衡量，上涨占比${gap>0?"高出":"低了"} ${num(Math.abs(gap),2)} 个百分点。`;
    const count=v=>f.valid?v:"—";
    return h("aside","breadth",
      heading("涨跌分布",h("span","muted",s.n+" 日 · "+day(s.day))),
      h("div","big-ratio",h("strong","",pct(f.breadth)),h("span","",f.valid?"样本上涨":"暂无足期样本")),
      marks(f),
      h("div","counts",h("span","positive","涨 ",h("b","",count(f.up))),h("span","","平 ",h("b","",count(f.flat))),
        h("span","negative","跌 ",h("b","",count(f.down))),f.missing?tag("缺 "+f.missing,"warn"):null),
      h("div","pair",h("span","","上涨家数占比"),h("b","",pct(f.pairedBreadth,2))),
      h("div","pair",h("span","","上涨样本当日成交占比"),h("b","",pct(f.amountBreadth,2))),
      h("div","analysis",h("b","",f.paired+" / "+f.count+" 家可同时比较"),hint(note)));
  }
  function observations(s,f,change){
    const cols=[["label","样本组"],["mean",s.n+" 日等权"],["breadth","上涨 / 有效"],
      ["share","成交份额"],[null,"近 15 日"]];
    const top=cols.map(([key,text])=>{
      const th=h("th","");
      th.scope="col";
      if(key){
        const active=key===s.sort;
        const arrow=active?(s.dir===1?" ↑":" ↓"):null;
        if(active)th.setAttribute("aria-sort",s.dir===1?"ascending":"descending");
        const sort=button([text,arrow||icon("sort",12)],()=>change({sort:key,dir:active?-s.dir:key==="label"?1:-1}),
          "sort","sort-"+key);
        th.append(sort);
      }else th.append(text);
      return th;
    });
    const tbody=h("tbody","");
    for(const group of M.order(f.buckets,s.sort,s.dir)){
      const active=group.id===s.group;
      const choose=()=>change({group:group.id},"group");
      const first=button([h("i","group-mark "+group.id),group.label,icon("next",13)],choose,"pick-row","group-"+group.id);
      first.setAttribute("aria-pressed",String(active));
      const count=group.valid?group.up+" / "+group.valid:"—";
      const row=h("tr",active?"selected":"",h("th","",first),h("td","",rate(group.mean)),
        h("td","",count),h("td","",pct(group.share)),h("td","",mini(s,group.id)));
      row.addEventListener("click",event=>{
        if(!event.target.closest("button")&&!window.getSelection()?.toString())choose();
      });
      tbody.append(row);
    }
    return h("section","groups-table",heading("分组表现",h("small","muted",`${f.valid} / ${f.count} 家有区间涨跌幅`)),
      labelled(h("table","buckets",h("thead","",h("tr","",top)),tbody),"七组样本表现"),
      hint("等权与上涨家数只用足期样本。成交份额按当日有金额的 "+f.reported+" 家计算。小图为各组等权涨跌幅，纵轴独立。"));
  }
  function groupPanel(s,f,go){
    const g=f.buckets.find(b=>b.id===s.group);
    const back=button([icon("back"),"各组"],()=>{
      const row=document.querySelector('[data-focus="group-'+g.id+'"]');
      row?.focus({preventScroll:true});row?.scrollIntoView({block:"center"});
    },"quiet group-back");
    const header=h("div","section-head",h("h2","",h("i","group-mark "+g.id),g.label),back,rate(g.mean));
    const list=h("div","members",h("div","member head",h("span","","成员"),h("span","",s.n+" 日"),h("span","","当日成交")));
    for(const row of M.order(g.rows,"ret",-1)){
      const selected=M.role(row.id);
      const name=selected?button([row.name,icon("next",14)],()=>go("boundary",{entity:row.id}),"member-link","role-"+row.id):
        h("span","",row.name);
      list.append(h("div","member",name,rate(row.ret),h("span","",num(row.amount,0))));
    }
    const who=g.rows.map(r=>M.role(r.id)).find(Boolean);
    let note;
    if(who){
      const {part,idea}=M.research(who.entity_id);
      const action=button(["沿产业链核对",icon("arrow",16)],()=>go("chains",{chain:who.sector,node:who.node_id,entity:who.entity_id}),
        "accent-link","drill-"+who.entity_id);
      note=h("div","evidence-link",h("div","overline",icon("branch"),"第 "+part.node_depth+" 层 · "+who.label),
        h("h3","",idea.title+"？"),action);
    }else{
      note=h("div","evidence-link",h("h3","","市场对照组"),hint("本组没有绑定企业样板，价格不能补足产业化证据。"),
        button(["选择其他产业图谱",icon("arrow")],()=>go("chains"),"accent-link","explore"));
    }
    const panel=h("aside","group-detail",header,list,hint("当日成交覆盖 "+g.reported+" / "+g.count+
      "，按示意单位列示。带箭头的成员可打开档案。"),note);
    panel.id="focus-group";panel.tabIndex=-1;
    return panel;
  }
  function compare(s,go){
    const {group,rows,change}=M.comparison(s.scene,s.day,s.group);
    const hintText=finite(change)?"比前一天"+(Math.abs(change)<.005?"持平":(change>0?"增加 ":"减少 ")+
      num(Math.abs(change))+" 个百分点"):s.day===1?"首日没有可比前值":"成交覆盖不齐，暂停计算变化";
    const title=(group.chain?"链内传导":"组内对照")+" · "+group.label;
    const head=h("div","compare-row compare-head",["样本与环节","1 日","5 日","20 日","组内成交",group.chain?"最近一条证据":"证据"].map(t=>h("span","",t)));
    const list=rows.map(row=>{
      const {point,record}=row;
      const open=()=>go("chains",{chain:group.chain,node:point.node_id});
      const name=point?button([row.name,icon("next",14)],open,"member-link","compare-"+row.id):h("strong","",row.name);
      const label=h("div","compare-name",name,point?tag("第 "+point.node_depth+" 层","subtle"):null);
      const moves=row.returns.map((v,i)=>{
        const n=[1,5,20][i];
        return h("div",s.n===n?"focus-period":"",h("span","mobile-label",n+" 日"),rate(v));
      });
      const last=record?.trail.at(-1);
      const event=last?button([tag(last.evidence_stage==="NONE"?"待核":last.evidence_stage),
        h("span","",last.title),icon("arrow",14)],()=>go("boundary",{entity:row.id}),"event-link","record-"+row.id):
        h("span","muted",point?"只映射产品，缺企业证据":"未绑定产业样板");
      return h("div","compare-row",label,moves,h("div","",h("span","mobile-label","组内成交"),pct(row.amountShare)),
        h("div","compare-event",event));
    });
    return h("section","surface comparison",
      heading(title,tag(day(s.day)+" · 合成行情","sample")),
      hint("组内成交覆盖 "+group.reported+" / "+group.count+" 家。"+
        (finite(group.share)?"本组占当日已知成交额的 "+pct(group.share,2)+"，":"本组成交份额暂缺，")+hintText+"。"),head,list,
      hint(group.chain?"点击样本定位产品，点击事件查证据。层级表示产业树位置，涨跌不能证明订单沿链传递。事件按产业样板日展示。":
        "本组仅用于市场对照。组内成交按金额已知的样本计算。"));
  }
  function breakdown(f,go){
    const impact=M.attribution(f);
    if(!impact)return null;
    const {lead,ranked,balance}=impact;
    const describe=v=>(v>=.0005?"+":"")+num(v,3);
    const units=v=>describe(v)+" 个百分点";
    const showMember=row=>{
      const role=M.role(row.id);
      return role?button([row.name,icon("next",13)],()=>go("boundary",{entity:row.id,group:row.group}),
        "member-link","impact-"+row.id):h("span","",row.name);
    };
    const header=h("summary","attribution-head",
      h("span","overline",icon("spark",16),"基准拆解"),
      h("span","influence",h("b","",lead.name)," 权重 "+pct(lead.weight,0)+"，贡献 ",
        h("b","",units(lead.contribution)),"。其余 "+(f.count-1)+" 家合计 "+units(balance)+"。"),
      h("span","reveal","逐项核对",icon("down",14)));
    const head=h("tr","",["样本","期初权重",f.n+" 日涨跌","贡献（百分点）"].map(t=>h("th","",t)));
    const body=ranked.map(row=>h("tr","",h("th","",showMember(row)),h("td","",pct(row.weight,0)),
      h("td","",rate(row.ret)),h("td","",describe(row.contribution))));
    const total=h("tr","",h("th","","模拟基准"),h("td","","100%"),h("td","",signed(f.benchmark)),
      h("td","",describe(f.benchmark)));
    const detail=h("details","attribution",header,
      h("div","breakdown",hint("按贡献绝对值排序，每项贡献等于期初权重乘以区间涨跌幅。合计使用未舍入值。选择带箭头的样本可核对产业证据。"),
        labelled(h("table","impact",h("thead","",head),h("tbody","",body),h("tfoot","",total)),"模拟基准各成分贡献")));
    return detail;
  }
  function coverageNote(f){
    const gaps=[];
    if(f.missing&&f.day>=f.n)gaps.push(f.missing+" 家缺涨跌幅，模拟基准留空。");
    if(f.reported<f.count)gaps.push((f.count-f.reported)+" 家缺当日成交额，分组份额仅用已知金额。");
    if(gaps.length&&f.day>=f.n)gaps.push("参与度只用同一批 "+f.paired+" 家。");
    return gaps.join("");
  }
  function view(s,{change,go}){
    const f=M.frame(s.scene,s.day,s.n);
    const intro=scope("市场观察","合成行情 · 21 家",headline(f),sceneControls(s,change));
    const lead=h("section","surface overview",plot(s,change),participation(s,f),breakdown(f,go));
    const note=coverageNote(f);
    const message=note?h("div","notice",icon("info"),note):null;
    const deep=h("div","surface market-depth",observations(s,f,change),groupPanel(s,f,go));
    return h("div","view",intro,lead,message,deep,compare(s,go));
  }
  return {view,headline,coverageNote};
})();
