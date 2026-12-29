"use strict";
/* 从已知合成日值拆出 48 个五分钟片段，只讲解尾柱聚合，不重建真实路径。 */
window.ChainIntraday = (() => {
  const {h,svg,choices,tag,hint,labelled,num,button,day}=window.ChainUI;
  const finite=Number.isFinite;
  const count=48;
  const periods=[5,15,60];
  function segments(row,session){
    const seed=Array.from(row.id).reduce((k,c)=>k+c.charCodeAt(0),session);
    const weights=Array.from({length:count},(_,i)=>28+Math.abs(i-22)*2+(i*seed+17*i*i)%31);
    const total=weights.reduce((a,b)=>a+b,0);
    const base=10000;
    const scaled=finite(row.daily)?Math.round(row.daily*100):null;
    let done=0,previous=base;
    return weights.map((w,i)=>{
      const t=(i+1)/count;
      const noise=((seed*(i+5)+19*i*i)%77-38)*Math.sin(Math.PI*t);
      const close=scaled==null?null:Math.max(1,base+Math.round(scaled*t+noise));
      const open=scaled==null?null:previous;
      const high=close==null?null:Math.max(open,close)+3+(seed+i)%10;
      const low=close==null?null:Math.max(1,Math.min(open,close)-4-(seed+i)%8);
      const cash=k=>Math.round(row.amount*100*k/total);
      const amount=finite(row.amount)?cash(done+w)-cash(done):null;
      previous=close;
      done+=w;
      return {open,high,low,close,amount};
    });
  }
  function aggregate(rows,period,elapsed){
    if(!periods.includes(period)||!Number.isInteger(elapsed)||elapsed<1||elapsed>rows.length)
      throw new RangeError("未知采样周期或时间");
    const step=period/5;
    const bars=[];
    for(let i=0;i<elapsed;i+=step){
      const part=rows.slice(i,Math.min(elapsed,i+step));
      const quote=part.every(r=>[r.open,r.high,r.low,r.close].every(finite));
      const amount=part.every(r=>finite(r.amount))?part.reduce((v,r)=>v+r.amount,0):null;
      const partial=part.length<step;
      bars.push({
        open:quote?part[0].open:null, close:quote?part.at(-1).close:null,
        high:quote?Math.max(...part.map(r=>r.high)):null,low:quote?Math.min(...part.map(r=>r.low)):null,
        amount,partial,estimate:partial&&finite(amount)?amount*step/part.length:null
      });
    }
    return bars;
  }
  function draw(bars,period){
    const width=760, step=width/(240/period), body=Math.min(51,step*.61);
    const views=svg("svg",{viewBox:"0 0 760 222",preserveAspectRatio:"none","aria-hidden":"true"});
    const prices=bars.flatMap(b=>[b.low,b.high]).filter(finite);
    const lo=Math.min(10000,...prices)-4,hi=Math.max(10000,...prices)+4;
    const volumes=bars.flatMap(b=>[b.amount,b.estimate]).filter(finite);
    const max=Math.max(1,...volumes);
    const y=v=>8+130*(hi-v)/(hi-lo);
    const yVol=v=>219-57*v/max;
    const rule=y=>views.append(svg("line",{x1:0,x2:width,y1:y,y2:y,class:"gridline"}));
    rule(y(hi));rule(y((lo+hi)/2));rule(y(lo));
    if(prices.length)views.append(svg("line",{x1:0,x2:width,y1:y(10000),y2:y(10000),class:"zero-line"}));
    rule(149);rule(yVol(max));
    rule(220);
    const area=(x,top,bottom,cls)=>svg("rect",{x:x-body/2,y:top,width:body,height:Math.max(1.25,bottom-top),class:cls});
    bars.forEach((b,i)=>{
      const x=(i+.5)*step;
      if(finite(b.close)){
        const cls="candle "+(b.close>b.open?"rise":b.close<b.open?"decline":"unchanged");
        views.append(svg("line",{x1:x,x2:x,y1:y(b.high),y2:y(b.low),class:cls}),
          area(x,y(Math.max(b.open,b.close)),y(Math.min(b.open,b.close)),cls));
      }
      if(finite(b.amount)&&b.amount>0)views.append(area(x,yVol(b.amount),219,"active-bar"));
      if(finite(b.estimate)&&b.estimate>0)views.append(area(x,yVol(b.estimate),219,"expected"));
    });
    const levels=h("div","period-axis",
      [hi,(lo+hi)/2,lo].map(v=>h("span","",prices.length?price(v):"—")),
      h("span","",volumes.length?price(Math.max(...volumes)):"—"),h("span","","成交"));
    const labels=h("div","period-time",[0,60,120,180,240].map(n=>h("span","",n+(n===240?" 分":""))));
    return h("div","period-chart",levels,views,labels,
      !prices.length?h("span","period-empty","缺少可比报价"):null);
  }
  const price=v=>finite(v)?num(v/100,2):"—";
  function practice(s,row){
    const parts=segments(row,s.day);
    const prefs=s.intraday;
    const details=h("details","practice");
    const summary=h("summary","","日内量价拆分",tag("5 / 15 / 60 分钟","subtle"));
    const controls=h("div","period-controls"),screen=h("div","period-screen");
    const clock=h("span","");
    const slider=labelled(h("input",""),"演示日内已过分钟");
    slider.type="range";slider.min="1";slider.max=String(count);slider.step="1";slider.value=String(prefs.elapsed);
    let period=prefs.period;
    const latest=button("看完整日",()=>{slider.value=String(count);update();},"quiet");
    const stats=h("div","period-values");
    stats.setAttribute("role","status");
    function update(){
      const elapsed=Number(slider.value);
      prefs.elapsed=elapsed;
      const bars=aggregate(parts,period,elapsed);
      const b=bars.at(-1);
      clock.textContent=day(s.day)+" · "+elapsed*5+" / 240 分";
      slider.setAttribute("aria-valuetext",elapsed*5+" 分钟");
      screen.replaceChildren(draw(bars,period));
      stats.replaceChildren(tag(b.partial?"末柱形成中":"末柱已结束",b.partial?"warn":""),
        h("span","","开 "+price(b.open)+"　高 "+price(b.high)+"　低 "+price(b.low)+"　收 "+price(b.close)),
        h("span","","末柱成交 "+price(b.amount)+"　均速推算 "+price(b.estimate)),
        h("span","period-amount","累计成交 "+price(bars.every(v=>finite(v.amount))?bars.reduce((sum,v)=>sum+v.amount,0):null)));
    }
    function pick(value){
      period=prefs.period=value;
      const buttons=choices("量价拆分周期",periods.map(n=>[n,n+" 分"]),period,next=>{
        pick(next);
        controls.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      },"minutes","small");
      controls.replaceChildren(buttons,clock);
      update();
    }
    slider.oninput=update;
    details.append(summary,hint("用完整日值构造 48 个五分钟片段，参考价 100。拖动时间，只聚合已走过的片段。此处演示计算过程，不能用于回测。"),
      controls,stats,screen,h("div","period-step",slider,latest),
      hint("空心涨、实心跌，基准线为 100。下方实柱是已成交额，虚框按已过时间推算本柱总额。推算不计入累计成交。"));
    details.open=prefs.open;
    if(details.open)pick(period);
    details.ontoggle=()=>{
      if(!details.isConnected)return;
      prefs.open=details.open;
      if(prefs.open&&!screen.childElementCount)pick(period);
    };
    return details;
  }
  return Object.freeze({segments,aggregate,practice});
})();
