"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..");
global.window = {};
for (const name of ["fixtures", "data", "model", "route", "ui", "chart", "intraday", "market"]) {
  require(join(root, "docs", "showcase", name + ".js"));
}
const {ChainModel: M, ChainRoute: route, ChainChart: chart, ChainMarket: market} = window;

test("全量行情、七组统计、成员贡献与 Python 分数复算一致，四个角色逐日核对 BYOS", t => {
  const data = execFileSync(process.env.PYTHON || "python3", ["-B", "examples/inspect_market.py", "--all"], {
    cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024
  });
  const lines = data.trim().split("\n");
  assert.equal(lines.length, 369);
  let checked = 0, states = 0;
  const compare = (actual, expected, field) => {
    if (typeof expected === "number") {
      assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9,
        field + " expected " + expected + ", got " + actual);
    } else {
      assert.equal(actual, expected, field);
    }
    checked++;
  };
  const stats = (actual, expected) => {
    for (const [field, value] of Object.entries(expected)) {
      if (!Array.isArray(value)) compare(actual[field], value, field);
    }
  };
  for (const line of lines) {
    const expected = JSON.parse(line);
    const actual = M.frame(expected.scene, expected.day, expected.n);
    stats(actual, expected);
    assert.equal(actual.buckets.length, expected.buckets.length);
    for (const g of expected.buckets) stats(actual.buckets.find(b => b.id === g.id), g);
    for (const row of expected.rows) {
      const r = actual.rows.find(s => s.id === row.id);
      for (const field of ["ret", "amount", "daily", "contribution", "weight", "group"]) {
        compare(r[field], row[field], field);
      }
      if (row.state) {
        const group = actual.buckets.find(b => b.id === r.group);
        compare(M.assessment(r.risk, r.daily, r.amount, group.protocolShare), row.state, row.id);
        states++;
      }
    }
    const impact = M.attribution(actual);
    if (expected.benchmark === null) {
      assert.equal(impact, null);
    } else {
      compare(impact.lead.contribution + impact.balance, expected.benchmark, "contribution sum");
      assert.ok(impact.ranked.every(r => Math.abs(r.contribution) <= Math.abs(impact.lead.contribution)));
    }
  }
  assert.equal(states, 1476);
  t.diagnostic(lines.length + " frames, " + checked + " comparisons, including " + states + " BYOS states");
});

test("首屏三个情境有可复算的固定锚点，参与度只比较同一批样本", () => {
  const current = M.frame("narrow", 41, 1);
  assert.equal(market.headline(current), "基准上涨，14 家样本下跌");
  assert.deepEqual([current.up, current.flat, current.down], [6, 1, 14]);
  assert.equal(current.benchmark.toFixed(4), "0.9604");
  assert.equal(current.median.toFixed(2), "-0.60");
  const {lead, balance} = M.attribution(current);
  assert.equal(lead.contribution.toFixed(3), "0.768");
  assert.equal(balance.toFixed(4), "0.1924");
  assert.equal(M.frame("broad", 41, 1).up, 18);
  const mixed = M.frame("partial", 41, 1);
  assert.deepEqual([mixed.valid, mixed.reported, mixed.paired, mixed.pairedUp], [17, 19, 15, 6]);
  assert.equal(mixed.pairedAmount, 1522);
  assert.equal(mixed.amount, 2050);
  assert.equal(mixed.benchmark, null);
  assert.equal(mixed.pairedBreadth, 40);
  assert.equal(mixed.amountBreadth.toFixed(2), "47.11");
});

test("缺数、零成交、真实平盘和价格不可比各自有独立语义", () => {
  assert.equal(M.change([2500, -2000], 2, 2), 0);
  assert.equal(M.change([100, 200], 1, 2), null);
  for (const invalid of [null, undefined, NaN, Infinity, -10000, false, "0"]) {
    assert.equal(M.change([3, invalid, 4], 3, 3), null);
  }
  assert.equal(M.priceChange(10, 10), 0);
  for (const invalid of [null, 0, -1, Infinity, NaN, true, "10"]) {
    assert.equal(M.priceChange(10, invalid), null);
    assert.equal(M.priceChange(invalid, 10), null);
  }
  const none = M.summary([{ret:null, amount:-20}, {ret:null, amount:null}]);
  for (const k of ["amount", "mean", "median", "breadth", "pairedAmount", "pairedBreadth", "amountBreadth"]) {
    assert.equal(none[k], null);
  }
  const flat = M.summary([{ret:0, amount:0}, {ret:1, amount:0}, {ret:-1, amount:null}]);
  assert.equal(flat.amount, 0);
  assert.equal(flat.pairedBreadth, 50);
  assert.equal(flat.amountBreadth, null);
  assert.equal(flat.flat, 1);
  for (const args of [["other",1,1], ["broad",0,1], ["partial",42,1], ["broad",1,0]]) {
    assert.throws(() => M.frame(...args), RangeError);
  }
});

test("回看截断曲线和成交柱，窗口内缺口不会被折线跨过", () => {
  for (const day of [1, 11, 13, 18, 30, 40]) {
    for (const entity of [null, ...M.roles.map(r => r.entity_id)]) {
      for (const plot of ["width", "return"]) {
        const s = chart.series({scene:"partial", day, n:5, plot}, entity);
        assert.equal(s.a.length, day);
        assert.equal(s.b.length, day);
        if (entity) assert.equal(s.bars.length, day);
      }
    }
  }
  const points = chart.series({scene:"partial", day:41, n:5, plot:"return"}).a;
  assert.deepEqual(points.slice(10, 15), Array(5).fill(null));
  assert.ok(Number.isFinite(points[9]) && Number.isFinite(points[15]));
  const shape = chart.path([null, 3, 4, null, 7], i => i, y => y);
  assert.equal(shape, "M1.00 3.00L2.00 4.00M4.00 7.00");
  for (const data of [[null], [0], [-1.336, 6.409], [-10], [1e-5]]) {
    const [lo, hi] = chart.bounds(data);
    assert.ok(lo < hi && lo <= 0 && hi >= 0);
    assert.ok(data.filter(Number.isFinite).every(x => x >= lo && x <= hi));
  }
  const early = M.frame("narrow", 1, 20).rows[0];
  assert.equal(early.ret, null);
  assert.ok(Number.isFinite(early.daily));
});

test("25 个节点都可还原路径，无映射时旧档案不能跟随", () => {
  let visited = 0;
  for (const chain of M.chains) {
    for (const node of chain.chain_nodes) {
      const chosen = route.selection(chain.sector_id, node.node_id);
      const path = M.path(chosen.chain, chosen.node);
      assert.equal(path.length, node.node_depth);
      assert.equal(path.at(-1).node_id, node.node_id);
      const before = {...route.defaults, ...chosen, page:"chains", group:chosen.group, sort:"label", dir:1,
        day:14, plot:"width", n:5, tool:"bus", scene:"partial"};
      const url = route.url({...before, query:"excluded", points:[1], checks:["yes"]});
      assert.doesNotMatch(url, /excluded|points|checks/);
      assert.deepEqual(route.read(url), before);
      const record = M.research(before.entity);
      if (chosen.entity) {
        assert.equal(record.part.node_id, node.node_id);
        assert.ok(record.trail.length && record.trail.every(e => e.thesis_id === record.idea.thesis_id));
      } else assert.equal(record, null);
      visited++;
    }
  }
  assert.equal(visited, 25);
  assert.deepEqual(route.read("#bogus?day=44&n=-1&entity=unknown&scene=unknown&sort=name"), route.defaults);
  for (const r of M.roles) {
    const selected = route.read("#boundary?entity=" + r.entity_id);
    assert.equal(selected.node, r.node_id);
    assert.equal(selected.chain, r.sector);
    assert.equal(route.read(route.url(selected)).entity, r.entity_id);
  }
});

test("排序始终把缺失留在末尾，排序前的分组不变", () => {
  const input = [{v:3}, {v:null}, {v:-1}, {v:0}];
  assert.deepEqual(M.order(input, "v", 1).map(x => x.v), [-1,0,3,null]);
  assert.deepEqual(M.order(input, "v", -1).map(x => x.v), [3,0,-1,null]);
  assert.deepEqual(input.map(x => x.v), [3,null,-1,0]);
});

test("硬风险优先于缺失，未核实和不完整输入不能标为检查完成", () => {
  const known = [false,false,false,false];
  assert.equal(M.assessment(known, 0, 0, 0), "REDACTED");
  assert.equal(M.assessment([false,true,null,null], null, null, null), "BLOCKED_BY_RISK");
  assert.equal(M.assessment([false,false,true,true], 1, 20, 10), "REDACTED");
  for (const v of [null, [false,false,null,false], [0,false,false,false], Array(4), []]) {
    assert.equal(M.assessment(v, 0, 0, 0), "INSUFFICIENT_DATA");
  }
  for (const args of [[-100,1,1], [false,2,2], [0,-1,1], [0,0,Infinity], [0,1,101]]) {
    assert.equal(M.assessment(known, ...args), "INSUFFICIENT_DATA");
  }
});

test("独立复核不会随总分变化消失，短板和待核可以并存", () => {
  const {examples, dimensions} = window.ChainCopy;
  const max = dimensions.map(d => d[1]);
  const checks = examples[1][2].slice();
  assert.equal(M.score(examples[1][1], checks).total, 87);
  const hard = M.score(max, checks);
  assert.equal(hard.total, 100);
  assert.equal(hard.stopped.length, 1);
  checks[0] = "unknown";
  const mixed = M.score(max, checks);
  assert.equal(mixed.missing.length, 1);
  assert.deepEqual(mixed.stopped, hard.stopped);
  assert.throws(() => M.score(max, Array(7)), RangeError);
  assert.throws(() => M.score(max.map(x => x + 1), checks), RangeError);
  assert.throws(() => M.score(max.slice(1), checks), RangeError);
});

test("采样覆盖旧帧，休市冻结，后台仅在满 60 秒更新焦点", () => {
  let bus = {mode:"normal", t:0, focus:null, market:null};
  const advance = n => { for (let i = 0; i < n; i++) bus = M.tick(bus); };
  advance(15);
  assert.deepEqual([bus.t,bus.focus,bus.market], [15,14,15]);
  bus.mode = "sleep";
  const last = bus;
  advance(90);
  assert.equal(bus, last);
  bus.mode = "background";
  advance(44);
  assert.deepEqual([bus.t,bus.focus,bus.market], [59,14,15]);
  advance(1);
  assert.deepEqual([bus.t,bus.focus,bus.market], [60,60,15]);
  bus.mode = "normal";
  advance(3600);
  assert.deepEqual([bus.t,bus.focus,bus.market], [3660,3660,3660]);
  assert.equal(Object.keys(bus).length, 4);
});

test("日内量价由相同片段聚合，不读未到达的尾帧，不把推算计作已成交", t => {
  const {segments, aggregate} = window.ChainIntraday;
  let cases = 0;
  for (const scene of M.scenes) {
    for (const day of [1,11,24,41]) {
      for (const r of M.frame(scene.id, day, 1).rows) {
        const slices = segments(r, day);
        assert.equal(slices.length, 48);
        for (const minutes of [5,15,60]) {
          for (let n = 1; n <= 48; n++) {
            const bars = aggregate(slices, minutes, n);
            const last = bars.at(-1);
            const visited = slices.slice(0,n);
            const count = visited.length % (minutes/5);
            assert.equal(bars.length, Math.ceil(n*5/minutes));
            assert.equal(last.close, slices[n-1].close);
            assert.equal(last.partial, count !== 0);
            assert.equal(last.estimate, count && r.amount !== null ? last.amount*(minutes/5)/count : null);
            if (r.amount == null) assert.ok(bars.every(b => b.amount === null));
            else assert.equal(bars.reduce((s,b) => s+b.amount,0), visited.reduce((s,b) => s+b.amount,0));
            if (r.ret === null) assert.ok(bars.every(b => b.low === null && b.high === null));
            else {
              assert.equal(Math.max(...bars.map(b => b.high)), Math.max(...visited.map(b => b.high)));
              assert.equal(Math.min(...bars.map(b => b.low)), Math.min(...visited.map(b => b.low)));
            }
            if (n === 48 && r.amount !== null) assert.equal(bars.reduce((v,b) => v + b.amount,0), r.amount*100);
            if (n === 48 && r.ret !== null) assert.equal(last.close, 10000 + Math.round(r.ret*100));
            cases++;
          }
        }
      }
    }
  }
  assert.equal(cases, 36288);
  assert.throws(() => aggregate([],15,1), RangeError);
  assert.throws(() => aggregate([{}],9,1), RangeError);
  t.diagnostic(cases + " partial and completed intraday aggregations");
});

test("链内按同日比较不同窗口，缺成交时停止份额变化，未绑定的产品没有企业材料", () => {
  for (const g of M.groups) {
    for (const day of [1,11,41]) {
      const panel = M.comparison("partial", day, g.id);
      assert.equal(panel.rows.length, 3);
      if (day === 1 || day === 41) assert.equal(panel.change, null);
      else assert.ok(Number.isFinite(panel.change));
      for (const row of panel.rows) {
        assert.equal(Boolean(row.point), Boolean(g.chain));
        assert.equal(Boolean(row.record), Boolean(M.role(row.id)));
        if (row.record) {
          assert.equal(row.record.idea.status, row.record.trail.at(-1).reviewed_status);
          assert.equal(row.record.who.node_id, row.point.node_id);
        }
        [1,5,20].forEach((n,i) => assert.equal(row.returns[i],
          M.frame("partial",day,n).rows.find(r => r.id === row.id).ret));
      }
    }
  }
});

test("七组在市场、图谱与档案之间可往返，对照组不冒用其他企业", () => {
  for (const group of M.groups) {
    const state = {...route.defaults,...route.selectGroup(group.id)};
    for (const page of ["pulse","chains","boundary","skills"]) {
      const url = route.url(state,page);
      assert.doesNotMatch(url,/null|undefined/);
      const loaded = route.read(url);
      assert.deepEqual(loaded,{...state,page});
      if (group.chain) assert.equal(M.role(loaded.entity).sector, group.chain);
      else assert.equal(loaded.entity, null);
    }
  }
  assert.equal(route.read("#pulse?group=grid&entity=EXAMPLE-AC-01").entity, "EXAMPLE-GP-01");
  assert.equal(route.read("#boundary?group=grid&entity=EXAMPLE-AC-01").group, "compute");
  assert.equal(route.read("#chains?group=staples").node, null);
});

test("成交覆盖不足时区分已知份额与协议份额，硬风险仍优先", () => {
  const f = M.frame("partial", 41, 1);
  const row = f.rows.find(r => r.id === "EXAMPLE-EA-01");
  const g = f.buckets.find(b => b.id === row.group);
  assert.equal(g.reported, g.count);
  assert.ok(g.share > 0);
  assert.equal(g.protocolShare,null);
  assert.equal(row.daily,0);
  assert.equal(M.assessment(row.risk,row.daily,row.amount,g.protocolShare),"INSUFFICIENT_DATA");
  assert.equal(M.assessment([false,true,false,false],0,0,g.protocolShare),"BLOCKED_BY_RISK");
  const onlyAmount = market.coverageNote({...f,missing:0,valid:21,paired:19});
  assert.doesNotMatch(onlyAmount,/基准|缺涨跌幅/);
  assert.match(onlyAmount,/2 家缺当日成交额/);
  assert.doesNotMatch(market.coverageNote({...f,reported:21}),/缺当日成交额/);
});
