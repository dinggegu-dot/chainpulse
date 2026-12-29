# BYOS 2.0 · 一条观察如何经过检查

做行情适配时，昨收缺失和价格持平需要两种不同的处理。运行仓库自带的 [例子](../examples/inspect_observation.py)，可以看到同一个产业样本在资料齐全、价格不可比和风险命中时的三种结果。

```sh
python3 -B examples/inspect_observation.py
```

```text
资料齐全 +2.00% REDACTED
缺少可比昨收 — INSUFFICIENT_DATA
客观风险命中 +2.00% BLOCKED_BY_RISK
```

样本来自[算力与互联产业树](../examples/chains/ai-compute-infra-chain.json)。价格、成交、风险状态和时间均为教学设定。程序只读仓库中的文件。

## 最小接入

1. 构造 `MarketPulseFrame`。给出实体、带时区的 ISO 时间（至少到秒，可选 1 至 6 位小数秒）、价格、除权口径昨收、实际成交额、可选预估额以及采样档。金额使用同一种货币单位。调用方负责确认价格来源、除权口径与时效。
2. 从对应的链和节点构造 `ChainNodeContext`。`node_depth` 是产品树深度 1 到 4。`evidence_level` 是产业化证据 L1 到 L5，可以跨相邻等级。两者独立。
3. 在 `ObservationSnapshot` 里加入成交份额及四项客观风险状态。有证据才填 `True` 或 `False`，缺失填 `None`。用 `missing_fields` 查看字段名。
4. 调用 [参考实现](../interfaces/signal_plugin_protocol.py) 的 `evaluate`。它只给出检查结果，无交易动作。第三方实现需在调用前自行执行同样的校验。协议没有自动加载插件的功能。

| 读数 | 单位与缺失处理 |
| --- | --- |
| `pct_change` | 小数比率，0.02 表示 2%。真实持平为 0，价格无效或除权未对齐返回 `None` |
| `macro_camp_share_pct` | 百分数，12.5 表示 12.5%。范围 0 到 100。样本全集成交不齐时，调用方传入 `None` |
| `turnover_amount` | 已成交金额。0 有效，缺失、负数和非有限值无效。预估额不能补缺 |
| `confidence` | 参考实现始终为 `None`，没有合成的置信度 |

## 结果优先级

| 顺序 | 条件 | 参考结果 |
| --- | --- | --- |
| 1 | 特殊处理或极端估值任一明确命中，哪怕其他项缺失 | `BLOCKED_BY_RISK` |
| 2 | 缺可比报价、必填字段无效，或任一风险状态未核实 | `INSUFFICIENT_DATA` |
| 3 | 检查完成 | `REDACTED`，未输出选股或择时结论 |

演示只用有成交金额的成员展示已知份额，并标注分子和分母的覆盖数。协议要求全样本口径，任一成员缺金额都不传已知份额。使用者接入时需在传入份额前独立核对覆盖，参考接口无法自行还原原始分母。

解禁和减持是提示项，两者明确命中时仍需单独核验。`REDACTED` 不代表安全。接口是代码约定，调用方仍然需要在受信任的环境中运行代码，管理数据权限和日志。请勿将私有特征或真实持仓提交到示例目录。

## 从 1.x 迁移

- 旧代码如果直接对 `pct_change` 做算术，先判断 `is None`。请不要使用 `value or 0`。
- `RedTeamChecks()` 的四项默认值改为未知。原来依赖无参构造的调用方需要按实际核验情况填入各项。`has_hard_blocker` 只表示明确命中，还要判断 `is_complete`。
- 消费端增加 `INSUFFICIENT_DATA` 分支。插件方法和其余状态名保留，示例版本改为 2.0.0。
