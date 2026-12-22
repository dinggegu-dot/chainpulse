/* Industrial Cognition & Market Pulse — Public Interactive Showcase
 * Pure DOM node construction (zero raw HTML string injection, zero inline styles, zero dependencies).
 */
(function () {
  "use strict";

  const DATA = window.SHOWCASE_DATA;
  const stage = document.getElementById("stage");
  const tabList = document.querySelector(".mode-tabs");
  const tabButtons = Array.from(document.querySelectorAll(".mode-tab"));

  const state = {
    activeTab: "chains",
    archetypeId: "tech_hardware",
    chainId: "embodied_ai",
    selectedNodeId: "ea_2",
    busMode: "intraday",
    heartbeatTick: 1,
    heartbeatPaused: false,
    workflowId: "intraday",
    entityId: "DEMO-AC01",
    timeframe: "daily",
    showProtocolCode: false,
    vetoVals: Object.assign({}, DATA.vetoPresets.tierC.vals),
    copyStatus: "idle" // idle | copied | manual
  };

  let heartbeatTimer = null;
  let copyTimer = null;
  let resizeRaf = null;

  /* ── Safe DOM Builder ── */
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k.startsWith("on") && typeof v === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach((c) => {
        if (c === null || c === undefined || c === false) return;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function clear(container) {
    while (container.firstChild) container.removeChild(container.firstChild);
  }

  function getChain(id) {
    return DATA.chains.find((c) => c.id === id) || DATA.chains[0];
  }

  function getEntity(id) {
    return DATA.sampleEntities.find((e) => e.id === id) || DATA.sampleEntities[0];
  }

  function statusBadgeClass(status) {
    if (status === "strengthened") return "badge badge-teal";
    if (status === "proposed") return "badge badge-gold";
    if (status === "revised") return "badge badge-amber";
    if (status === "contested") return "badge badge-purple";
    if (status === "invalidated") return "badge badge-berry";
    return "badge";
  }

  function statusLabel(status) {
    const map = {
      proposed: "proposed · 新提出",
      strengthened: "strengthened · 交叉强化",
      revised: "revised · 条件修正",
      contested: "contested · 分歧博弈",
      invalidated: "invalidated · 证伪归档"
    };
    return map[status] || status;
  }

  /* ── Tab Switching & WAI-ARIA Keyboard Navigation ── */
  function switchTab(tab, focusTab) {
    state.activeTab = tab;
    stage.setAttribute("aria-labelledby", "tab-" + tab);
    tabButtons.forEach((btn) => {
      const active = btn.getAttribute("data-tab") === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.setAttribute("tabindex", active ? "0" : "-1");
      if (active && focusTab) btn.focus();
    });
    render();
  }

  tabButtons.forEach((btn, idx) => {
    btn.setAttribute("tabindex", idx === 0 ? "0" : "-1");
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab"), false));
  });

  if (tabList) {
    tabList.addEventListener("keydown", (ev) => {
      const curIdx = tabButtons.findIndex((b) => b.getAttribute("data-tab") === state.activeTab);
      if (curIdx < 0) return;
      let nextIdx = null;
      if (ev.key === "ArrowRight") nextIdx = (curIdx + 1) % tabButtons.length;
      else if (ev.key === "ArrowLeft") nextIdx = (curIdx - 1 + tabButtons.length) % tabButtons.length;
      else if (ev.key === "Home") nextIdx = 0;
      else if (ev.key === "End") nextIdx = tabButtons.length - 1;
      if (nextIdx !== null) {
        ev.preventDefault();
        switchTab(tabButtons[nextIdx].getAttribute("data-tab"), true);
      }
    });
  }

  document.addEventListener("keydown", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
    const t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    const keyMap = { "1": "chains", "2": "pulse", "3": "boundary", "4": "skills" };
    if (keyMap[ev.key]) {
      ev.preventDefault();
      switchTab(keyMap[ev.key], false);
    }
  });

  /* ── Heartbeat for Bus Simulation ── */
  function syncHeartbeatTimer() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    const mode = DATA.busModes[state.busMode];
    if (state.activeTab === "pulse" && mode && mode.heartbeatActive && !state.heartbeatPaused) {
      heartbeatTimer = setInterval(() => {
        state.heartbeatTick += 1;
        const counter = document.getElementById("hb-counter");
        if (counter) {
          counter.textContent = "内存槽原地刷新 #" + String(state.heartbeatTick) + " · 2s 焦点流正常";
        }
      }, 2000);
    }
  }

  /* ── VIEW 1: Industrial Cognition ── */
  function renderChainsView() {
    const chain = getChain(state.chainId);
    let selectedNode = chain.nodes.find((n) => n.id === state.selectedNodeId);
    if (!selectedNode) {
      selectedNode = chain.nodes[0];
      state.selectedNodeId = selectedNode.id;
    }
    const arch = DATA.archetypes.find((a) => a.id === state.archetypeId) || DATA.archetypes[0];

    const archPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "A. 六大行业商业本质原型（绝不把所有行业套进同一模板）" }),
        el("span", { class: "panel-sub", text: "来自开源 Skill · sector-chain-evolution" })
      ]),
      el("div", { class: "pill-row" }, DATA.archetypes.map((a) =>
        el("button", {
          type: "button",
          class: "seg-btn" + (a.id === arch.id ? " is-active" : ""),
          onClick: () => { state.archetypeId = a.id; render(); }
        }, [
          el("span", { text: a.name }),
          el("span", { class: "seg-meta", text: a.id })
        ])
      )),
      el("div", { class: "archetype-card" }, [
        el("div", {}, [
          el("strong", { text: arch.name + " · 商业驱动本质：" }),
          el("span", { text: arch.note })
        ]),
        el("div", { class: "archetype-layers" }, arch.layers.reduce((acc, layerName, idx) => {
          if (idx > 0) acc.push(el("span", { class: "layer-arrow", text: arch.id === "dividend_defensive" ? "｜" : "→" }));
          acc.push(el("span", { class: "layer-chip", text: layerName }));
          return acc;
        }, []))
      ])
    ]);

    const chainSelector = el("div", { class: "pill-row" }, DATA.chains.map((c) =>
      el("button", {
        type: "button",
        class: "seg-btn" + (c.id === chain.id ? " is-active" : ""),
        onClick: () => {
          state.chainId = c.id;
          state.selectedNodeId = c.nodes[0].id;
          render();
        }
      }, [
        el("span", { text: c.name }),
        el("span", { class: "seg-meta", text: String(c.nodes.length) + " 节点" })
      ])
    ));

    const treeList = el("div", { class: "chain-tree" }, chain.nodes.map((n) =>
      el("button", {
        type: "button",
        class: "chain-node depth-" + String(n.depth) + (n.id === selectedNode.id ? " is-selected" : ""),
        onClick: () => { state.selectedNodeId = n.id; render(); }
      }, [
        el("div", { class: "node-main" }, [
          el("span", { class: "node-title", text: n.name }),
          el("span", { class: "node-sub", text: n.layer + " · " + n.bottleneck })
        ]),
        el("div", { class: "node-tags" }, [
          el("span", { class: "badge badge-teal", text: n.stage }),
          el("span", { class: "badge badge-gold", text: n.retention })
        ])
      ])
    ));

    const pfSteps = [
      { k: "P", name: "政策细则" },
      { k: "F", name: "融资立项" },
      { k: "B", name: "招采中标" },
      { k: "O", name: "批量订单" },
      { k: "E", name: "业绩释放" },
      { k: "C", name: "现金回款" }
    ];
    const currentPfIdx = pfSteps.findIndex((s) => s.k === selectedNode.pfboec);

    const detailPanel = el("div", { class: "detail-card" }, [
      el("div", { class: "thesis-head" }, [
        el("strong", { text: selectedNode.name }),
        el("span", { class: "badge badge-dark", text: selectedNode.layer + " · " + selectedNode.stage })
      ]),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "性能与工程核心瓶颈" }),
        el("div", { class: "detail-val", text: selectedNode.bottleneck })
      ]),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "全球格局与国产突破维度" }),
        el("div", { class: "detail-val", text: selectedNode.globalGap })
      ]),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "P-F-B-O-E-C 产业兑现当前落点（policy-news-grading）" }),
        el("div", { class: "pfboec-bar" }, pfSteps.map((s, idx) =>
          el("div", {
            class: "pfboec-step" + (idx === currentPfIdx ? " is-current" : (idx < currentPfIdx ? " is-passed" : ""))
          }, [
            el("strong", { text: s.k }),
            el("span", { text: s.name })
          ])
        ))
      ]),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "活逻辑状态机演化记录（禁止覆盖历史，强制保留证伪边界）" }),
        el("div", { class: "thesis-list" }, selectedNode.theses.map((t) =>
          el("div", { class: "thesis-item" }, [
            el("div", { class: "thesis-head" }, [
              el("strong", { text: t.title }),
              el("span", { class: statusBadgeClass(t.status), text: statusLabel(t.status) })
            ]),
            el("p", { class: "thesis-body", text: t.body }),
            el("div", { class: "thesis-foot", text: "反证 / 失效边界：" + t.falsification })
          ])
        ))
      ])
    ]);

    const chainPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "B. AI 重构旗舰产业链 · 四级穿刺拓扑（点击任意节点解剖上游瓶颈）" }),
        el("span", { class: "panel-sub", text: "公开工程知识样板 · 向上游追两层找隐形利润池" })
      ]),
      chainSelector,
      el("div", { class: "contradiction-box" }, [
        el("strong", { text: chain.contradictionTitle }),
        el("p", { text: chain.contradictionDesc + " 转化条件：" + chain.shiftCond })
      ]),
      el("div", { class: "grid-2" }, [treeList, detailPanel])
    ]);

    return el("div", {}, [archPanel, chainPanel]);
  }

  /* ── VIEW 2: Real-Time Bus & Observation ── */
  function renderPulseView() {
    const mode = DATA.busModes[state.busMode];
    const wf = DATA.workflows.find((w) => w.id === state.workflowId) || DATA.workflows[0];
    const chain = getChain(state.chainId);

    const busButtons = Object.keys(DATA.busModes).map((k) =>
      el("button", {
        type: "button",
        class: "seg-btn" + (state.busMode === k ? " is-active" : ""),
        onClick: () => {
          state.busMode = k;
          state.heartbeatTick = 1;
          render();
        }
      }, [el("span", { text: DATA.busModes[k].label })])
    );

    const hbText = mode.heartbeatActive
      ? (state.heartbeatPaused ? "脉冲模拟已暂停" : ("内存槽原地刷新 #" + String(state.heartbeatTick) + " · 2s 焦点流正常"))
      : "当前状态已自动降频 / 休眠（0 高频写盘）";

    const busPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "A. 零磁盘堆积双速内存实时总线（交互式状态切换）" }),
        el("div", { class: "pulse-heartbeat" }, [
          el("span", { class: "hb-dot" + (mode.heartbeatActive && !state.heartbeatPaused ? "" : " is-idle") }),
          el("span", { id: "hb-counter", text: hbText }),
          mode.heartbeatActive
            ? el("button", {
                type: "button",
                class: "seg-btn",
                onClick: () => { state.heartbeatPaused = !state.heartbeatPaused; render(); }
              }, [el("span", { text: state.heartbeatPaused ? "继续" : "暂停" })])
            : null
        ])
      ]),
      el("div", { class: "pill-row" }, busButtons),
      el("div", { class: "grid-4" }, [
        el("div", { class: "bus-metric bus-metric-dark" }, [
          el("small", { text: "焦点观察池 + 当前标的" }),
          el("strong", { text: mode.focusSpeed }),
          el("span", { text: "切走 20s 自动降回全市场档" })
        ]),
        el("div", { class: "bus-metric" }, [
          el("small", { text: "全市场 5,500+ 标的脉冲" }),
          el("strong", { text: mode.marketSpeed }),
          el("span", { text: "驱动阵营资金与链内广度" })
        ]),
        el("div", { class: "bus-metric" }, [
          el("small", { text: "内存与磁盘策略" }),
          el("strong", { text: mode.memoryFootprint }),
          el("span", { text: "九周期分钟线 LRU≤64 尾帧缝合" })
        ]),
        el("div", { class: "bus-metric" }, [
          el("small", { text: "前复权除权防误报" }),
          el("strong", { text: mode.alignment }),
          el("span", { text: "绝不篡改实盘与历史底账" })
        ])
      ]),
      el("p", { class: "panel-sub", text: "工程说明：" + mode.desc })
    ]);

    const wfPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "B. 时间感知四态空间工作站（不同交易时段显示不同信息密度）" }),
        el("span", { class: "panel-sub", text: "复杂留给系统，把盘中情绪噪音挡在屏幕外" })
      ]),
      el("div", { class: "pill-row" }, DATA.workflows.map((w) =>
        el("button", {
          type: "button",
          class: "seg-btn" + (w.id === wf.id ? " is-active" : ""),
          onClick: () => { state.workflowId = w.id; render(); }
        }, [
          el("span", { text: w.title }),
          el("span", { class: "seg-meta", text: w.time })
        ])
      )),
      el("div", { class: "workflow-card" }, [
        el("div", { class: "wf-col" }, [
          el("h4", { text: "本时段核心认知任务" }),
          el("ul", {}, wf.goal.map((g) => el("li", { text: g })))
        ]),
        el("div", { class: "wf-col" }, [
          el("h4", { text: "主屏高优呈现内容" }),
          el("ul", {}, wf.visible.map((v) => el("li", { text: v })))
        ]),
        el("div", { class: "wf-col" }, [
          el("h4", { text: "刻意隐藏的干扰噪音" }),
          el("ul", {}, wf.hidden.map((h) => el("li", { text: h })))
        ])
      ])
    ]);

    const campPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "C1. 七大宏观产业阵营资金流向（合成教学样本）" }),
        el("span", { class: "panel-sub", text: "点击关联实体链联动右侧传棒图" })
      ]),
      el("div", { class: "camp-list" }, DATA.macroCamps.map((c) => {
        const svgBar = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svgBar.setAttribute("viewBox", "0 0 100 6");
        svgBar.setAttribute("width", "100%");
        svgBar.setAttribute("height", "7");
        svgBar.setAttribute("aria-hidden", "true");
        const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bgRect.setAttribute("width", "100");
        bgRect.setAttribute("height", "6");
        bgRect.setAttribute("rx", "3");
        bgRect.setAttribute("fill", "#e6e2d8");
        const fgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        fgRect.setAttribute("width", String(Math.min(100, c.share * 3.1)));
        fgRect.setAttribute("height", "6");
        fgRect.setAttribute("rx", "3");
        fgRect.setAttribute("fill", c.chainId === state.chainId ? "#b4832c" : (c.tone === "up" ? "#0e7490" : "#64748b"));
        svgBar.appendChild(bgRect);
        svgBar.appendChild(fgRect);

        return el("div", { class: "camp-row" }, [
          el("div", { class: "camp-top" }, [
            el("span", { text: c.name }),
            el("div", { class: "node-tags" }, [
              el("span", { class: "badge", text: "成交占比 " + c.share.toFixed(1) + "%" }),
              el("span", { class: "badge " + (c.tone === "up" ? "badge-up" : (c.tone === "down" ? "badge-down" : "")), text: c.delta }),
              c.chainId
                ? el("button", {
                    type: "button",
                    class: "seg-btn" + (c.chainId === state.chainId ? " is-active" : ""),
                    onClick: () => { state.chainId = c.chainId; render(); }
                  }, [el("span", { text: "查看链内传棒" })])
                : null
            ])
          ]),
          svgBar,
          el("span", { class: "node-sub", text: c.note })
        ]);
      }))
    ]);

    const relayPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "C2. 链内子环节景气传棒观察 · " + chain.name }),
        el("span", { class: "panel-sub", text: "完成产业链梳理后观察上下游传导顺序" })
      ]),
      el("div", { class: "pill-row" }, DATA.chains.map((c) =>
        el("button", {
          type: "button",
          class: "seg-btn" + (c.id === chain.id ? " is-active" : ""),
          onClick: () => { state.chainId = c.id; render(); }
        }, [el("span", { text: c.name })])
      )),
      el("div", { class: "relay-zone zone-pioneer" }, [
        el("h4", {}, [el("span", { text: "1. 先锋分歧区（充分定价与兑现检验）" }), el("span", { class: "badge badge-amber", text: "pioneer_divergence" })]),
        el("p", { text: chain.relay.pioneer })
      ]),
      el("div", { class: "relay-zone zone-active" }, [
        el("h4", {}, [el("span", { text: "2. 当值主攻区（景气扩散与量价承接）" }), el("span", { class: "badge badge-teal", text: "active_relay" })]),
        el("p", { text: chain.relay.active })
      ]),
      el("div", { class: "relay-zone zone-coiling" }, [
        el("h4", {}, [el("span", { text: "3. 上游低位蓄势区（3–4 级特种材料与设备）" }), el("span", { class: "badge badge-purple", text: "upstream_coiling" })]),
        el("p", { text: chain.relay.coiling })
      ])
    ]);

    return el("div", {}, [busPanel, wfPanel, el("div", { class: "grid-2-equal" }, [campPanel, relayPanel])]);
  }

  /* ── VIEW 3: Objective Dossier & Private Kernel Boundary ── */
  function drawDemoChart(canvas, entity, timeframe) {
    if (!canvas || !entity || !entity.series) return;
    const rawPrices = entity.series[timeframe] || entity.series.daily || [];
    const rawVols = (entity.vols && entity.vols[timeframe]) || (entity.vols && entity.vols.daily) || [];
    const n = Math.min(rawPrices.length, rawVols.length);
    if (n < 2) return;

    const prices = rawPrices.slice(0, n);
    const vols = rawVols.slice(0, n);

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(200, Math.floor(rect.width || 600));
    const W = cssW;
    const H = 230;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padL = 44, padR = 16, padT = 16, padB = 22;
    const priceH = 136;
    const volTop = padT + priceH + 12;
    const volH = H - volTop - padB;
    const plotW = Math.max(80, W - padL - padR);

    const minP = Math.min.apply(null, prices) * 0.985;
    const maxP = Math.max.apply(null, prices) * 1.015;
    const maxV = Math.max(0.01, Math.max.apply(null, vols) * 1.25);
    const isDaily = timeframe === "daily";
    const volCaption = isDaily ? "日成交额（末柱虚线=盘中预估全天）" : (timeframe + " 周期成交额（末柱虚线=当前尾帧预估）");

    function xAt(i) {
      return padL + (i / Math.max(1, n - 1)) * plotW;
    }
    function yAt(p) {
      return padT + (1 - (p - minP) / Math.max(0.001, maxP - minP)) * priceH;
    }

    function paint(hoverIdx) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#fffdf9";
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#ece7dc";
      ctx.lineWidth = 1;
      for (let g = 0; g <= 3; g++) {
        const gy = padT + (g / 3) * priceH;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(W - padR, gy);
        ctx.stroke();
        const val = maxP - (g / 3) * (maxP - minP);
        ctx.fillStyle = "#7a8591";
        ctx.font = "10.5px SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "right";
        ctx.fillText(val.toFixed(1), padL - 6, gy + 3);
      }

      ctx.beginPath();
      prices.forEach((p, i) => {
        const x = xAt(i), y = yAt(p);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(xAt(n - 1), padT + priceH);
      ctx.lineTo(xAt(0), padT + priceH);
      ctx.closePath();
      const isDown = prices[n - 1] < prices[0];
      ctx.fillStyle = isDown ? "rgba(18, 128, 92, 0.08)" : "rgba(194, 51, 51, 0.08)";
      ctx.fill();

      ctx.beginPath();
      prices.forEach((p, i) => {
        const x = xAt(i), y = yAt(p);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = isDown ? "#12805c" : "#c23333";
      ctx.lineWidth = 2;
      ctx.stroke();

      const barW = Math.max(4, (plotW / n) * 0.56);
      vols.forEach((v, i) => {
        const x = xAt(i) - barW / 2;
        const bh = (v / maxV) * volH;
        const y = volTop + volH - bh;
        const upDay = i === 0 ? true : prices[i] >= prices[i - 1];
        ctx.fillStyle = upDay ? "rgba(194, 51, 51, 0.55)" : "rgba(18, 128, 92, 0.55)";
        ctx.fillRect(x, y, barW, bh);

        if (i === n - 1) {
          const estH = Math.min(volH, bh * 1.24);
          ctx.save();
          ctx.setLineDash([3, 2]);
          ctx.strokeStyle = "#b4832c";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x, volTop + volH - estH, barW, estH);
          ctx.restore();
        }
      });

      ctx.fillStyle = "#64707d";
      ctx.font = "10px SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText("客观走势（合成演示 · 零私有指标叠加）", padL + 4, padT + 11);
      ctx.fillText(volCaption, padL + 4, volTop + 10);

      if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n) {
        const hx = xAt(hoverIdx);
        const hy = yAt(prices[hoverIdx]);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#0f1419";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, H - padB);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(hx, hy, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#0f1419";
        ctx.fill();
        ctx.strokeStyle = "#e0b35e";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    paint(null);

    function handleMove(ev) {
      const r = canvas.getBoundingClientRect();
      const scaleX = W / Math.max(1, r.width);
      const mx = (ev.clientX - r.left) * scaleX;
      const ratio = Math.max(0, Math.min(1, (mx - padL) / plotW));
      const idx = Math.round(ratio * (n - 1));
      paint(idx);
      const ro = document.getElementById("chart-readout");
      if (ro) {
        const volStr = vols[idx] < 1 ? vols[idx].toFixed(2) : vols[idx].toFixed(1);
        ro.textContent = "帧 T-" + String(n - 1 - idx) + " · 合成价 " + prices[idx].toFixed(2) + " · " + (isDaily ? "日" : timeframe + " ") + "成交额 " + volStr + " 亿（教学数据）";
      }
    }

    function handleLeave() {
      paint(null);
      const ro = document.getElementById("chart-readout");
      if (ro) {
        ro.textContent = "移动或轻触图表查看合成帧读数 · " + volCaption;
      }
    }

    canvas.onpointermove = handleMove;
    canvas.onpointerdown = handleMove;
    canvas.onpointerleave = handleLeave;
  }

  function renderBoundaryView() {
    const entity = getEntity(state.entityId);
    const hasHardBlocker = entity.redTeam.stRisk || entity.redTeam.extremeVal;

    const pluginOutput = hasHardBlocker
      ? {
          plugin_id: "public.reference.noop",
          entity_id: entity.id,
          state: "BLOCKED_BY_RISK",
          confidence: null,
          rationale: "Blocked by objective red-team risk guardrail before signal evaluation.",
          invalidation_condition: "Wait until risk flags are resolved in official disclosures."
        }
      : {
          plugin_id: "public.reference.noop",
          entity_id: entity.id,
          state: "REDACTED",
          confidence: null,
          rationale:
            "Chain context attached (" + entity.sectorId + "/" + entity.nodeId + ", evidence " + entity.evidence + "). Proprietary timing and selection model is intentionally decoupled.",
          invalidation_condition: "Defined inside the user's private SignalPlugin implementation."
        };

    const protocolSnippet = [
      "class SignalPlugin(Protocol):",
      "    plugin_id: str",
      "    version: str",
      "    def evaluate(self, snapshot: ObservationSnapshot) -> SignalAssessment:",
      "        # Open Layer passes: pulse + chain_context + macro_camp + red_team",
      "        # Private Kernel executes: proprietary analytics (kept strictly local)",
      "        ..."
    ].join("\n");

    const canvasEl = el("canvas", { class: "obs-canvas", id: "obs-demo-canvas", "aria-label": "教学合成双联客观观察图" });
    const isDaily = state.timeframe === "daily";
    const defaultReadout = "移动或轻触图表查看合成帧读数 · " + (isDaily ? "末柱虚线演示盘中预估全天成交额" : "末柱虚线演示当前周期尾帧预估");

    const leftPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "单标的客观多维观察档案（切换样本查看红队拦截与接口联动）" }),
        el("span", { class: "panel-sub", text: "公开观察层只记录客观事实，不内嵌私有买卖公式" })
      ]),
      el("div", { class: "pill-row" }, DATA.sampleEntities.map((e) =>
        el("button", {
          type: "button",
          class: "seg-btn" + (e.id === entity.id ? " is-active" : ""),
          onClick: () => { state.entityId = e.id; render(); }
        }, [
          el("span", { text: e.id }),
          el("span", { class: "seg-meta", text: e.redTeam.extremeVal ? "硬拦截示范" : e.evidence })
        ])
      )),
      el("div", { class: "contradiction-box" }, [
        el("strong", { text: entity.name + " · " + entity.nodeLabel }),
        el("p", { text: entity.liquidityNote })
      ]),
      el("div", { class: "canvas-wrap" }, [
        el("div", { class: "chart-head" }, [
          el("div", { class: "pill-row" }, [
            { k: "daily", label: "日K（合成）" },
            { k: "m60", label: "60m（尾帧缝合）" },
            { k: "m15", label: "15m（尾帧缝合）" }
          ].map((tf) =>
            el("button", {
              type: "button",
              class: "seg-btn" + (state.timeframe === tf.k ? " is-active" : ""),
              onClick: () => { state.timeframe = tf.k; render(); }
            }, [el("span", { text: tf.label })])
          )),
          el("span", { class: "chart-readout", id: "chart-readout", text: defaultReadout })
        ]),
        canvasEl
      ]),
      el("div", { class: "detail-label", text: "买前客观红队检查单（区分硬熔断拦截与软预警提醒）" }),
      el("div", { class: "redteam-grid" }, [
        el("div", { class: "rt-item" + (entity.redTeam.stRisk ? " is-blocked" : "") }, [
          el("strong", { text: "1. 风险警示 / 退市核查（硬熔断）" }),
          el("span", { text: entity.redTeam.stRisk ? "命中硬拦截" : "绿灯 · 正常" })
        ]),
        el("div", { class: "rt-item" + (entity.redTeam.extremeVal ? " is-blocked" : "") }, [
          el("strong", { text: "2. 极端估值泡沫红线（硬熔断）" }),
          el("span", { text: entity.redTeam.extremeVal ? "命中硬拦截（触发熔断）" : "绿灯 · 正常" })
        ]),
        el("div", { class: "rt-item" + (entity.redTeam.lockup30d ? " is-warn" : "") }, [
          el("strong", { text: "3. 未来 30 日解禁扫描（软预警）" }),
          el("span", { text: entity.redTeam.lockup30d ? "琥珀软预警 · 存在解禁窗" : "绿灯 · 无近期大额解禁" })
        ]),
        el("div", { class: "rt-item" + (entity.redTeam.reduction ? " is-warn" : "") }, [
          el("strong", { text: "4. 近期重要股东减持公告（软预警）" }),
          el("span", { text: entity.redTeam.reduction ? "琥珀软预警 · 公告减持中" : "绿灯 · 无异常减持" })
        ])
      ]),
      el("p", { class: "panel-sub", text: "红队汇总：" + entity.redTeam.summary })
    ]);

    const rightPanel = el("aside", { class: "kernel-box" }, [
      el("div", { class: "thesis-head" }, [
        el("h3", { text: "🔒 Private Signal Kernel [Redacted]" }),
        el("span", { class: "badge badge-dark", text: "BYOS PROTOCOL" })
      ]),
      el("p", {
        text: "为什么这里是一块“黑盒隔离舱”？本系统开源“如何看懂产业变迁”与“如何搭实时观察总线”，而所有个人私有量化指标、特定技术分析算法、回测权重与实盘账本均物理保留在本机，通过下方标准协议与公开层解耦。"
      }),
      el("div", { class: "pill-row" }, [
        el("button", {
          type: "button",
          class: "copy-btn",
          onClick: () => { state.showProtocolCode = !state.showProtocolCode; render(); }
        }, [el("span", { text: state.showProtocolCode ? "切回当前样本实时输出 JSON" : "查看 SignalPlugin Python 接口定义" })])
      ]),
      el("div", { class: "detail-label", text: state.showProtocolCode ? "interfaces/signal_plugin_protocol.py（公开协议摘要）" : ("ReferenceNoOpSignalPlugin.evaluate(" + entity.id + ") 输出") }),
      el("pre", { class: "code-block", text: state.showProtocolCode ? protocolSnippet : JSON.stringify(pluginOutput, null, 2) }),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "明确不对外公开的私有资产清单" }),
        el("ul", { class: "kernel-list" }, [
          el("li", { text: "个人私有选股打分公式、特定技术形态参数与择时仓位阀门" }),
          el("li", { text: "组合级历史回测策略源码与私有理论书库" }),
          el("li", { text: "个人实盘持仓记录、本机研报原文与数据源 API Token" })
        ])
      ])
    ]);

    const wrapper = el("div", { class: "grid-2" }, [leftPanel, rightPanel]);
    requestAnimationFrame(() => drawDemoChart(document.getElementById("obs-demo-canvas"), entity, state.timeframe));
    return wrapper;
  }

  /* ── VIEW 4: Open Skills & 8-Dim 100-Point + Multiplication Veto Sandbox ── */
  function computeVetoStats(vals) {
    const totalSum = DATA.vetoDims.reduce((acc, d) => acc + Number(vals[d.key] || 0), 0);
    const criticalDims = DATA.vetoDims.filter((d) => d.critical);
    const hasZero = criticalDims.some((d) => Number(vals[d.key] || 0) === 0);
    let geomScore = 0;
    if (!hasZero) {
      const ratios = criticalDims.map((d) => Number(vals[d.key] || 0) / d.max);
      geomScore = Math.round(Math.pow(ratios.reduce((a, b) => a * b, 1), 1 / ratios.length) * 100);
    }
    const weakDims = criticalDims.filter((d) => Number(vals[d.key] || 0) / d.max <= 0.22);
    return { totalSum, geomScore, weakDims, isVetoed: weakDims.length > 0 };
  }

  function renderSkillsView() {
    const installCmd = "mkdir -p .agents/skills && cp -R skills/a-share-industrial-chain-selection skills/sector-chain-evolution skills/policy-news-grading .agents/skills/";

    const copyBtnLabel =
      state.copyStatus === "copied" ? "已复制 ✓" : (state.copyStatus === "manual" ? "请手动选中复制" : "复制命令");

    const copyBtn = el("button", {
      type: "button",
      class: "copy-btn",
      onClick: () => {
        if (copyTimer) {
          clearTimeout(copyTimer);
          copyTimer = null;
        }
        const finish = (nextStatus) => {
          state.copyStatus = nextStatus;
          copyBtn.textContent = nextStatus === "copied" ? "已复制 ✓" : "请手动选中复制";
          copyTimer = setTimeout(() => {
            state.copyStatus = "idle";
            if (copyBtn.isConnected) copyBtn.textContent = "复制命令";
          }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(installCmd).then(() => finish("copied"), () => finish("manual"));
        } else {
          finish("manual");
        }
      }
    }, [el("span", { text: copyBtnLabel })]);

    const skillCards = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "A. 开源产业认知 Skills 套件（MIT · 即装即用）" }),
        el("span", { class: "panel-sub", text: "兼容 Antigravity / Claude Code / OpenAI Codex" })
      ]),
      el("div", { class: "grid-3" }, DATA.skills.map((s) =>
        el("article", { class: "skill-card" }, [
          el("div", {}, [
            el("h3", { text: s.name }),
            el("div", { class: "detail-label", text: s.title }),
            el("p", { text: s.desc })
          ]),
          el("div", { class: "thesis-head" }, [
            el("span", { class: "badge badge-teal", text: "含 JSON Schema" }),
            el("a", { class: "seg-btn", href: s.url, target: "_blank", rel: "noopener noreferrer", text: "查看源码 ↗" })
          ])
        ])
      )),
      el("div", { class: "detail-row" }, [
        el("span", { class: "detail-label", text: "一键创建目录并复制到工作区 Skills 目录" }),
        el("div", { class: "copy-bar" }, [
          el("span", { text: installCmd }),
          copyBtn
        ])
      ])
    ]);

    // Local DOM references so range slider dragging NEVER destroys inputs or drops focus
    const badgeRefs = {};
    const inputRefs = {};
    const totalEl = el("strong", { text: "" });
    const geomEl = el("strong", { text: "" });
    const verdictTitleEl = el("strong", { text: "" });
    const verdictDescEl = el("div", { class: "panel-sub", text: "" });
    const verdictBox = el("div", { class: "verdict-box", "aria-live": "polite" }, [
      el("div", { class: "verdict-nums" }, [
        el("div", {}, [el("span", { class: "detail-label", text: "8 维 100 分加总" }), totalEl]),
        el("div", {}, [el("span", { class: "detail-label", text: "核心关键维几何指数" }), geomEl])
      ]),
      el("div", {}, [verdictTitleEl, verdictDescEl])
    ]);

    function syncVetoReadouts() {
      const stats = computeVetoStats(state.vetoVals);
      DATA.vetoDims.forEach((d) => {
        const v = Number(state.vetoVals[d.key] || 0);
        if (badgeRefs[d.key]) {
          badgeRefs[d.key].textContent = String(v) + " / " + String(d.max);
          badgeRefs[d.key].className = "badge" + (d.critical && v / d.max <= 0.22 ? " badge-berry" : " badge-teal");
        }
        if (inputRefs[d.key] && Number(inputRefs[d.key].value) !== v) {
          inputRefs[d.key].value = String(v);
        }
      });
      totalEl.textContent = String(stats.totalSum) + " / 100";
      geomEl.textContent = String(stats.geomScore);
      verdictBox.className = "verdict-box" + (stats.isVetoed ? " is-veto" : "");
      verdictTitleEl.textContent = stats.isVetoed
        ? "🚫 触发乘法一票否决（降入 D 类 / 观察池）"
        : (stats.totalSum >= 80 ? "✅ 通过乘法诊断（具备 A/B/C 核心研究资格）" : "⏳ 进入持续跟踪观察（未达核心高分阈值）");
      verdictDescEl.textContent = stats.isVetoed
        ? ("致命短板：" + stats.weakDims.map((w) => w.label).join("、") + " 接近归零——即使其他维度故事再宏大，也绝不掩盖核心缺失。")
        : "全部 6 项核心关键维均衡通过，可继续按确定性、利润弹性与赔率三榜独立评估（注：研究高分≠买入信号）。";
    }

    const sliders = el("div", { class: "slider-grid" }, DATA.vetoDims.map((d) => {
      const val = Number(state.vetoVals[d.key] || 0);
      const badge = el("span", { class: "badge badge-teal", text: String(val) + " / " + String(d.max) });
      badgeRefs[d.key] = badge;
      const input = el("input", {
        type: "range",
        min: 0,
        max: d.max,
        step: 1,
        value: val,
        "aria-label": d.label,
        onInput: (ev) => {
          state.vetoVals[d.key] = Number(ev.target.value);
          syncVetoReadouts();
        }
      });
      inputRefs[d.key] = input;
      return el("div", { class: "slider-item" }, [
        el("div", { class: "slider-top" }, [
          el("span", { text: d.label + (d.critical ? " ★" : "") }),
          badge
        ]),
        input,
        el("span", { class: "node-sub", text: d.desc })
      ]);
    }));

    syncVetoReadouts();

    const vetoPanel = el("section", { class: "panel" }, [
      el("div", { class: "panel-head" }, [
        el("h2", { text: "B. 交互式体验：8 维 100 分评分卡 × 乘法一票否决诊断器" }),
        el("span", { class: "panel-sub", text: "完全对齐 scorecard.md 权重（标 ★ 为乘法一票否决核心关键维）" })
      ]),
      el("div", { class: "pill-row" }, Object.keys(DATA.vetoPresets).map((pk) =>
        el("button", {
          type: "button",
          class: "seg-btn",
          onClick: () => {
            state.vetoVals = Object.assign({}, DATA.vetoPresets[pk].vals);
            syncVetoReadouts();
          }
        }, [el("span", { text: "载入预设 · " + DATA.vetoPresets[pk].label })])
      )),
      sliders,
      verdictBox
    ]);

    return el("div", {}, [skillCards, vetoPanel]);
  }

  /* ── Root Render ── */
  function render() {
    clear(stage);
    if (state.activeTab === "chains") stage.appendChild(renderChainsView());
    else if (state.activeTab === "pulse") stage.appendChild(renderPulseView());
    else if (state.activeTab === "boundary") stage.appendChild(renderBoundaryView());
    else if (state.activeTab === "skills") stage.appendChild(renderSkillsView());
    syncHeartbeatTimer();
  }

  window.addEventListener("resize", () => {
    if (state.activeTab !== "boundary") return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      drawDemoChart(document.getElementById("obs-demo-canvas"), getEntity(state.entityId), state.timeframe);
    });
  });

  render();
})();
