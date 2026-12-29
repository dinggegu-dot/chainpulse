"use strict";
/* 计算层不依赖 DOM。日期从 D01 开始，涨跌输入为基点，输出统一为百分数。 */
window.ChainModel = (() => {
  const {chains,theses,events,market}=window.ChainExamples;
  const {scenes,members,groups,sessions}=market;
  const boards=new Map(chains.map(board=>[board.sector_id,board]));
  const roles=chains.flatMap(board=>board.companies.map(c=>({
    ...c, sector:board.sector_id, label:members.find(m=>m.id===c.entity_id).name
  })));
  const role=id=>roles.find(r=>r.entity_id===id);
  const board=id=>boards.get(id);
  const node=(cid,id)=>board(cid)?.chain_nodes.find(n=>n.node_id===id);
  const sectorName=id=>groups.find(g=>g.chain===id)?.label;
  const series=new Map(scenes.map(scene=>[scene.id,new Map(scene.samples.map(r=>[r.id,r]))]));
  const finite=Number.isFinite;
  const sum=xs=>xs.reduce((n,v)=>n+v,0);
  const share=(value,total)=>finite(value)&&finite(total)&&total>0?100*value/total:null;
  const median=xs=>{
    if(!xs.length)return null;
    const ordered=xs.slice().sort((a,b)=>a-b);
    const middle=ordered.length>>1;
    return ordered.length%2?ordered[middle]:(ordered[middle-1]+ordered[middle])/2;
  };
  const roundNoise=x=>Math.abs(x)<1e-10?0:x;
  function change(bp,day,n){
    if(!Number.isInteger(day)||!Number.isInteger(n)||n<1||day<n||day>bp.length)return null;
    let factor=1;
    for(let d=day-n;d<day;d++){
      if(!finite(bp[d])||bp[d]<=-10000)return null;
      factor*=1+bp[d]/10000;
    }
    return roundNoise((factor-1)*100);
  }
  function summary(rows){
    const hasAmount=r=>finite(r.amount)&&r.amount>=0;
    const quotes=rows.filter(r=>finite(r.ret));
    const paired=quotes.filter(hasAmount);
    const observed=rows.filter(hasAmount);
    const moves=quotes.map(r=>r.ret);
    const up=moves.filter(v=>v>0).length, down=moves.filter(v=>v<0).length;
    const pairedUp=paired.filter(r=>r.ret>0);
    const amounts=rs=>rs.length?sum(rs.map(r=>r.amount)):null;
    const valid=quotes.length, pairedAmount=amounts(paired);
    return {
      count:rows.length,valid,up,down,flat:valid-up-down,missing:rows.length-valid,
      mean:valid?sum(moves)/valid:null,median:median(moves),breadth:share(up,valid),
      paired:paired.length,pairedAmount,pairedUp:pairedUp.length,pairedBreadth:share(pairedUp.length,paired.length),
      amountBreadth:share(sum(pairedUp.map(r=>r.amount)),pairedAmount),
      amount:amounts(observed),reported:observed.length
    };
  }
  const cache=new Map();
  function frame(scene,day,n){
    const tape=series.get(scene);
    if(!tape||!Number.isInteger(day)||day<1||day>sessions||![1,5,20].includes(n))
      throw new RangeError("未知情境、观察日或窗口");
    const key=`${scene}.${day}.${n}`;
    if(cache.has(key))return cache.get(key);
    const rows=members.map(m=>{
      const sample=tape.get(m.id);
      const ret=change(sample.bp,day,n);
      return {...m,ret,amount:sample.amount[day-1],daily:change(sample.bp,day,1),
        contribution:finite(ret)?ret*m.weight/100:null};
    });
    const stats=summary(rows);
    const benchmark=stats.valid===rows.length?roundNoise(sum(rows.map(r=>r.contribution))):null;
    const result={scene,day,n,rows,...stats,benchmark,
      buckets:groups.map(g=>{
        const sample=rows.filter(r=>r.group===g.id);
        const metric=summary(sample);
        const known=share(metric.amount,stats.amount);
        return {...g,...metric,rows:sample,share:known,protocolShare:stats.reported===stats.count?known:null};
      })
    };
    // 缓存上限由已校验的 3 个情境 × 41 个演示日 × 3 个窗口决定。
    cache.set(key,result);
    return result;
  }
  // 贡献按期初权重拆解。缺项时不按剩余权重重算基准，也不猜哪个成员的影响最大。
  function attribution(f){
    if(!finite(f.benchmark))return null;
    const ranked=f.rows.slice().sort((a,b)=>Math.abs(b.contribution)-Math.abs(a.contribution));
    const lead=ranked[0];
    const balance=roundNoise(sum(ranked.slice(1).map(r=>r.contribution)));
    return {ranked,lead,balance};
  }
  function comparison(scene,day,id){
    const frames=[1,5,20].map(n=>frame(scene,day,n));
    const group=frames[0].buckets.find(g=>g.id===id);
    if(!group)throw new RangeError("没有该组");
    const old=day>1?frame(scene,day-1,1):null;
    const prior=old?.buckets.find(g=>g.id===id);
    const comparable=old&&old.count===old.reported&&frames[0].count===frames[0].reported&&
      finite(group.share)&&finite(prior.share);
    const change=comparable?roundNoise(group.share-prior.share):null;
    const rows=group.rows.map(r=>{
      const record=research(r.id);
      const point=node(group.chain,r.sample_node||record?.part.node_id);
      return {id:r.id,name:r.name,point,record,
        returns:frames.map(f=>f.rows.find(row=>row.id===r.id).ret),
        amountShare:share(r.amount,group.amount)};
    });
    return {group,rows,change};
  }
  function path(sector,id){
    const result=[],seen=new Set();
    let current=node(sector,id);
    while(current&&!seen.has(current.node_id)){
      result.unshift(current);
      seen.add(current.node_id);
      current=node(sector,current.parent_node_id);
    }
    return result;
  }
  function research(id){
    const who=role(id);
    if(!who)return null;
    const idea=theses.find(t=>t.mapped_entities.includes(id));
    const trail=idea.source_refs.map(ref=>events.find(e=>e.catalyst_id===ref));
    return {who,idea,trail,company:members.find(m=>m.id===id),part:node(who.sector,who.node_id)};
  }
  function priceChange(price,base){
    if(!finite(price)||!finite(base)||price<=0||base<=0)return null;
    const pct=(price/base-1)*100;
    return finite(pct)?roundNoise(pct):null;
  }
  function assessment(flags,ret,amount,groupShare){
    if(flags?.[0]===true||flags?.[1]===true)return "BLOCKED_BY_RISK";
    if(!finite(ret)||ret<=-100||!finite(amount)||amount<0||!finite(groupShare)||groupShare<0||groupShare>100||
      !Array.isArray(flags)||flags.length!==4||
      ![0,1,2,3].every(i=>typeof flags[i]==="boolean"))
      return "INSUFFICIENT_DATA";
    return "REDACTED";
  }
  function score(values,checks){
    const maxima=[15,15,15,15,15,10,5,10];
    if(values.length!==8||checks.length!==7||!maxima.every((max,i)=>
      Number.isInteger(values[i])&&values[i]>=0&&values[i]<=max)||
      ![0,1,2,3,4,5,6].every(i=>["yes","unknown","zero"].includes(checks[i])))throw new RangeError("评分范围有误");
    const indices=state=>checks.flatMap((v,i)=>v===state?[i]:[]);
    return {total:sum(values),stopped:indices("zero"),missing:indices("unknown")};
  }
  function tick(bus){
    if(bus.mode==="sleep")return bus;
    const next={...bus,t:bus.t+1};
    const focus=bus.mode==="background"?60:2;
    if(next.t%focus===0)next.focus=next.t;
    if(bus.mode!=="background"&&next.t%15===0)next.market=next.t;
    return next;
  }
  function order(items,key,dir){
    return items.slice().sort((a,b)=>{
      const x=a[key],y=b[key];
      if(x==null||y==null)return x==null&&y==null?0:x==null?1:-1;
      return dir*(typeof x==="string"?x.localeCompare(y,"zh-Hans"):x-y);
    });
  }
  return Object.freeze({chains,groups,members,sessions,scenes,roles,role,board,node,sectorName,series,
    change,summary,frame,attribution,comparison,path,research,priceChange,assessment,score,tick,order});
})();
