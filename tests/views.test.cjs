"use strict";
/* Component construction tests. These doubles exercise data branches, not browser layout or input events. */
const test = require("node:test");
const assert = require("node:assert/strict");
class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.classList = {add() {}, toggle() {}};
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener() {}
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  *walk() {
    yield this;
    for (const child of this.children) if (child instanceof Element) yield* child.walk();
  }
  querySelector(selector) {
    assert.equal(selector, '[aria-pressed="true"]');
    return [...this.walk()].find(child => child.attributes["aria-pressed"] === "true");
  }
  get text() {
    return this.children.map(child => child instanceof Element ? child.text : String(child)).join("");
  }
}
global.document = {createElement: tag => new Element(tag), createElementNS: (_,tag) => new Element(tag)};
global.window = {};
global.Option = class extends Element { constructor(text,value) { super("option");this.value=value;this.append(text); } };
for (const name of ["fixtures","data","model","route","ui","chart","intraday","market","research","lab"]) {
  require("../docs/showcase/" + name + ".js");
}
const {ChainRoute: route, ChainResearch: research, ChainModel: M, ChainMarket: market} = window;
const api = {change() {}, go() {}};
const state = chosen => ({...route.defaults, ...chosen, query:"", folded:new Set(), intraday:{open:false,period:15,elapsed:29}});

test("每个市场分组都能构造图谱和档案，四个对照组不能渲染无关公司", () => {
  const groups = M.groups;
  assert.equal(groups.filter(g => !g.chain).length, 4);
  for (const group of groups) {
    const s = state(route.selectGroup(group.id));
    const graph = research.mapPage(s, api).text;
    const profile = research.dossier(s, api).text;
    assert.ok(graph.includes(group.label));
    if (group.chain) {
      assert.ok(graph.includes(M.research(s.entity).part.name));
      assert.ok(profile.includes("客观风险核对"));
    } else {
      assert.ok(graph.includes("未绑定产业图谱"));
      assert.ok(profile.includes("对照组没有企业档案"));
      assert.doesNotMatch(profile, /客观风险核对|REDACTED|BLOCKED_BY_RISK/);
    }
  }
});

test("逐节点核对档案状态、未映射提示和日期", () => {
  for (const chain of M.chains) {
    for (const part of chain.chain_nodes) {
      const s = state(route.selection(chain.sector_id, part.node_id));
      assert.ok(research.mapPage(s, api).text.includes(part.name));
      for (const scene of M.scenes) {
        const panel = research.dossier({...s,scene:scene.id}, api);
        const text = panel.text;
        if (!s.entity) {
          assert.ok(text.includes(part.name) && text.includes("没有企业档案"));
          assert.doesNotMatch(text, /客观风险核对/);
        } else {
          const record = M.research(s.entity);
          assert.ok(text.includes(record.who.product));
          for (const event of record.trail) {
            assert.ok(text.includes(event.title) && text.includes(event.published_day));
          }
          const codes = [...panel.walk()].filter(n => n.tag === "code");
          assert.equal(codes.length,1);
          assert.match(codes[0].text,/^(INSUFFICIENT_DATA|REDACTED|BLOCKED_BY_RISK)$/);
        }
      }
    }
  }
});

test("早期和缺数截面均可构造，完整数据才提供基准拆解", () => {
  for (const group of M.groups) {
    for (const scene of M.scenes) {
      for (const day of [1,11,41]) {
        for (const n of [1,5,20]) {
          const s = {...state(route.selectGroup(group.id)), day, n, scene:scene.id};
          const text = market.view(s, api).text;
          assert.equal(text.includes("基准拆解"), Number.isFinite(M.frame(s.scene,day,n).benchmark));
          assert.ok(text.includes((group.chain ? "链内传导" : "组内对照")+" · "+group.label));
          assert.doesNotMatch(text, /NaN|undefined|Infinity/);
          if (day < n) assert.ok(text.includes("还差 "+(n-day)+" 日"));
        }
      }
    }
  }
});

test("切换角色保留展开状态、聚合周期与演示时刻，重新计算当前角色", () => {
  const s = state(route.defaults);
  s.intraday = {open:true,period:60,elapsed:48};
  const own = research.dossier(s, api).text;
  assert.match(own,/累计成交 250.00/);
  assert.match(own,/末柱成交 75.34/);
  const other = research.dossier({...s,...route.selectGroup("grid")}, api).text;
  assert.doesNotMatch(other,/累计成交 250.00/);
  assert.deepEqual(s.intraday,{open:true,period:60,elapsed:48});
});

test("所有示范角色、三个 Skill 及字段文档的动态链接对应当前仓库文件", () => {
  const {statSync} = require("node:fs");
  const path = require("node:path");
  const root = path.resolve(__dirname,"..");
  const library = window.ChainLab.view({...state(route.defaults),tool:"library",archetype:0},api);
  const preset = window.ChainCopy.examples[1];
  const card = window.ChainLab.view({...state(route.defaults), tool:"score", preset:1,
    points:preset[1].slice(), checks:preset[2].slice()},api);
  const views = [library, card, ...M.roles.map(r => research.dossier(state(route.selectRole(r.entity_id)),api))];
  const urls = new Set();
  for (const view of views) {
    for (const node of view.walk()) if (node.tag === "a") {
      assert.equal(node.rel, "noopener noreferrer");
      const url = new URL(node.href);
      assert.equal(url.origin,"https://github.com");
      const match = url.pathname.match(/^\/dinggegu-dot\/chainpulse\/(blob|tree)\/main\/(.+)$/);
      assert.ok(match);
      const file = path.resolve(root,decodeURIComponent(match[2]));
      assert.ok(file.startsWith(root + path.sep));
      const stat = statSync(file);
      assert.ok(match[1] === "tree" ? stat.isDirectory() : stat.isFile());
      urls.add(node.href);
    }
  }
  assert.equal(urls.size,9);
});
