"""Run three synthetic BYOS cases. No network, portfolio, or external dependencies."""
from __future__ import annotations

from dataclasses import replace
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
if __package__ in (None, ""):
    sys.path.insert(0, str(ROOT))

from interfaces.signal_plugin_protocol import (
    ChainNodeContext, MarketPulseFrame, ObservationSnapshot, RedTeamChecks,
    ReferenceNoOpSignalPlugin,
)


def example() -> ObservationSnapshot:
    chain = json.loads((ROOT / "examples/chains/ai-compute-infra-chain.json").read_text(encoding="utf-8"))
    role = next(c for c in chain["companies"] if c["entity_id"] == "EXAMPLE-AC-01")
    node = next(n for n in chain["chain_nodes"] if n["node_id"] == role["node_id"])
    return ObservationSnapshot(
        pulse=MarketPulseFrame(
            entity_id=role["entity_id"], asof_ts=chain["asof"] + "T15:00:00+08:00",
            last_price=102, prev_close_adjusted=100, turnover_amount=120,
            estimated_full_day_turnover=None, speed_tier="market_15s",
        ),
        chain_context=ChainNodeContext(
            sector_id=chain["sector_id"], node_id=node["node_id"], node_depth=node["node_depth"],
            bottleneck_summary=node["bottleneck"], evidence_level=role["evidence_level"],
            fulfillment_stage="O", living_thesis_status="proposed", relay_zone="neutral",
        ),
        macro_camp_share_pct=12.5,
        red_team=RedTeamChecks(
            has_special_treatment_risk=False, has_extreme_valuation_flag=False,
            has_upcoming_lockup_release_30d=False, has_recent_major_shareholder_reduction=False,
        ),
    )


def cases():
    row = example()
    yield "资料齐全", row
    yield "缺少可比昨收", replace(row, pulse=replace(row.pulse, prev_close_adjusted=None))
    yield "客观风险命中", replace(row, red_team=RedTeamChecks(has_special_treatment_risk=True))


if __name__ == "__main__":
    plugin = ReferenceNoOpSignalPlugin()
    for label, snapshot in cases():
        rate = snapshot.pulse.pct_change
        print(label, "—" if rate is None else f"{rate:+.2%}", plugin.evaluate(snapshot).state)
