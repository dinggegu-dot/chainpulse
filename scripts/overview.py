"""A small, accessible README figure driven by the same public examples as the page."""
from html import escape
from math import ceil

from examples.inspect_market import inspect


def render(data):
    days = data["market"]["sessions"]
    frames = [inspect(data, "narrow", d, 1) for d in range(1, days + 1)]
    last = frames[-1]
    benchmark = last["benchmark"]
    lead = max(last["rows"], key=lambda r: abs(r["contribution"]))
    limit = max(abs(float(f[k])) for f in frames for k in ("benchmark", "median"))
    scale = max(0.5, ceil(limit * 2) / 2)
    title = f'基准上涨，{last["down"]} 家样本下跌'
    if not (benchmark > 0 and last["down"] > last["count"] / 2):
        raise ValueError("narrow exercise no longer demonstrates benchmark divergence")
    ink, muted, teal, violet = "#112f38", "#506772", "#08746a", "#7354ab"
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1152 436" role="img" aria-labelledby="title desc">',
        f'<title id="title">链脉合成行情 · {title}</title>',
        '<desc id="desc">左侧逐日比较固定权重基准与样本中位数，右侧为涨跌家数。下方分解影响最大的成员。</desc>',
        '<rect x="1" y="1" width="1150" height="434" rx="20" fill="white" stroke="#d5e0e4"/>',
        '<g font-family="system-ui, PingFang SC, Microsoft YaHei, sans-serif">',
    ]

    def label(x, y, text, size=15, color=ink, weight=500, anchor="start"):
        parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}" '
                     f'text-anchor="{anchor}">{escape(text)}</text>')

    def rule(x1, y1, x2, y2, color="#dce5e8", stroke=1):
        parts.append(f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{color}" stroke-width="{stroke}"/>')

    label(36, 39, "链脉    /    ChainPulse", 18, teal, 700)
    label(1115, 39, f"合成行情    ·    少数领涨    /    D{days}    /    1 日", 15, muted, 550, "end")
    label(36, 88, title, 31, ink, 700)
    rule(730, 118, 730, 326)
    for x, key, name, color in ((38, "benchmark", "模拟基准", teal), (316, "median", "样本中位数", violet)):
        rule(x, 132, x+22, 132, color, 4)
        label(x + 33, 138, name, 16, muted)
        label(x + 140, 141, f"{float(last[key]):+.2f}%", 25, ink, 680)
    for i, value in enumerate((scale, 0, -scale)):
        y = 175 + i * 68
        rule(96, y, 691, y, "#b8c9d0" if i == 1 else "#e8eef0")
        label(83, y + 5, f"{value:g}%", 13, muted, 440, "end")
    for i in range(5):
        step = round(i * (days - 1) / 4)
        label(round(96 + 595 * step / (days-1)), 336, f"D{step+1:02d}", 13, muted, 520, "middle")
    for key, color in (("median", violet), ("benchmark", teal)):
        pts = [(96 + 595 * i / (days - 1), 243 - float(f[key]) / scale * 68) for i, f in enumerate(frames)]
        coords = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        parts.append(f'<polyline fill="none" stroke="{color}" stroke-linejoin="round" '
                     f'stroke-linecap="round" stroke-width="2.8" points="{coords}"/>')
        parts.append(f'<circle cx="691" cy="{pts[-1][1]:.1f}" r="5" fill="{color}" stroke="#fff" stroke-width="2"/>')
    label(768, 138, "涨跌分布", 18, ink, 660)
    label(768, 199, f'{float(last["breadth"]):.1f}%', 46, ink, 720)
    label(929, 195, "样本上涨", 16, muted)
    colors = ["#d46058"] * last["up"] + ["#a9b8bc"] * last["flat"] + ["#319476"] * last["down"]
    for i, color in enumerate(colors):
        parts.append(f'<rect x="{768 + i * 16.6:.1f}" y="221" width="13.6" height="18" rx="2" fill="{color}"/>')
    label(768, 269, f'涨  {last["up"]}', 17, "#b43737", 620)
    label(910, 269, f'平  {last["flat"]}', 17, muted, 620)
    label(1113, 269, f'跌  {last["down"]}', 17, "#08734d", 620, "end")
    label(768, 322, "上涨样本成交占比", 16, muted)
    label(1113, 322, f'{float(last["amountBreadth"]):.2f}%', 20, ink, 650, "end")
    parts.append('<rect x="32" y="360" width="1088" height="52" rx="9" fill="#edf7f3"/>')
    label(50, 392, "基准拆解", 16, teal, 670)
    label(158, 392, f'{lead["name"]}权重 {lead["weight"]}%，贡献 {float(lead["contribution"]):+.3f} 个百分点。'
                    f'其余 {last["count"]-1} 家合计 {float(benchmark-lead["contribution"]):+.3f} 个百分点。', 16)
    parts.extend(["</g>", "</svg>"])
    return ("\n".join(parts) + "\n").encode("utf-8")
