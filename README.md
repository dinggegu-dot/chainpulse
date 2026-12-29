# 链脉 · ChainPulse

**基准涨了，为什么大多数样本仍在下跌？** 链脉让研究者先拆开基准，再沿产业链找到产品，核对订单、交付和可能推翻判断的证据。

[打开在线演示](https://dinggegu-dot.github.io/chainpulse/) · [产品与验收](docs/product.md) · [研究 Skills](skills/README.md) · [BYOS 2.0](docs/byos.md) · [参与开发](CONTRIBUTING.md) · [MIT](LICENSE)

[![合成行情。模拟基准上涨 0.96%，中位数下跌 0.60%，21 家中有 14 家下跌。](docs/assets/observation.svg)](https://dinggegu-dot.github.io/chainpulse/#pulse)

## 用一分钟走一遍

下载仓库，按下文命令启动本地预览，或在允许本地脚本的浏览器中双击 [docs/index.html](docs/index.html)。网页使用本地静态资源，无需账户、行情密钥或构建工具。在线入口指向已发布版本，核对某个分支请使用对应副本。所有行情、企业角色与事件均为教学样例。

1. **看分歧**　在「市场观察」选择「少数领涨」，停在 D41、1 日。基准上涨 **0.96%**，21 家里只有 6 家上涨。展开「基准拆解」，低介电材料权重 24%，涨幅 3.20%，单项贡献 **0.768 个百分点**。
2. **查传导**　点「算力互联」，对照同组的 1、5、20 日表现。沿产业链找到第 3 层材料节点，再看「首批小单通过验证」。首单能验证什么？第二批采购、良率与回款还需要哪些证据？
3. **换情境**　在「观察档案」选择「资料缺失」。低介电材料缺可比涨跌幅，参考协议显示 `INSUFFICIENT_DATA`。回到市场，17 家有涨跌幅，19 家有成交额，只有 15 家可同时比较。基准留空。
4. **试着推翻判断**　在「研究工具」选择「高分有短板」，把产业化阶段拉满。总分达到 100，独立复核仍会保留关键短板。评分不能代替证据。

用图上的方向键或日期按钮回看。切到 20 日后按 Home 回到 D01，不会提前展示后续走势。日期、分组和观察窗口会随页面链接保留，搜索词和手动评分不会写入链接。

## 从哪一层开始

| 想解决的问题 | 仓库里的入口 |
| --- | --- |
| 复算页面的基准、分组、成交与覆盖 | [合成样本](examples/market.json) · [分数复算](examples/inspect_market.py) · [前端计算](docs/showcase/model.js) |
| 从一条产业链拆到材料或设备 | [算力互联](examples/chains/ai-compute-infra-chain.json) · [电力基建](examples/chains/aidc-grid-power-chain.json) · [具身智能](examples/chains/embodied-ai-chain.json) |
| 区分新证据、待核线索和证伪 | [假设](examples/research/theses.json) · [事件与修订](examples/research/catalysts.json) · [示范简报](examples/sample-industry-research-brief.md) |
| 用自己的工具开展研究 | [拆产业](skills/a-share-industrial-chain-selection/SKILL.md) · [追踪变化](skills/sector-chain-evolution/SKILL.md) · [核实事件](skills/policy-news-grading/SKILL.md) |
| 接入自有观察逻辑 | [接口与迁移](docs/byos.md) · [Python 协议](interfaces/signal_plugin_protocol.py) · [观察维度](interfaces/observation_dimensions.json) |
| 理解采样和隔离边界 | [架构与口径](docs/architecture.md) · [公开范围](docs/security-and-boundary.md) · [验收记录](docs/acceptance.md) |

## 本地运行与复算

只看页面时可直接打开 HTML，也可在仓库根目录使用 Python 标准库启动静态服务。

```sh
python3 -m http.server 8088 --bind 127.0.0.1 --directory docs
```

打开 [本地观察台](http://127.0.0.1:8088/)。复算与测试在另一个终端运行。Python 示例仅使用标准库，完整检查还需要 Node.js，实测版本见[验收记录](docs/acceptance.md)。

```sh
python3 -B examples/inspect_market.py --scene narrow --day 41 --window 1
python3 -B examples/inspect_observation.py
python3 -B scripts/check.py
```

Python 复算使用有理数，浏览器使用浮点数。测试逐项对照 3 种情境 × 41 日 × 3 个窗口，同时核对企业档案里的协议状态。[贡献指南](CONTRIBUTING.md) 说明怎样修改样本、生成资源和检查链接。

## 适用范围

这是一套可离线运行的研究练习和接口示例。合成日序与产业样板日期互相独立。成交份额表示活跃程度，无法单独说明净流入。日内练习从已知的合成日值拆分，不能用于历史回测。

BYOS（Bring Your Own Signal）只定义输入与输出。公开参考实现保留三种检查状态，不给出交易信号。仓库不含真实行情接入、账户管理、订单执行或收益承诺。
