"use strict";
/* 走势图与读数共用同一序列。缺值时开始新路径，不插值。 */
window.ChainChart = (() => {
  const {M,h,svg,icon,choices,button,labelled,iconButton,pct,signed,day,num}=window.ChainUI;
  const finite=Number.isFinite, width=800, height=204, pad=8;
  const x=(i,count)=>pad+i*(width-2*pad)/(count-1);

  function path(points,getX,getY){
    let d="",drawing=false;
    points.forEach((v,i)=>{
      if(!finite(v)){drawing=false;return;}
      d+=(drawing?"L":"M")+getX(i).toFixed(2)+" "+getY(v).toFixed(2);
      drawing=true;
    });
    return d;
  }
  function bounds(values){
    const valid=values.filter(finite);
    const lo=Math.min(0,...valid), hi=Math.max(0,...valid);
    const rough=(hi-lo||1)/4;
    const size=10**Math.floor(Math.log10(rough));
    const step=([1,1.5,2,2.5,3,4,5,6,8,10].find(k=>k*size>=rough)||10)*size;
    const start=Math.floor(lo/step)*step;
    return [start,start+Math.max(4,Math.ceil((hi-start)/step))*step];
  }
  function series(s,entity){
    // 后面的日期只保留选日刻度，读数、缩放和悬停范围都截到当前时点。
    const rows=Array.from({length:s.day},(_,i)=>M.frame(s.scene,i+1,s.n));
    if(entity){
      const samples=rows.map(r=>r.rows.find(x=>x.id===entity));
      return {titles:[M.role(entity).label,"模拟基准"],a:samples.map(m=>m.ret),b:rows.map(r=>r.benchmark),
        bars:samples.map(m=>m.amount),format:signed,label:"区间涨跌幅"};
    }
    if(s.plot==="width"){
      return {titles:["上涨家数占比","上涨样本当日成交占比"],a:rows.map(r=>r.pairedBreadth),
        b:rows.map(r=>r.amountBreadth),format:pct,label:"同样本参与度",range:[0,100]};
    }
    return {titles:["模拟基准","样本中位数"],a:rows.map(r=>r.benchmark),b:rows.map(r=>r.median),
      format:signed,label:"区间涨跌幅"};
  }
  function plot(s,change,entity=null){
    const {a,b,titles,format,label,range,bars}=series(s,entity);
    const count=M.sessions, chosen=s.day-1, [low,high]=range||bounds([...a,...b]);
    const getX=i=>x(i,count);
    const getY=v=>pad+(height-2*pad)*(high-v)/(high-low);
    const canvas=svg("svg",{viewBox:`0 0 ${width} ${height}`,preserveAspectRatio:"none","aria-hidden":"true"});
    const legend=(name,value,kind)=>h("div","legend-stat",h("span","legend-label",h("i",kind),name),
      h("strong","",format(value)));
    const labels=h("div","axis-y");
    for(let j=0;j<=4;j++){
      const value=high-(high-low)*j/4,y=getY(value);
      labels.append(h("span","",pct(value,range?0:Math.abs(high-low)<1?2:1)));
      canvas.append(svg("line",{x1:pad,x2:width-pad,y1:y,y2:y,class:"gridline"}));
    }
    if(low<0&&high>0)canvas.append(svg("line",{x1:pad,x2:width-pad,y1:getY(0),y2:getY(0),class:"zero-line"}));
    for(const [data,tone] of [[b,"second"],[a,"first"]]){
      canvas.append(svg("path",{d:path(data,getX,getY),class:"curve "+tone}));
      data.forEach((v,i)=>{
        if(!finite(v)||(i!==chosen&&(finite(data[i-1])||finite(data[i+1]))))return;
        canvas.append(svg("circle",{cx:getX(i),cy:getY(v),r:5,class:"marker "+tone}));
      });
    }
    const cursor=svg("line",{y1:0,y2:height,class:"guide"});
    canvas.append(cursor);
    const price=h("div","plot-box",canvas);
    if(!a.some(finite)&&!b.some(finite)){
      price.append(h("div","plot-empty",h("b","",s.day<s.n?"还差 "+(s.n-s.day)+" 日":"暂无可比读数"),
        s.day<s.n?"选择 "+day(s.n)+" 或之后的日期":"缺少完整行情"));
      labels.classList.add("empty");
    }
    const axis=h("div","axis-x",...Array.from({length:6},(_,i)=>h("span","",day(1+Math.round(i*(count-1)/5)))));
    const preview=h("div","chart-preview");
    const slider=labelled(h("input","day-range"),label+"，左右键选演示日");
    slider.type="range";slider.min="1";slider.max=String(count);slider.step="1";slider.value=String(s.day);
    slider.dataset.focus="day-range";
    const read=i=>i>chosen?day(i+1)+" · 选择后查看":day(i+1)+" · "+titles[0]+" "+format(a[i])+" · "+titles[1]+" "+format(b[i])+
      (bars?" · 成交 "+num(bars[i],0):"");
    const show=i=>{
      cursor.setAttribute("x1",getX(i));
      cursor.setAttribute("x2",getX(i));
      preview.textContent=read(i);
      preview.hidden=i===chosen;
      preview.classList.toggle("flip",i<count/2);
    };
    slider.setAttribute("aria-valuetext",read(chosen));
    show(chosen);
    slider.oninput=()=>{
      show(Number(slider.value)-1);
      slider.setAttribute("aria-valuetext",read(Number(slider.value)-1));
    };
    slider.onchange=()=>change({day:Number(slider.value)});
    slider.onpointermove=e=>{
      if(e.buttons||e.pointerType==="touch")return;
      const rect=slider.getBoundingClientRect();
      show(Math.max(0,Math.min(count-1,Math.round((e.clientX-rect.left)/rect.width*(count-1)))));
    };
    slider.onpointerleave=e=>{if(!e.buttons)show(chosen);};
    slider.onpointercancel=()=>{slider.value=String(s.day);slider.setAttribute("aria-valuetext",read(chosen));show(chosen);};
    slider.onblur=()=>show(chosen);
    const figure=h("div","graph",h("div","graph-top",labels,price));
    if(bars){
      const max=Math.max(1,...bars.filter(finite));
      const volume=svg("svg",{viewBox:"0 0 800 48",preserveAspectRatio:"none","aria-hidden":true});
      bars.forEach((v,i)=>{
        if(!finite(v))return;
        const size=46*v/max;
        volume.append(svg("rect",{x:getX(i)-6,y:47-size,width:12,height:size,rx:2,class:i===chosen?"active-bar":"volume-bar"}));
      });
      figure.append(h("div","volume-row",h("span","","成交"),volume));
    }
    figure.append(axis,slider,preview);
    const previous=iconButton("prev","上一个演示日",()=>change({day:s.day-1}),"day-prev");
    const next=iconButton("next","下一个演示日",()=>change({day:s.day+1}),"day-next");
    previous.disabled=s.day===1;
    next.disabled=s.day===count;
    const reset=button("回到 "+day(count),()=>change({day:count}),"quiet","jump-end");
    reset.hidden=s.day===count;
    const dayControls=h("div","day-controls",previous,h("b","",day(s.day)),next,reset);
    const pickWindow=choices("表现区间",[1,5,20].map(n=>[n,n+" 日"]),s.n,n=>change({n}),"horizon","small");
    const type=entity?h("h2","","与模拟基准对照"):
      choices("走势指标",[["return","涨跌幅"],["width","参与度"]],s.plot,plot=>change({plot}),"metric","underline");
    const controls=h("div","chart-controls",type,pickWindow);
    const box=h("div","chart-body",controls,
      h("div","chart-stats",legend(titles[0],a[chosen],"swatch-a"),legend(titles[1],b[chosen],"swatch-b"),
        bars&&h("div","legend-stat",h("span","legend-label","当日成交"),h("strong","",num(bars[chosen],0)))),
      figure,
      h("div","chart-foot",dayControls,h("span","muted",
        s.day<s.n?"所选日期不足 "+s.n+" 日，完整窗口从 "+day(s.n)+" 开始":
        !finite(a[chosen])||!finite(b[chosen])?"该日有缺失，断线处不补零":
        (s.day<count?"仅显示至 "+day(s.day):bars?"成交柱为当日示意金额":"每点代表截至当日的 "+s.n+" 日表现")+" · 方向键选日")));
    return box;
  }
  function mini(s,id){
    const n=15;
    const points=Array.from({length:n},(_,i)=>{
      const d=s.day-n+i+1;
      return d<1?null:M.frame(s.scene,d,s.n).buckets.find(g=>g.id===id).mean;
    });
    const [lo,hi]=bounds(points);
    const shape=svg("svg",{viewBox:"0 0 116 34",class:"spark","aria-hidden":true});
    const y=v=>31-28*(v-lo)/(hi-lo);
    shape.append(svg("line",{x1:1,x2:115,y1:y(0),y2:y(0),class:"spark-zero"}),
      svg("path",{d:path(points,i=>2+i*8,y),class:"spark-line"}));
    if(finite(points[n-1]))shape.append(svg("circle",{cx:114,cy:y(points[n-1]),r:2.2}));
    return shape;
  }
  return {plot,mini,bounds,path,series};
})();
