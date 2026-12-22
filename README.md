# Industrial Cognition & Market Pulse · 产业认知与实时市场观察系统

> **在 AI 高速重构社会每一个产业的时代，从产业变迁理解世界的构成与未来核心增量；再以工程化的实时观察系统，把产业认知与市场脉搏连成闭环。**

这是一个 **AI Works 开源设计与方法论仓库**：完整公开整套个人交易研究系统的 **第一层「产业认知 Agent Skills 套件与四级产业链穿刺架构」** 以及 **第二层「零堆积双速实时行情总线与多维市场观察架构」**，同时通过标准 `BYOS（Bring Your Own Signal）` 协议将私有数据分析方法、选股指标与实盘数据严格物理隔离在本机。

[![Live Showcase](https://img.shields.io/badge/Live_Showcase-GitHub_Pages-0e7490?style=flat-square)](https://dinggegu-dot.github.io/industrial-cognition-public/)
[![Open Skills](https://img.shields.io/badge/Agent_Skills-3_Packaged-b4832c?style=flat-square)](./skills/README.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-1e293b?style=flat-square)](./LICENSE)

[核心理念](#为什么从产业认知出发) · [在线交互展厅](https://dinggegu-dot.github.io/industrial-cognition-public/) · [双引擎架构](#双引擎系统架构与公开边界) · [开源产业 Skills](#开源核心三大产业认知-agent-skills) · [实时监控与观察架构](#第二引擎实时行情监控与客观观察设计) · [快速使用](#快速开始与本地校验) · [边界声明](./docs/security-and-boundary.md)

---

## 为什么从产业认知出发

很多人搭建交易系统的起点是找一套“神奇指标”，但我的系统运作逻辑刻意反过来，坚持两步先后顺序：

1. **先持续跟踪产业的发展与重构（Cognitive Engine · 开源核心）**
   深刻理解产业的变迁，才能真正理解社会发展和未来的核心增量。今天 AI 正在重构算力、电力能源、精密制造、具身智能、医药研发等几乎所有实体产业；只有沿着 **「客观技术变化 → 主要矛盾 → 性能瓶颈 → 上游两层材料/设备/工艺 → 全球格局与国产突破 → `L1–L5` 产业化实锤证据 → 利润池迁移」** 持续拆解，才能看清世界真实的结构演进，而不是停留在短期概念标签里打转。
2. **完成产业链梳理后，再连接实时行情监控与多维市场观察（Market Pulse Engine · 公开架构，私有信号解耦）**
   产业认知决定“值得长期跟踪什么”，市场监控回答“资金、景气度与客观数据正在发生什么变化”。系统在第二层用纯内存零堆积的双速实时总线跟踪全市场脉搏，并列呈现宏观阵营资金流、产业链内部上下游传棒与单标的客观观察档案；而具体的数据分析公式、选股择时指标与个人交易决策，则通过标准 `SignalPlugin` 接口保留在本地私有内核中，不对外公开。

---

## 在线交互式设计展厅（Live Showcase）

无需配置后端或行情 Token，直接打开 **[在线静态交互展厅 ↗](https://dinggegu-dot.github.io/industrial-cognition-public/)**（纯原生 HTML/CSS/JS，零外部依赖，全部为公开产业结构与教学合成模拟数据），即可直观体验四项核心设计：

- **01 · 产业认知四级穿刺图谱**：交互展开「具身智能·物理 AI」「AI 算力与高速互联」「AIDC 电力与特高压电网」3 条旗舰链的 `L1–L4` 节点、六大行业商业本质原型与活逻辑五态时间线；
- **02 · 双速内存实时总线与四态工作流模拟**：切换 `2s/15s 盘中`、`60s 后台降频`、`0 CPU 休市休眠` 与 `除权校准` 状态，体验 7 大宏观阵营资金流与链内子环节传棒视图；
- **03 · 客观观察档案与私有内核边界**：浏览单标的五维客观档案（含纯 Canvas 极简双联走势演示与买前红队检查），并查看 `🔒 Private Signal Kernel` 与 `BYOS` 协议如何优雅解耦；
- **04 · 开源 Skill 套件与乘法一票否决试算器**：实时拖动 7 项产业维度滑块，直观感受“任意关键短板归零即触发乘法否决”的筛选机制。

---

## 双引擎系统架构与公开边界

![双引擎全栈架构与私有内核边界全景图](./docs/assets/system-architecture.svg)

| 系统层级 | 核心职责 | 本仓库公开程度 |
| :--- | :--- | :--- |
| **第一引擎 · 产业认知与演化层** | 政策/研报 `S/A/B/N` 降噪、六大行业原型、四级产业链穿刺、`L1–L5` 实锤分级、100 分与乘法否决、活逻辑五态演进 | **✅ 完全开源**（3 个可直接安装的 Agent Skills + 3 份 JSON Schema + 3 条旗舰链公开样板） |
| **第二引擎 · 实时监控与观察架构** | 纯内存双速实时行情总线（`2s/15s/60s/0 CPU`）、前复权双保险对齐、九周期内存缝合、时间感知四态 UI、三层客观观察面板 | **✅ 公开系统设计与接口协议**（架构白皮书、SVG 架构图、观察维度字典、`SignalPlugin` 接口与静态交互 Demo） |
| **私有分析与交易决策内核** | 个人私有选股指标公式、特定技术形态与择时阀门算法、历史组合回测源码、私有研报库与实盘持仓账本 | **🔒 物理隔离留在本机**（仅以 `BYOS` 协议槽位体现边界，仓库零泄露） |

完整架构细节见 [系统架构深度设计（docs/architecture.md）](./docs/architecture.md) 与 [公开与私有边界声明（docs/security-and-boundary.md）](./docs/security-and-boundary.md)。

---

## 开源核心：三大产业认知 Agent Skills

![产业认知四级穿刺与活逻辑演化流水线](./docs/assets/chain-methodology.svg)

本仓库 [`skills/`](./skills/README.md) 目录提供可直接装入 **Antigravity / Claude Code / OpenAI Codex** 的三个实战技能：

1. **[`a-share-industrial-chain-selection`](./skills/a-share-industrial-chain-selection/SKILL.md)** — **产业链核心环节与标的深度筛选**
   - 完整 11 步推理流水线 + 6 项强制 `Missing Winner Check` 遗漏排查；
   - 配套 [100 分 8 维评分卡](./skills/a-share-industrial-chain-selection/references/scorecard.md)、[14 节研究报告模板](./skills/a-share-industrial-chain-selection/references/report-template.md) 与 [`board-schema.json`](./skills/a-share-industrial-chain-selection/references/board-schema.json)；
   - 可参考真实输出样板：[AI 算力高速互联的“隐形利润池”拆解示范](./examples/sample-industry-research-brief.md)。
2. **[`sector-chain-evolution`](./skills/sector-chain-evolution/SKILL.md)** — **六大行业商业原型与活逻辑状态机**
   - 拒绝把农牧、红利、医药、出海强行塞进硬件模板，按商业本质匹配 6 大原型；
   - 建立 `proposed → strengthened → revised → contested → invalidated` 活逻辑版本演进与 A/B 双轨基本面反查闭环，配套 [`chain-state-schema.json`](./skills/sector-chain-evolution/references/chain-state-schema.json)。
3. **[`policy-news-grading`](./skills/policy-news-grading/SKILL.md)** — **政策与产业情报 `S/A/B/N` 严苛降噪**
   - `L1–L4` 信源权威度排序 + `P(政策)→F(立项)→B(招采)→O(订单)→E(业绩)→C(回款)` 兑现链锚定，挡住 90% 的水稿与概念炒作，配套 [`catalyst-schema.json`](./skills/policy-news-grading/references/catalyst-schema.json)。

---

## 第二引擎：实时行情监控与客观观察设计

![零堆积双速实时行情总线与时间感知工作流](./docs/assets/realtime-bus-architecture.svg)

在产业链梳理之后，系统通过以下三项工程设计把“慢变量产业认知”与“快变量市场脉搏”连在一起：

- **零磁盘堆积的双速内存总线**：盘中采用 `~4MB` 单槽内存原地覆盖（0 磁盘高频写入），前台自动对焦点池与当前打开标的启用 `2s` 极速流、对全市场 `5,500+` 标的启用 `15s` 脉冲；页面隐藏自动降回 `60s`、休市 `0 CPU` 休眠；配合官方因子 + 盘口昨收双保险前复权校准与九周期（`1m–月K`）有界 LRU 尾帧缝合。
- **三层客观观察数据框架**（详见 [`interfaces/observation_dimensions.json`](./interfaces/observation_dimensions.json)）：宏观 7 大实体产业阵营资金迁移 → 链内 `先锋分歧 / 当值主攻 / 上游蓄势` 传棒观测 → 个股 `L1–L5` 证据、公告催化、流动性与买前红队检查。
- **BYOS（Bring Your Own Signal）插件解耦**：[`interfaces/signal_plugin_protocol.py`](./interfaces/signal_plugin_protocol.py) 提供纯标准库 Python 接口协议，任何研究者都可以将自己的量化因子或观察逻辑插进同一套产业认知与实时监控框架中。

---

## 仓库目录结构

```text
industrial-cognition-public/
├── README.md                                # 系统设计白皮书与总入口
├── LICENSE                                  # MIT License
├── docs/
│   ├── architecture.md                      # 双引擎架构、双速实时总线与观察层深度设计
│   ├── security-and-boundary.md             # 公开清单、私有隔离红线与净室声明
│   ├── assets/                              # 3 张建筑蓝图风 SVG 系统架构图
│   ├── index.html                           # GitHub Pages 在线交互式设计展厅入口
│   └── showcase/                            # 零依赖原生 HTML/CSS/JS 静态交互展厅
├── skills/                                  # 3 个即装即用的开源产业认知 Agent Skills 与 JSON Schemas
├── examples/                                # 3 条 AI 旗舰产业链四级穿刺 JSON 样板 + 1 份示范研究简报
├── interfaces/                              # BYOS SignalPlugin Python 抽象协议与客观观察数据字典
└── scripts/
    └── verify_public_release.py             # 净室敏感词零泄露扫描、Schema 校验与协议自测脚本
```

---

## 快速开始与本地校验

### 1. 安装开源产业认知 Skills

```sh
git clone https://github.com/dinggegu-dot/industrial-cognition-public.git
cd industrial-cognition-public

# 复制到 Antigravity / .agents（或 ~/.claude/skills、~/.codex/skills）
mkdir -p .agents/skills
cp -R skills/a-share-industrial-chain-selection skills/sector-chain-evolution skills/policy-news-grading .agents/skills/
```

### 2. 一键运行净室门禁校验与 BYOS 协议测试（纯 Python 标准库，零外部依赖）

```sh
python3 scripts/verify_public_release.py
```

### 3. 本地预览交互式设计展厅

```sh
python3 -m http.server 8088 --directory docs
# 在浏览器打开 http://127.0.0.1:8088/
```

---

## 相关 AI Works

- **[Atom Flow Research (AFR)](https://github.com/dinggegu-dot/atom-flow-research-public)** — 上游本机研报知识库引擎（将 PDF/DOCX 按最小完整话题重组为跨篇产业链时间线并输出至 Obsidian 与 MCP，作为本系统 Engine I 的上游知识源）。
- **[Personal Portfolio · 顾丁阁](https://dinggegu-dot.github.io/)** — 个人 AI Works 作品集总站。

> **免责声明**：本仓库所有设计文档、产业链样板与在线展示数据仅用于交流 AI 时代的产业研究方法论与软件系统架构，不构成任何投资建议。
