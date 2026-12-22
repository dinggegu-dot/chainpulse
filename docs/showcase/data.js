/* Pure public industrial taxonomy + synthetic educational market simulation data.
 * Zero private indicators, zero personal holdings, zero proprietary formulas.
 */

window.SHOWCASE_DATA = {
  archetypes: [
    {
      id: "tech_hardware",
      name: "硬科技与精密制造",
      note: "核心抓性能极限与上游两层材料/设备卡点，利润往往留存在高认证壁垒的微结构部件与特种材料。",
      layers: ["上游特种材料与加工母机", "核心零部件与动力", "传感与端侧控制", "整机集成", "商业化落地"]
    },
    {
      id: "resource_infra",
      name: "周期资源与基建工程",
      note: "核心抓全球资本开支刚需、设备扩产周期与高等级基础原材料供给弹性。",
      layers: ["资源禀赋与规划立项", "大宗基材与核心一次装备", "主干建设与总包", "运维与涨价传导"]
    },
    {
      id: "brand_global",
      name: "品牌与制造业出海",
      note: "核心抓国内供应链成本底座、海外本地化产能与自主品牌渠道定价权，同步核验关税与汇兑敞口。",
      layers: ["研发与供应链底座", "海外本地产能配套", "自主品牌与渠道", "售后与关税敞口"]
    },
    {
      id: "agri_cycle",
      name: "农林牧渔与生物周期",
      note: "核心跟踪产能去化周期主体、种源育种壁垒与养殖效率，绝不可套用硬科技线性扩张思维。",
      layers: ["种源与生物育种", "饲料动保与农机", "规模养殖产能主体", "深加工与下游渠道"]
    },
    {
      id: "pharma_bio",
      name: "创新药与医疗器械",
      note: "核心抓临床里程碑读出、靶点差异化与海外授权（BD），以里程碑概率与现金跑道约束叙事。",
      layers: ["生命科学上游设备耗材", "创新管线研发", "临床验证与出海 BD", "商业化放量与准入"]
    },
    {
      id: "dividend_defensive",
      name: "高股息现金流底仓",
      note: "非上下游线性产业链，按自由现金流永续性与资产负债表护城河分层。",
      layers: ["公用事业类债现金流", "优质商业银行", "能源交通基建央企", "低估现金流消费龙头"]
    }
  ],

  chains: [
    {
      id: "embodied_ai",
      name: "具身智能 · 物理 AI",
      archetype: "tech_hardware",
      contradictionTitle: "主要矛盾：高精度长寿命执行器的 BOM 降本与微米级量产良率",
      contradictionDesc: "人形机器人走向工业实用化的第一硬件约束，在于线性/旋转关节与灵巧手既要承受高频重载，又要靠国产设备与材料工艺把单机成本压进商业回收线。",
      shiftCond: "当内螺纹磨床与六维力标定完成自动化降本后，主要矛盾将向真机数据闭环与灵巧操作泛化迁移。",
      nodes: [
        {
          id: "ea_1", depth: 1, name: "躯干与四肢高精度执行器", layer: "L1 主环节",
          stage: "L4", retention: "高利润留存", pfboec: "O",
          bottleneck: "高推重比、抗冲击与批量一致性平衡。",
          globalGap: "旋转减速器国产化较快，高端线性丝杠与精密设备仍处关键突破期。",
          relayZone: "pioneer_divergence",
          theses: [
            { status: "strengthened", title: "头部本体厂进入千台至万台级小批产线验证", body: "多方公开供应链与工厂投产信息交叉印证，硬件从实验室原型正式迈入量产爬坡考核期。", falsification: "若主要整机厂连续两季下修交付指引则逻辑降级。" }
          ]
        },
        {
          id: "ea_2", depth: 2, name: "行星滚柱丝杠（线性关节卡点）", layer: "L2 细分卡点",
          stage: "L3-L4", retention: "极高壁垒", pfboec: "B",
          bottleneck: "螺母内螺纹微米级磨削精度、热处理变形控制与单根节拍成本。",
          globalGap: "海外龙头垄断精密级产品，国产厂商正集中攻克认证与批量良率。",
          relayZone: "active_relay",
          theses: [
            { status: "revised", title: "加工路径从全进口磨床转向“国产磨床+以车代磨”组合", body: "修正点：单靠进口设备扩产成本过高且交期受限，具备工艺自研与设备协同能力的厂商更具降本弹性。", falsification: "若无油/滚珠替代方案在低负载关节大规模取代滚柱丝杠则价值量下修。" }
          ]
        },
        {
          id: "ea_3", depth: 3, name: "高精度内螺纹磨床与旋风铣母机", layer: "L3 一级上游设备",
          stage: "L3-L4", retention: "卖水人高毛利", pfboec: "B",
          bottleneck: "海外顶级磨床交期超 12 个月，直接卡住全行业丝杠有效产能扩张速度。",
          globalGap: "国产精密数控母机迎来 0→1 验证窗口，属于典型的“上游追两层”隐形利润池。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "proposed", title: "丝杠扩产先行指标：内螺纹磨床订单领先零部件放量 2–3 季", body: "按资本开支传导规律，上游加工母机往往先于下游零部件兑现订单增量。", falsification: "若国产母机精度稳定性无法通过连续 24 小时量产考核则证伪。" }
          ]
        },
        {
          id: "ea_4", depth: 4, name: "高纯净特种轴承钢与超硬砂轮耗材", layer: "L4 二级上游原料",
          stage: "L4", retention: "稳健耗材复购", pfboec: "O",
          bottleneck: "冶金夹杂物控制与金相均匀性决定丝杠疲劳寿命，砂轮属消耗品随产量线性消耗。",
          globalGap: "成本占比极低但失效代价极高，认证一旦通过粘性极强。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "contested", title: "当前绝对需求体量尚小，弹性依赖跨高端轴承/航空共振", body: "分歧点：单纯人形机器人对特钢的短期吨位拉动有限，需核验同一产线是否承接航空与工业母机需求。", falsification: "若仅停留在概念宣传而无高端特钢真实毛利率改善则归入 D 类。" }
          ]
        },
        {
          id: "ea_5", depth: 2, name: "灵巧手微传动与电子皮肤触觉阵列", layer: "L2 细分卡点",
          stage: "L2-L3", retention: "0→1 高赔率", pfboec: "F",
          bottleneck: "极小空间内集成多自由度驱动、抗蠕变腱绳与高敏滑移力觉传感。",
          globalGap: "灵巧手技术路线仍在快速迭代，柔性触觉阵列国内外几乎处于同一起跑线。",
          relayZone: "active_relay",
          theses: [
            { status: "proposed", title: "产业焦点从“能走路”转向“能干活”，灵巧手价值占比提升", body: "工业分拣与精密装配需求倒逼末端自由度与触觉感知升级。", falsification: "若主流工业场景长期仅采用两指夹爪即可覆盖需求，则多指灵巧手放量延后。" }
          ]
        },
        {
          id: "ea_6", depth: 2, name: "整机轻量化结构与 PEEK 工程塑料替代", layer: "L2 细分卡点",
          stage: "L4-L5", retention: "材料减重刚需", pfboec: "O",
          bottleneck: "在不牺牲刚度与耐磨性的前提下压降关节自重、延长整机续航与动态响应。",
          globalGap: "国内已实现 PEEK 树脂聚合量产，高壁垒盈利池继续向上游单体集中。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "proposed", title: "轻量化推动工程塑料替代部分金属结构件与传动齿轮", body: "整机续航与关节惯量要求提升轻量化材料渗透率。", falsification: "若轻量化材料在长期高负载工况下耐磨寿命不达标则放缓替代。" }
          ]
        },
        {
          id: "ea_7", depth: 3, name: "氟酮（DFBP）高纯核心单体（PEEK 上游）", layer: "L3 一级上游单体",
          stage: "L5", retention: "高集中度", pfboec: "O",
          bottleneck: "合成 PEEK 的关键上游单体，高纯度合成工艺与环保审批构成供给壁垒。",
          globalGap: "玩家稀缺且同时承接航空/汽车/电子多重独立需求。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "invalidated", title: "历史防坑记录：仅凭“拟建千吨规划”宣称切入产业链", body: "证伪归档：缺乏客户认证（L3）与环保投产实锤的纯规划产能，在行业景气期往往难以兑现利润。", falsification: "永久归档作为 Missing Winner Check 的反面教材。" }
          ]
        }
      ],
      relay: {
        pioneer: "躯干旋转减速器与总成代表环节（前期认知充分、进入量产交付兑现考核）",
        active: "行星滚柱丝杠、灵巧手微传动与柔性触觉（景气扩散与技术迭代主攻带）",
        coiling: "内螺纹磨床母机、超硬砂轮与 DFBP 核心单体（3–4 级上游高壁垒蓄势区）"
      }
    },
    {
      id: "ai_compute_infra",
      name: "AI 算力与高速互联底座",
      archetype: "tech_hardware",
      contradictionTitle: "主要矛盾：十万卡集群下的 224G 高频信号损耗与 100kW+ 液冷可靠性极限",
      contradictionDesc: "单芯片制程演进放缓后，集群有效算力愈发卡在片间/柜间互联带宽损耗与极高热密度散热；真正的隐形利润池正向上游高频特种材料迁移。",
      shiftCond: "当 1.6T 光互联与全液冷成为大集群标配，利润将向扩产周期最长、认证壁垒最高的特种树脂/铜箔/光芯片集中。",
      nodes: [
        {
          id: "ac_1", depth: 1, name: "1.6T 光互联与高速服务器背板", layer: "L1 主环节",
          stage: "L4-L5", retention: "高集中度", pfboec: "E",
          bottleneck: "224G 速率下传输损耗指数级放大，功耗与误码率控制难度陡增。",
          globalGap: "下游封装全球领先，核心弹性在更上游的光芯片与高速基材。",
          relayZone: "pioneer_divergence",
          theses: [
            { status: "strengthened", title: "云厂商资本开支向 1.6T 与下一代高密机柜加速切换", body: "多季公开 CapEx 指引与高速交换机迭代节奏形成交叉印证。", falsification: "若大模型推理算力变现不及预期引发云厂资本开支下修则重估。" }
          ]
        },
        {
          id: "ac_2", depth: 2, name: "超高多层高速 PCB / M8 级覆铜板", layer: "L2 细分卡点",
          stage: "L5", retention: "高利润留存", pfboec: "E",
          bottleneck: "超低介电损耗（Df）、高厚径比微孔加工与多层板对准良率。",
          globalGap: "龙头格局清晰，但决定 M8 级覆铜板性能上限的决定性变量在更上游材料。",
          relayZone: "active_relay",
          theses: [
            { status: "strengthened", title: "服务器板层数与材料等级同步跃升，单位价值量非线性抬升", body: "由普通高频材料切换至超低损耗 M8 级体系，显著拉大头部良率门槛。", falsification: "若正交背板/全光互连提前绕过部分 PCB 环节需修正单机价值量假设。" }
          ]
        },
        {
          id: "ac_3", depth: 3, name: "碳氢/PPO 特种树脂、HVLP 铜箔与低介电电子布", layer: "L3 一级上游材料",
          stage: "L3-L4", retention: "极高壁垒", pfboec: "O",
          bottleneck: "极低粗糙度铜箔表面处理与低 Df 树脂配方认证周期长达 12–18 个月。",
          globalGap: "长期由日美龙头主导，国产厂商正处 0→1 向 1→N 放量临界点。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "proposed", title: "上游特种材料扩产刚性强于下游板厂，存在阶段性紧缺溢价", body: "窑炉、特种合成装置与客户验证周期叠加，使供给弹性远慢于算力需求。", falsification: "若海外材料龙头大幅降价扩产或国产验证延期超过两季则预期差收窄。" }
          ]
        },
        {
          id: "ac_4", depth: 4, name: "低 α 球形硅微粉与特种石英纤维原料", layer: "L4 二级上游填料",
          stage: "L4", retention: "隐形高毛利", pfboec: "O",
          bottleneck: "成本占比极低，但直接决定覆铜板热膨胀系数与高频信号完整性。",
          globalGap: "典型“成本低、失效代价极高”的隐形卡点，同时服务 AI 算力与先进封装。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "revised", title: "由单算力主线升级为“高速覆铜板 + 先进封装载板”双需求共振", body: "修正点：核查确认同一高纯球形硅微粉产线同时承接两条独立高景气需求。", falsification: "若高端产品收入占比长期低于预期，无法拉动公司整体毛利则降权。" }
          ]
        },
        {
          id: "ac_5", depth: 2, name: "全液冷盲插快接头（UQD）与 CDU 分配单元", layer: "L2 细分卡点",
          stage: "L4", retention: "高可靠性溢价", pfboec: "O",
          bottleneck: "千次带压插拔零滴漏，漏液一次即导致百万元级算力节点损毁。",
          globalGap: "海外传统巨头享有极高溢价，国产通过严苛测试的稀缺玩家逐步切入。",
          relayZone: "active_relay",
          theses: [
            { status: "strengthened", title: "单机柜功耗突破 100kW+，液冷从“可选降耗”转为“唯一物理必选项”", body: "符合量变到质变临界点特征，行业渗透率进入加速段。", falsification: "若通用快接头出现低价同质化竞争导致毛利率下滑则重新评估定价权。" }
          ]
        }
      ],
      relay: {
        pioneer: "下游光模块封装与通用组装环节（充分定价、进入业绩高基数检验）",
        active: "M8 高速板卡、高端光芯片与高可靠性液冷快接头（景气主攻带）",
        coiling: "PPO/碳氢特种树脂、HVLP 铜箔、低介电电子布与球形硅微粉（上游两层隐形卡点）"
      }
    },
    {
      id: "aidc_grid_power",
      name: "AIDC 电力与特高压电网",
      archetype: "resource_infra",
      contradictionTitle: "主要矛盾：全球电网扩容与 AI 供电刚需 vs 主变与核心元器件 2–3 年扩产周期",
      contradictionDesc: "AI 算力的底层物理约束是稳定电力与并网速度。欧美电网老化叠加数据中心爆发，拉长主变交付周期，推动传统一次装备与新型 AIDC 直流配电共振。",
      shiftCond: "当海外常规变压器交付瓶颈逐步缓解，增量焦点将向特高压柔直与 AIDC 固态变压器（SST）/ 800V 直流架构迁移。",
      nodes: [
        {
          id: "gp_1", depth: 1, name: "特高压柔性直流与主网变压器出海", layer: "L1 主环节",
          stage: "L5", retention: "高集中度", pfboec: "E",
          bottleneck: "海外严格电力准入认证、长周期交付信誉与特高压系统级控保壁垒。",
          globalGap: "国内特高压全链全球领先，具备海外产能与认证的龙头享有量价红利。",
          relayZone: "pioneer_divergence",
          theses: [
            { status: "strengthened", title: "全球电网资本开支与电力设备出口排期维持高景气", body: "海关出口数据与头部设备厂在手订单交叉验证，业绩与回款质量扎实。", falsification: "若海外贸易壁垒升级或电网审批节奏显著放缓则逻辑修正。" }
          ]
        },
        {
          id: "gp_2", depth: 2, name: "超高压/特高压有载分接开关与高压套管", layer: "L2 细分卡点",
          stage: "L4-L5", retention: "极高利润留存", pfboec: "E",
          bottleneck: "带负载高频切档的机械与灭弧可靠性，失效即导致整台主变停运。",
          globalGap: "海外双寡头格局极稳固，国内在超高压级实现实质国产替代突破。",
          relayZone: "active_relay",
          theses: [
            { status: "strengthened", title: "成本占比不高但决定主变运行寿命，呈现极强议价与毛利留存", body: "典型高壁垒核心零部件，跟随海内外主变出货享受双重放量。", falsification: "若特高压示范挂网运行出现可靠性故障将直接打击替代节奏。" }
          ]
        },
        {
          id: "gp_3", depth: 3, name: "高磁感取向硅钢（HiB 级）与特种绝缘材料", layer: "L3 一级上游基材",
          stage: "L5", retention: "供给刚性", pfboec: "O",
          bottleneck: "决定变压器空载铁损与能效等级，冶炼冷轧与高温退火工艺门槛极高。",
          globalGap: "高等级产能高度集中于少数头部钢厂，扩产周期漫长。",
          relayZone: "upstream_coiling",
          theses: [
            { status: "revised", title: "区分普通硅钢与 HiB 高等级硅钢：仅高等级具备盈利韧性", body: "修正点：低牌号产能易过剩，必须锚定能效升级所需的高磁感极薄规格。", falsification: "若大宗钢价下行带动高等级硅钢加工费同步回落则下调弹性评价。" }
          ]
        },
        {
          id: "gp_4", depth: 2, name: "AIDC 高压直流（HVDC）与固态变压器（SST）", layer: "L2 细分卡点",
          stage: "L3-L4", retention: "架构跃迁红利", pfboec: "B",
          bottleneck: "应对 AI 算力毫秒级阶跃功率冲击，压缩配电占地面积并提升转换效率。",
          globalGap: "数据中心供电架构正从传统 UPS 向 HVDC / SST 升级，处于 0→1 向 1→N 切换点。",
          relayZone: "active_relay",
          theses: [
            { status: "proposed", title: "高密 AI 机房倒逼配电架构革新，碳化硅功率器件与 SST 渗透提速", body: "随着单机柜功率攀升，传统工频变压器体积与损耗成为机房扩容约束。", falsification: "若新一代数据中心因成本考量推迟 SST 导入、沿用改进型 UPS 则节奏放缓。" }
          ]
        }
      ],
      relay: {
        pioneer: "常规特高压整机与主网变压器出口龙头（主线领涨与业绩兑现期）",
        active: "有载分接开关、柔直换流阀与 AIDC 高压直流/SST 配电（高壁垒主攻带）",
        coiling: "HiB 高磁感取向硅钢、高压套管与特种绝缘材料（上游基材与核心元件蓄势区）"
      }
    }
  ],

  busModes: {
    intraday: {
      label: "⚡ 盘中交易态（动态双速）",
      focusSpeed: "2.0s / 帧",
      marketSpeed: "15.0s / 全市场脉冲",
      memoryFootprint: "4.1 MB 单槽 · 0 磁盘写入",
      alignment: "已对齐（官报因子 + 昨收交叉校验）",
      heartbeatActive: true,
      desc: "前台自动开启「焦点观察池 + 当前点开标的 2s 极速流」与「全市场 5,500+ 标的 15s 单包脉冲」；点开任意非焦点标的 ~80ms 即升格进 2s 流，切走 20s 自动退回 15s 档。"
    },
    background: {
      label: "🌙 后台降频护航（>60s 隐藏）",
      focusSpeed: "60.0s / 护航采样",
      marketSpeed: "暂停全市场扫描",
      memoryFootprint: "3.8 MB 常驻 · 0 磁盘写入",
      alignment: "保持当日校验态",
      heartbeatActive: false,
      desc: "当浏览器标签页不可见超过 60 秒，总线自动降频至 60s 低功耗护航档，保留核心红队/风控桌面提醒同时大幅降低网络与 CPU 占用。"
    },
    sleep: {
      label: "💤 午休 / 盘后休眠态",
      focusSpeed: "0 Hz（完全休眠）",
      marketSpeed: "0 Hz · 0 CPU 占用",
      memoryFootprint: "只读快照 · 18:45 官报接管",
      alignment: "官方前复权正式归档",
      heartbeatActive: false,
      desc: "非交易时段（午休、收盘后、周末及节假日）彻底停轮询、零 CPU 空转；18:45 收盘官报入库后自动无缝让位，确保复盘口径 100% 统一。"
    },
    exdiv: {
      label: "🔄 除权除息日校准演练",
      focusSpeed: "2.0s / 已等比折算",
      marketSpeed: "15.0s / 自动防跳空",
      memoryFootprint: "4.1 MB · 历史底账只读保护",
      alignment: "双保险触发：昨收比值反推校验通过",
      heartbeatActive: true,
      desc: "开盘前 09:15 读取官方 adj_factor，同时与盘口 pre_close 交叉比对；若遇分红送转，所有参考价位只读等比折算，杜绝除权日误报风控红灯，且绝不篡改原始历史数据。"
    }
  },

  workflows: [
    {
      id: "morning",
      title: "☀️ 01 · 晨报锚定",
      time: "06:00–09:15",
      goal: ["500–800 字高密度增量晨报，替代盲目刷资讯", "只看昨晚新研报/S-A 级情报对存量产业链活逻辑的真实改动", "核对今日高危公告与事件日历"],
      visible: ["昨日研报增量与固定原文锚点", "七大宏观阵营资金流变化摘要", "旗舰产业链内部传棒最新阶段"],
      hidden: ["盘中实时闪烁行情", "未经验证的 B/N 级二手水稿", "重度历史回测参数表"]
    },
    {
      id: "intraday",
      title: "⚡ 02 · 盘中静默 HUD",
      time: "09:15–15:05",
      goal: ["极低情绪干扰：把复杂判断留在盘前盘后，盘中只做客观跟随", "2s 焦点流 + 九周期尾帧动态缝合 + 虚线预估全天成交额防假放量", "红队风险异常发生时即时提示"],
      visible: ["双速总线健康状态灯", "精简焦点观察列", "多周期极简双联走势与成交额图"],
      hidden: ["长篇研报全文与多空辩论噪音", "繁杂的宏观配置设置抽屉", "易诱发冲动操作的多余弹窗"]
    },
    {
      id: "postclose",
      title: "🌙 03 · 盘后三分钟复盘",
      time: "15:05 后",
      goal: ["18:45 官方前复权数据自动归档接管", "批阅 B 轨池外异动反查队列，将真产业增量与假蹭概念分开", "核查买前红队排雷并更新次日观察焦点"],
      visible: ["盘后增量变化 Delta 摘要", "B 轨异动基本面反查卡", "客观红队风控体检结果"],
      hidden: ["盘中分时临时波动槽", "已归档的历史静态档案表"]
    },
    {
      id: "research",
      title: "🧬 04 · 深度产业投研",
      time: "全天候",
      goal: ["用开源产业 Skills 拆解新赛道、维护四级穿刺拓扑与活逻辑", "横向对比同一细分卡点内不同企业的 L1–L5 产业化实锤", "追踪宏观七大阵营与链内子环节跨月演进"],
      visible: ["四级产业链拓扑与瓶颈剖析", "活逻辑五态演化时间线", "100 分评分卡与乘法一票否决诊断"],
      hidden: ["盘中高频心跳闪烁提示"]
    }
  ],

  macroCamps: [
    { name: "硬科技与 AI 算力", share: 26.4, delta: "+2.1 pp", tone: "up", chainId: "ai_compute_infra", note: "成交额加权活跃 · 景气向 L3/L4 上游特种材料扩散" },
    { name: "电网与 AIDC 电力基建", share: 14.8, delta: "+1.6 pp", tone: "up", chainId: "aidc_grid_power", note: "逆风承接突出 · 全球主变与 AIDC 直流配电共振" },
    { name: "高端制造与具身智能", share: 17.2, delta: "+0.9 pp", tone: "up", chainId: "embodied_ai", note: "链内传棒清晰 · 执行器向微传动/母机扩散" },
    { name: "高股息现金流底仓", share: 13.5, delta: "-0.7 pp", tone: "neutral", chainId: null, note: "类债稳健承接 · 波动率维持低位" },
    { name: "资源与基础材料周期", share: 11.4, delta: "+0.3 pp", tone: "neutral", chainId: null, note: "供需紧平衡分支局部活跃" },
    { name: "农牧与必选消费医药", share: 10.1, delta: "-1.1 pp", tone: "down", chainId: null, note: "底部产能去化观察期，静待基本面催化" },
    { name: "金融与地产链情绪", share: 6.6, delta: "-3.1 pp", tone: "down", chainId: null, note: "风险偏好脉冲减弱，资金回流实体产业主线" }
  ],

  sampleEntities: [
    {
      id: "DEMO-AC01",
      name: "高频低介电特种材料代表（教学合成样本）",
      sectorId: "ai_compute_infra",
      nodeId: "ac_l3_resin_foil",
      nodeLabel: "L3 一级上游材料 · M8 特种树脂 / HVLP 铜箔",
      evidence: "L4 小批量",
      pfboec: "O",
      thesisStatus: "strengthened",
      relayZone: "upstream_coiling",
      liquidityNote: "日均成交活跃（合成演示），当前盘中预估全天成交额为近 20 日均值 1.38×",
      redTeam: {
        stRisk: false,
        extremeVal: false,
        lockup30d: false,
        reduction: false,
        summary: "4 项客观基础排雷全部绿灯通过，允许传递至私有 SignalPlugin 进行进一步研判。"
      },
      series: {
        daily: [42.1, 42.6, 41.9, 42.4, 43.2, 43.0, 42.8, 43.5, 44.1, 43.9, 44.6, 45.2, 44.9, 45.8, 46.3, 46.0, 46.9, 47.4, 47.1, 48.2, 48.8, 48.5, 49.4, 50.1],
        m60: [47.2, 47.5, 47.4, 47.8, 48.0, 47.9, 48.3, 48.5, 48.4, 48.7, 48.9, 48.8, 49.1, 49.0, 49.3, 49.5, 49.4, 49.7, 49.9, 49.8, 50.0, 50.2, 50.0, 50.1],
        m15: [49.4, 49.5, 49.4, 49.6, 49.7, 49.6, 49.8, 49.9, 49.8, 49.9, 50.0, 49.9, 50.0, 50.1, 50.0, 50.2, 50.1, 50.0, 50.1, 50.2, 50.1, 50.0, 50.1, 50.1]
      },
      vols: {
        daily: [4.2, 3.9, 3.6, 4.0, 4.8, 4.1, 3.7, 4.5, 5.1, 4.4, 5.3, 5.8, 4.9, 6.2, 6.0, 5.1, 6.4, 6.8, 5.5, 7.1, 7.4, 6.0, 7.6, 8.2],
        m60: [1.1, 1.0, 0.9, 1.2, 1.4, 1.1, 1.3, 1.5, 1.2, 1.4, 1.6, 1.3, 1.7, 1.5, 1.8, 1.9, 1.6, 2.0, 2.1, 1.8, 2.0, 2.2, 1.9, 2.1],
        m15: [0.32, 0.28, 0.25, 0.34, 0.38, 0.31, 0.36, 0.42, 0.35, 0.39, 0.44, 0.37, 0.45, 0.48, 0.41, 0.52, 0.46, 0.43, 0.49, 0.54, 0.47, 0.44, 0.51, 0.53]
      }
    },
    {
      id: "DEMO-EA01",
      name: "精密内螺纹磨床母机代表（教学合成样本）",
      sectorId: "embodied_ai",
      nodeId: "ea_l3_grinder",
      nodeLabel: "L3 一级上游母机 · 丝杠高精度内螺纹磨床",
      evidence: "L3-L4 验证向小批",
      pfboec: "B",
      thesisStatus: "proposed",
      relayZone: "upstream_coiling",
      liquidityNote: "温和放量（合成演示），招采/送样里程碑处于关键验证窗口",
      redTeam: {
        stRisk: false,
        extremeVal: false,
        lockup30d: true,
        reduction: false,
        summary: "基础排雷通过，但提示软预警：未来 30 日内存在局部限售解禁窗口，需关注流动性供给。"
      },
      series: {
        daily: [28.4, 28.0, 27.6, 27.9, 28.2, 28.1, 28.5, 28.3, 28.8, 29.0, 28.7, 29.1, 29.5, 29.2, 29.6, 30.1, 29.8, 30.4, 30.8, 30.5, 31.0, 31.4, 31.2, 31.9],
        m60: [30.1, 30.3, 30.2, 30.5, 30.4, 30.6, 30.8, 30.7, 30.9, 31.0, 30.9, 31.1, 31.3, 31.2, 31.4, 31.3, 31.5, 31.6, 31.5, 31.7, 31.8, 31.7, 31.8, 31.9],
        m15: [31.2, 31.3, 31.2, 31.4, 31.3, 31.5, 31.5, 31.6, 31.5, 31.6, 31.7, 31.6, 31.7, 31.8, 31.7, 31.8, 31.8, 31.9, 31.8, 31.9, 31.8, 31.9, 31.8, 31.9]
      },
      vols: {
        daily: [2.8, 2.5, 2.3, 2.6, 2.9, 2.7, 3.1, 2.8, 3.4, 3.6, 3.0, 3.5, 4.0, 3.4, 3.9, 4.4, 3.8, 4.7, 5.0, 4.1, 4.8, 5.2, 4.5, 5.6],
        m60: [0.7, 0.6, 0.6, 0.8, 0.9, 0.8, 1.0, 0.9, 1.1, 1.0, 0.9, 1.1, 1.2, 1.0, 1.2, 1.1, 1.3, 1.4, 1.2, 1.3, 1.4, 1.3, 1.4, 1.5],
        m15: [0.18, 0.16, 0.15, 0.21, 0.19, 0.22, 0.24, 0.25, 0.22, 0.26, 0.28, 0.24, 0.27, 0.30, 0.26, 0.29, 0.31, 0.34, 0.29, 0.33, 0.30, 0.35, 0.32, 0.36]
      }
    },
    {
      id: "DEMO-RISK",
      name: "纯概念映射反面标本（红队拦截演示）",
      sectorId: "embodied_ai",
      nodeId: "ea_l2_tactile",
      nodeLabel: "仅签署无金额框架协议 · 无 L3+ 实锤",
      evidence: "L1 研发/概念",
      pfboec: "NONE",
      thesisStatus: "invalidated",
      relayZone: "pioneer_divergence",
      liquidityNote: "短期情绪脉冲伴高换手（合成演示），无对应产品收入与客户认证",
      redTeam: {
        stRisk: false,
        extremeVal: true,
        lockup30d: false,
        reduction: true,
        summary: "触发硬拦截：极端高估值泡沫风险 + 近期重要股东减持公告，客观红队在进入 SignalPlugin 前直接熔断拦截。"
      },
      series: {
        daily: [12.0, 12.2, 12.1, 12.5, 13.4, 14.7, 16.2, 17.8, 19.6, 21.5, 20.1, 22.0, 23.4, 21.8, 19.9, 20.8, 18.9, 17.4, 18.1, 16.8, 15.9, 16.2, 15.1, 14.6],
        m60: [17.8, 17.4, 17.1, 16.9, 17.2, 16.6, 16.2, 16.4, 15.9, 15.7, 16.0, 15.5, 15.3, 15.6, 15.2, 15.0, 15.2, 14.9, 14.8, 15.0, 14.7, 14.8, 14.7, 14.6],
        m15: [15.2, 15.1, 15.0, 15.1, 14.9, 15.0, 14.8, 14.9, 14.8, 14.7, 14.8, 14.7, 14.6, 14.7, 14.6, 14.7, 14.6, 14.5, 14.6, 14.6, 14.5, 14.6, 14.6, 14.6]
      },
      vols: {
        daily: [1.5, 1.8, 1.7, 2.4, 5.1, 8.8, 11.2, 13.5, 16.0, 18.4, 15.2, 17.9, 19.1, 14.3, 11.8, 12.2, 9.6, 8.2, 8.9, 7.1, 6.4, 6.0, 5.2, 4.9],
        m60: [3.4, 3.1, 2.8, 2.6, 2.9, 2.3, 2.1, 2.4, 1.9, 1.8, 2.0, 1.7, 1.6, 1.8, 1.5, 1.4, 1.6, 1.3, 1.3, 1.5, 1.2, 1.3, 1.2, 1.2],
        m15: [0.62, 0.55, 0.48, 0.51, 0.44, 0.47, 0.41, 0.43, 0.39, 0.36, 0.40, 0.35, 0.33, 0.36, 0.32, 0.35, 0.31, 0.29, 0.32, 0.33, 0.29, 0.31, 0.30, 0.31]
      }
    }
  ],

  skills: [
    {
      name: "a-share-industrial-chain-selection",
      title: "产业链核心环节与标的深度筛选",
      desc: "11 步推理流水线：从客观产业变化出发，找主要矛盾、从性能指标反推材料/工艺、至少向上游追两层、按 L1–L5 标定证据并执行 Missing Winner Check 与乘法一票否决。",
      schema: "skills/a-share-industrial-chain-selection/references/board-schema.json",
      url: "https://github.com/dinggegu-dot/industrial-cognition-public/tree/main/skills/a-share-industrial-chain-selection"
    },
    {
      name: "sector-chain-evolution",
      title: "六大行业商业原型与活逻辑状态机",
      desc: "按行业商业本质匹配 6 大原型，支持四级父子穿刺；用 proposed → strengthened → revised → contested → invalidated 状态机追踪逻辑演化，并维护 A/B 双轨反查闭环。",
      schema: "skills/sector-chain-evolution/references/chain-state-schema.json",
      url: "https://github.com/dinggegu-dot/industrial-cognition-public/tree/main/skills/sector-chain-evolution"
    },
    {
      name: "policy-news-grading",
      title: "政策与产业情报 S/A/B/N 严苛降噪",
      desc: "按 L1–L4 信源权威度排序，用 S/A/B/N 四级漏斗挡住 90% 水稿与概念炒作，并将每条高价值增量强制锚定至 P→F→B→O→E→C 产业兑现链。",
      schema: "skills/policy-news-grading/references/catalyst-schema.json",
      url: "https://github.com/dinggegu-dot/industrial-cognition-public/tree/main/skills/policy-news-grading"
    }
  ],

  vetoDims: [
    { key: "space", label: "A. 产业空间", max: 15, critical: true, desc: "技术范式迁移、渗透率与真实可触达空间" },
    { key: "barrier", label: "B. 技术壁垒", max: 15, critical: true, desc: "决定系统上限或良率的工艺、专利与认证门槛" },
    { key: "sub", label: "C. 国产替代价值", max: 15, critical: false, desc: "海外垄断集中度与国内真实突破项" },
    { key: "stage", label: "D. 产业化阶段 (L1–L5)", max: 15, critical: true, desc: "研发→送样→认证→小批→批量量产实锤" },
    { key: "profit", label: "E. 利润弹性与留存", max: 15, critical: true, desc: "量价结构、增量毛利与现金流转化能力" },
    { key: "supply", label: "F. 供需格局", max: 10, critical: true, desc: "扩产周期、供给弹性与定价权持续性" },
    { key: "resonance", label: "G. 多产业共振", max: 5, critical: false, desc: "同一产品/产线真实承接多条独立需求主线" },
    { key: "gap", label: "H. 市场预期差", max: 10, critical: true, desc: "是否存在尚未充分定价的可验证认知差" }
  ],

  vetoPresets: {
    tierA: { label: "A 类 · L5 确定性龙头", vals: { space: 13, barrier: 13, sub: 12, stage: 14, profit: 13, supply: 8, resonance: 3, gap: 7 } },
    tierC: { label: "C 类 · 上游隐形材料 L4", vals: { space: 14, barrier: 14, sub: 13, stage: 11, profit: 12, supply: 9, resonance: 4, gap: 9 } },
    tierD: { label: "D 类 · 热点故事但仅 L1（触发否决）", vals: { space: 15, barrier: 11, sub: 12, stage: 1, profit: 2, supply: 7, resonance: 2, gap: 8 } }
  }
};
