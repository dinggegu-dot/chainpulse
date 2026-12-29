"use strict";
(()=>{
  const {M,C,h,icon,tag,hint,button,iconButton,restore,link,day}=window.ChainUI;
  const stage=document.getElementById("stage");
  const nav=document.getElementById("navigation");
  const dialog=document.getElementById("method");
  const status=document.getElementById("feedback");
  const sections=new Map(C.sections.map(([id,name])=>[id,name]));
  const route=window.ChainRoute;
  const current=C.examples[1];
  const state={
    ...route.defaults,
    query:"",folded:new Set(),tool:"score",archetype:0,preset:1,
    points:current[1].slice(),checks:current[2].slice(),
    bus:{mode:"normal",t:0,focus:null,market:null,running:false},
    intraday:{open:false,period:15,elapsed:29}
  };
  const views={pulse:window.ChainMarket.view,chains:window.ChainResearch.mapPage,
    boundary:window.ChainResearch.dossier,skills:window.ChainLab.view};
  const cleanups=[];
  const dispose=fn=>cleanups.push(fn);
  const url=page=>route.url(state,page);
  function readURL(){
    return {...route.read(location.hash),query:"",folded:new Set()};
  }
  function align(patch){
    if(patch.entity){
      Object.assign(patch,route.selectRole(patch.entity));
    }else if(patch.node){
      Object.assign(patch,route.selection(patch.chain||state.chain,patch.node));
    }else if(patch.group&&patch.group!==state.group){
      Object.assign(patch,route.selectGroup(patch.group));
    }
  }
  function updateNav(){
    for(const a of nav.children){
      if(a.dataset.page===state.page)a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
      a.href=url(a.dataset.page);
    }
    document.title=sections.get(state.page)+" · 链脉 ChainPulse";
  }
  function render(mode,focusKey){
    for(const fn of cleanups.splice(0))fn();
    const view=views[state.page](state,{change,go,dispose});
    stage.replaceChildren(view);
    updateNav();
    if(mode==="navigate"){
      stage.focus({preventScroll:true});
      window.scrollTo(0,0);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
        view.animate([{opacity:.84,transform:"translateY(3px)"},{opacity:1,transform:"none"}],{duration:135,easing:"ease-out"});
    }else{
      restore(focusKey);
      const detail=mode&&document.getElementById("focus-"+mode);
      if(detail){
        const previous=detail.previousElementSibling;
        if(previous&&detail.getBoundingClientRect().top>=previous.getBoundingClientRect().bottom-5){
          detail.focus({preventScroll:true});
          detail.scrollIntoView({block:"start",behavior:"instant"});
        }
      }
    }
    status.textContent=state.page==="pulse"?window.ChainMarket.headline(M.frame(state.scene,state.day,state.n))+
      "，"+day(state.day)+"，"+state.n+" 日":view.querySelector("h1").textContent;
  }
  function change(patch,mode){
    const active=document.activeElement?.dataset.focus;
    align(patch);
    if(patch.entity&&state.page!=="chains"){patch.query="";patch.folded=new Set();}
    Object.assign(state,patch);
    const next=url(state.page);
    if(next!==location.hash)history.replaceState(null,"",next);
    render(mode,active);
  }
  function go(page,patch={}){
    align(patch);
    Object.assign(state,{page,query:"",folded:new Set()},patch);
    state.bus.running=false;
    const next=url(page);
    if(next!==location.hash)history.pushState(null,"",next);
    render("navigate");
  }
  for(const [id,name,mark] of C.sections){
    const a=h("a","nav-link",icon(mark,18),name);
    a.dataset.page=id;
    a.href="#"+id;
    a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      go(id);
    };
    nav.append(a);
  }
  document.querySelector(".brand").onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();go("pulse");
  };
  document.querySelector(".skip").onclick=e=>{e.preventDefault();stage.focus();};
  window.addEventListener("hashchange",()=>{
    if(location.hash==="#stage"){stage.focus();return;}
    Object.assign(state,readURL());
    state.bus.running=false;
    render("navigate");
  });
  window.addEventListener("pagehide",()=>{for(const fn of cleanups.splice(0))fn();});
  window.addEventListener("pageshow",event=>{if(event.persisted)render();});
  document.getElementById("source").append(icon("outside",15));
  const about=document.getElementById("about");
  about.prepend(icon("info",16));
  const top=h("h2","","如何读这组样本");
  top.id="method-title";
  dialog.append(h("div","section-head",top,iconButton("close","关闭说明",()=>dialog.close())),
    tag("合成行情 · 不接入交易账户","sample"),
    h("dl","definitions",[
      ["情境与日序","21 个虚构样本分成 7 组，每组 3 家。D01 至 D41 是演示序号。选择某日查看截至该日的滚动窗口。右边留白的刻度可以切换日期，曲线和成交柱都停在所选日。"],
      ["涨跌幅与基准","每天的涨跌输入单位为基点，100 个基点等于 1%。先逐个样本连乘计算区间表现，再取中位数、组内等权或用固定的期初权重汇总模拟基准。权重合计 100%，任一成分缺涨跌幅时，基准和贡献排名留空。"],
      ["参与度","涨跌分布用足期样本。比较家数与成交时，只用同时有区间涨跌幅和当日金额的样本。两项分母分别是这批样本的总家数和总金额，平盘也纳入。"],
      ["成交份额","分组表用该组当日已知成交额除以全部已知成交额。金额按示意单位表示。份额上升不能证明净流入。"],
      ["产业证据","产业树层级是第 1 至 4 层，产业化证据是 L1 研发至 L5 量产。事件级别、信源等级和兑现阶段分别记录。产业样板注明资料日，与行情日序独立。"],
      ["本地运行","切换条件只更新当前页面及链接中的演示参数。没有行情请求、持久化账户或交易功能。GitHub 链接会在新标签中打开。"]
    ].map(([term,text])=>[h("dt","",term),h("dd","",text)])),
    link("核对公开样例","/tree/main/examples"));
  about.onclick=()=>dialog.showModal();
  dialog.onclick=event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  };
  Object.assign(state,readURL());
  render();
})();
