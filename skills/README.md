# 产业认知 Agent Skills 套件（Open Industry Cognition Skills）

本目录开放整套交易系统设计中 **第一层（产业认知与信息降噪引擎）** 的三个核心 Agent Skills 与对应 JSON Schema 契约。你可以直接将其复制到 **Antigravity**、**Claude Code** 或 **OpenAI Codex** 的技能目录中使用。

> **开源边界说明**：本套件聚焦「如何用第一性原理拆解产业链、评估证据真实度与追踪产业逻辑演化」，**不包含**作者私有的数据分析公式、量化择时因子、买卖点计算模型或任何个人持仓数据。

## 包含的 Skills

| Skill 名称 | 核心职责 | 配套规范与契约 |
| :--- | :--- | :--- |
| **[`a-share-industrial-chain-selection`](./a-share-industrial-chain-selection/SKILL.md)** | 从客观产业变化出发，沿「主要矛盾 → 性能瓶颈 → 上游两层穿刺 → 全球格局与国产替代 → L1–L5 产业化五级证据 → 利润池迁移 → 遗漏排查（Missing Winner Check）」拆解产业核心环节与标的，配 100 分 8 维评分卡与乘法一票否决。 | [100 分评分卡](./a-share-industrial-chain-selection/references/scorecard.md) · [研究报告模板](./a-share-industrial-chain-selection/references/report-template.md) · [`board-schema.json`](./a-share-industrial-chain-selection/references/board-schema.json) |
| **[`sector-chain-evolution`](./sector-chain-evolution/SKILL.md)** | 拒绝所有行业一刀切套用硬件模板，定义 **6 大行业商业本质原型**（硬科技制造、生物周期、品牌出海、现金流底仓、医药器械、资源基建）；建立版本化 **活逻辑五态状态机**（`proposed / strengthened / revised / contested / invalidated`）与 **A/B 双轨池反查闭环**。 | [`chain-state-schema.json`](./sector-chain-evolution/references/chain-state-schema.json) |
| **[`policy-news-grading`](./policy-news-grading/SKILL.md)** | 对政策文件、行业事件、公司公告与调研纪要做信源权威分级（`L1–L4`）、`S/A/B/N` 四级严苛降噪，以及沿 `P(政策)→F(立项)→B(招采)→O(订单)→E(业绩)→C(回款)` 兑现链锚定，过滤 90% 的市场水稿与概念炒作。 | [`catalyst-schema.json`](./policy-news-grading/references/catalyst-schema.json) |

## 三大 Skill 如何协同工作

```text
  [政策 / 公告 / 研报 / 调研纪要]
                │
                ▼  ① policy-news-grading
     L1-L4 权威度 × S/A/B/N 四级降噪 × P-F-B-O-E-C 锚定
                │  (仅 S/A 级实质增量进入认知层)
                ▼  ② sector-chain-evolution
     匹配 6 大行业商业原型 → 更新四级拓扑 → 驱动活逻辑五态演化
                │  (触发深度拆解或池外异动基本面反查)
                ▼  ③ a-share-industrial-chain-selection
     主要矛盾 → 性能反推 → 上游两层穿刺 → L1-L5 实锤 → 100 分 + 乘法否决
                │
                ▼  标准 JSON 输出 (board-schema / chain-state / catalyst)
     [对接下游：实时市场观察面板 & 使用者自定义 SignalPlugin]
```

## 快速安装

按你所使用的 AI Agent 平台，将 `skills/` 下任意子目录复制到本地 skills 目录即可自动发现：

```sh
# 1. Antigravity / 通用 .agents 工作区约定
mkdir -p .agents/skills
cp -R skills/a-share-industrial-chain-selection skills/sector-chain-evolution skills/policy-news-grading .agents/skills/

# 2. Claude Code 用户级技能目录
mkdir -p ~/.claude/skills
cp -R skills/a-share-industrial-chain-selection skills/sector-chain-evolution skills/policy-news-grading ~/.claude/skills/

# 3. OpenAI Codex 用户级技能目录
mkdir -p ~/.codex/skills
cp -R skills/a-share-industrial-chain-selection skills/sector-chain-evolution skills/policy-news-grading ~/.codex/skills/
```

## 示例提示词

- **深度拆解一个 AI 重构产业**：
  > 使用 `a-share-industrial-chain-selection` 技能，分析「AI 数据中心液冷散热与高压直流供电（AIDC Power & Thermal）」当前的主要矛盾，从性能指标反推上游两层关键材料与部件，并按 L1–L5 证据标准和 100 分评分卡给出研究分层与反证条件。
- **建立一条可长期演进的产业链图谱**：
  > 使用 `sector-chain-evolution` 技能，先判断「具身智能灵巧手与微传动」适配哪个行业原型，输出符合 `chain-state-schema.json` 契约的四级节点与初始活逻辑卡片。
- **对今日行业新闻与公告做降噪分级**：
  > 使用 `policy-news-grading` 技能，把下面 15 条行业新闻按 `L1–L4` 与 `S/A/B/N` 严苛过滤，只保留推进 `P-F-B-O-E-C` 兑现链或直接证伪旧逻辑的条目，并输出标准 JSON。
