"use strict";
window.ChainLab = (()=>{
  const {C,M,h,icon,choices,scope,button,link,tag,hint,heading,labelled}=window.ChainUI;
  function scorecard(s,change){
    const result=h("div","score-result");
    result.setAttribute("role","status");
    function recalculate(){
      const r=M.score(s.points,s.checks);
      const edited=s.points.some((v,i)=>v!==C.examples[s.preset][1][i])||
        s.checks.some((v,i)=>v!==C.examples[s.preset][2][i]);
      for(const [i,pick] of Array.from(presets.children).entries())
        pick.setAttribute("aria-pressed",String(i===s.preset&&!edited));
      summary.textContent=edited?"已修改「"+C.examples[s.preset][0]+"」。恢复预设可还原评分和独立复核。":
        "分数用于同口径比较。调整分数后，还要单独核对七项条件。";
      const title=r.stopped.length?"存在关键短板":r.missing.length?"证据未齐":"未标记关键短板";
      const issue=r.stopped.length?r.stopped.map(i=>C.gates[i]).join("、")+"接近零。":"";
      const missing=r.missing.length?r.missing.map(i=>C.gates[i]).join("、")+"待核。":"";
      result.replaceChildren(h("div","score-top",h("strong","",r.total,h("small",""," / 100")),
        tag(title,r.stopped.length?"stop":r.missing.length?"warn":"")),
        hint(issue+missing||"各项状态由使用者标注。未标记短板也不能推出投资结论。"));
    }
    const values=C.dimensions.map(([name,max,desc],i)=>{
      const input=labelled(h("input",""),name);
      input.type="range";input.min="0";input.max=String(max);input.value=String(s.points[i]);input.step="1";
      const out=h("output","",input.value+" / "+max);
      input.oninput=()=>{
        out.textContent=input.value+" / "+max;
        s.points[i]=Number(input.value);
        recalculate();
      };
      return h("label","score-row",h("span","",h("b","",String.fromCharCode(65+i)+" · "+name),hint(desc)),input,out);
    });
    const checks=C.gates.map((gate,i)=>{
      const select=labelled(h("select",""),gate);
      for(const [v,label] of [["unknown","待核"],["yes","有依据"],["zero","接近零"]])
        select.append(new Option(label,v));
      select.value=s.checks[i];
      select.onchange=()=>{s.checks[i]=select.value;recalculate();};
      return h("label","risk-line",gate,select);
    });
    const reset=i=>change({preset:i,points:C.examples[i][1].slice(),checks:C.examples[i][2].slice()});
    const summary=hint("");
    const presets=choices("教学预设",C.examples.map(([name],i)=>[i,name]),null,reset,"preset","small");
    recalculate();
    return h("section","surface score-layout",
      h("div","tool-pane",heading("八项评分",button([icon("reset",15),"恢复预设"],()=>reset(s.preset),"quiet","reset-score")),
        presets,summary,
        values,link("对照 100 分评分卡","/blob/main/skills/a-share-industrial-chain-selection/references/scorecard.md")),
      h("div","tool-pane",heading("七项独立复核"),result,
        hint("各条件相乘时，任一项接近零都会影响结果。这里按证据手动判断，不从八项分数自动推导。"),checks));
  }
  function sampling(s,change,dispose){
    const bus=s.bus;
    const picker=choices("采样模式",Object.entries(C.bus).map(([id,[text]])=>[id,text]),bus.mode,
      mode=>change({bus:{...s.bus,mode,running:mode!=="sleep"&&s.bus.running}}),"bus","small");
    const clock=h("span","meter-clock"),screen=h("div","bus-screen");
    const pause=button("",()=>change({bus:{...s.bus,running:!s.bus.running}}),"primary","clock");
    pause.append(icon(bus.running?"pause":"play"),bus.running?"暂停":"播放");
    const step=button(["推进 15 秒",icon("next")],()=>advance(15),"secondary","step");
    step.disabled=pause.disabled=bus.mode==="sleep";
    const reset=button("重置",()=>change({bus:{...s.bus,t:0,market:null,focus:null,running:false,aligned:false}}),"quiet","restart-bus");
    function advance(interval){
      for(let i=0;i<interval;i++)s.bus=M.tick(s.bus);
      const {t,market,focus,mode}=s.bus;
      clock.textContent="T + "+t+" s";
      const last=tick=>tick==null?"无帧":"T + "+tick+" s";
      const age=(tick,paused)=>tick==null?"等待采样":(paused?"已停采 · ":"")+("距今 "+(t-tick)+" 秒");
      screen.replaceChildren(
        h("div","",h("span","","焦点最新帧"),h("strong","",last(focus)),h("span","",age(focus,mode==="sleep"))),
        h("div","",h("span","","全体最新帧"),h("strong","",last(market)),h("span","",age(market,mode==="sleep"||mode==="background"))),
        h("div","",h("span","","保留帧数"),h("strong","",Number(market!=null)+Number(focus!=null)+" / 2")));
    }
    advance(0);
    if(bus.running&&bus.mode!=="sleep"){
      const timer=setInterval(()=>{if(!document.hidden)advance(1);},1000);
      dispose(()=>clearInterval(timer));
    }
    return h("section","surface tool-pane",heading("双速采样演示",tag("逻辑时钟 · 离线","sample")),
      picker,hint(C.bus[bus.mode][1]+" 每种采样只保留最后一帧。离开当前页面或隐藏标签时暂停演示。"),
      h("div","simulator",h("div","section-head",clock,tag(bus.running?"播放中":"已暂停","subtle")),
        screen,h("div","button-row",pause,step,reset)),
      bus.mode==="adjust"?alignment(s):null,
      h("h3","","一天的四种工作方式"),h("div","workflow",C.work.map(([time,label,question])=>
        h("div","",tag(time,"subtle"),h("h3","",label),hint(question)))),
      hint("示范的是覆盖旧帧和切换采样频率。这里没有实时行情，也不报告服务器延迟或内存占用。"));
  }
  function alignment(s){
    const panel=h("div","callout basis");
    const result=h("p","");
    result.setAttribute("role","status");
    const toggle=button("核实可比昨收",()=>render(toggle.getAttribute("aria-pressed")!=="true"),"secondary","align");
    function render(ready){
      s.bus.aligned=ready;
      const value=M.priceChange(10.50,ready?10:null);
      result.textContent="最新价 10.50 · 可比昨收 "+(ready?"10.00":"待核")+" · 涨跌幅 "+window.ChainUI.signed(value);
      toggle.setAttribute("aria-pressed",String(ready));
      toggle.textContent=ready?"撤回校准":"核实可比昨收";
    }
    render(s.bus.aligned===true);
    panel.append(h("h3","","昨收口径练习"),hint("假设发生除权，原始收盘价 20.00 已不可比。核对后只采用演示用参考价。"),
      result,toggle);
    return panel;
  }
  function exportInstructions(){
    const command="mkdir -p .agents && mkdir .agents/skills && cp -R "+
      C.skills.map(([key])=>"skills/"+key).join(" ")+" .agents/skills/";
    const block=h("pre","",h("code","",command));
    const status=h("span","muted");
    status.setAttribute("role","status");
    const copy=button("复制命令",async()=>{
      try{
        await navigator.clipboard.writeText(command);
        status.textContent="已复制，尚未执行。";
      }catch{
        const range=document.createRange();
        range.selectNodeContents(block);
        const selection=window.getSelection();
        selection.removeAllRanges();selection.addRange(range);
        status.textContent="已选中命令，可手动复制。";
      }
    },"secondary");
    return h("details","compact-details",h("summary","","在新工作区使用这三个 Skill"),
      hint("先检查说明与权限。以下命令用于 macOS 或 Linux 上的新仓库副本，在仓库根目录手动执行。已存在 .agents/skills 时会停止，避免覆盖已有内容。"),
      block,h("div","button-row",copy,status),link("查看目录说明","/blob/main/skills/README.md"));
  }
  function library(s,change){
    const info=C.industries[s.archetype];
    return h("div","",
      h("section","surface tool-pane",heading("三套研究 Skill"),
        h("div","library",C.skills.map(([key,name,task,schema],index)=>
          h("article","",h("span","overline","0"+(index+1)),h("h3","",name),hint(task),
            h("div","button-row",link("查看 Skill","/blob/main/skills/"+key+"/SKILL.md"),
              link("字段约定","/blob/main/skills/"+key+"/references/"+schema))))),
        exportInstructions()),
      h("section","surface tool-pane",heading("六类行业原型"),
        choices("行业原型",C.industries.map(([id,name],i)=>[i,name]),s.archetype,archetype=>change({archetype}),"archetype","small"),
        h("div","callout",h("h3","",info[2]),hint(info[3]))));
  }
  function view(s,api){
    const title=scope("研究工具","开源方法","研究工具",
      choices("工具类别",[["score","评分卡"],["bus","采样演示"],["library","Skill 库"]],
        s.tool,tool=>api.change({tool,bus:{...s.bus,running:false}}),"tool","scenario"));
    const pane=s.tool==="score"?scorecard(s,api.change):s.tool==="bus"?sampling(s,api.change,api.dispose):library(s,api.change);
    return h("div","view",title,pane);
  }
  return {view};
})();
