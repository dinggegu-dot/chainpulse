"""Independently reproduce the offline market view using exact rational arithmetic."""
from __future__ import annotations

import argparse
from fractions import Fraction
import json
from math import prod
from pathlib import Path
from statistics import mean, median
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from interfaces.signal_plugin_protocol import (
    ChainNodeContext, MarketPulseFrame, ObservationSnapshot, RedTeamChecks, ReferenceNoOpSignalPlugin,
)

PERIODS = (1, 5, 20)


def interval(points, end, days):
    if end < days:
        return None
    block = points[end - days:end]
    if None in block:
        return None
    # Combine integer factors before dividing. This does not depend on browser rounding.
    return 100 * (Fraction(prod(10_000 + move for move in block), 10_000 ** days) - 1)


def percent(numerator, denominator):
    return Fraction(numerator * 100, denominator) if denominator else None


def stats(rows):
    valid = [r["ret"] for r in rows if r["ret"] is not None]
    amounts = [r["amount"] for r in rows if r["amount"] is not None]
    paired = [r for r in rows if None not in (r["ret"], r["amount"])]
    rising = [r for r in paired if r["ret"] > 0]
    money = sum(r["amount"] for r in paired)
    up = sum(v > 0 for v in valid)
    return dict(
        count=len(rows), valid=len(valid), missing=len(rows) - len(valid), up=up,
        down=sum(v < 0 for v in valid), flat=valid.count(0),
        mean=mean(valid) if valid else None, median=median(valid) if valid else None,
        breadth=percent(up, len(valid)), paired=len(paired), pairedUp=len(rising),
        pairedBreadth=percent(len(rising), len(paired)), pairedAmount=money if paired else None,
        amountBreadth=percent(sum(r["amount"] for r in rising), money),
        amount=sum(amounts) if amounts else None, reported=len(amounts),
    )


def observation(data, row, group_share):
    """Exercise the actual Python protocol on a synthetic daily quote, not a trailing return."""
    entity = row["id"]
    idea = next(t for t in data["theses"] if entity in t["mapped_entities"])
    board = next(b for b in data["chains"] if b["sector_id"] == idea["sector_id"])
    node = next(n for n in board["chain_nodes"] if n["node_id"] == idea["node_id"])
    company = next(c for c in board["companies"] if c["entity_id"] == entity)
    event = next(e for e in data["events"] if e["catalyst_id"] == idea["source_refs"][-1])
    # The board date supplies a test timestamp only. D01–D41 are not calendar dates.
    pulse = MarketPulseFrame(
        entity_id=entity, asof_ts=board["asof"] + "T15:00:00+08:00",
        last_price=10_000 + row["bp"] if row["bp"] is not None else None, prev_close_adjusted=10_000,
        turnover_amount=row["amount"], estimated_full_day_turnover=None, speed_tier="market_15s",
    )
    context = ChainNodeContext(
        sector_id=board["sector_id"], node_id=node["node_id"], node_depth=node["node_depth"],
        bottleneck_summary=node["bottleneck"], evidence_level=company["evidence_level"],
        fulfillment_stage=event["evidence_stage"], living_thesis_status=idea["status"], relay_zone="neutral",
    )
    snapshot = ObservationSnapshot(pulse, context, None if group_share is None else float(group_share),
                                   RedTeamChecks(*row["risk"]))
    return ReferenceNoOpSignalPlugin().evaluate(snapshot).state


def inspect(data, scene, day, window):
    market = data["market"]
    if not 1 <= day <= market["sessions"] or window not in PERIODS:
        raise ValueError("Unknown day or window")
    tape = next(s for s in market["scenes"] if s["id"] == scene)
    records = {r["id"]: r for r in tape["samples"]}
    rows = []
    for member in market["members"]:
        entry = records[member["id"]]
        change = interval(entry["bp"], day, window)
        point = entry["bp"][day - 1]
        rows.append(dict(member, bp=point, amount=entry["amount"][day - 1],
                         daily=None if point is None else Fraction(point, 100), ret=change,
                         contribution=None if change is None else change * member["weight"] / 100))
    result = stats(rows)
    result.update(scene=scene, day=day, n=window, rows=rows, buckets=[])
    result["benchmark"] = None if result["missing"] else sum(r["contribution"] for r in rows)
    for group in market["groups"]:
        sample = [r for r in rows if r["group"] == group["id"]]
        group_stats = stats(sample)
        amount = group_stats["amount"]
        share = percent(amount, result["amount"]) if amount is not None else None
        protocol_share = share if result["reported"] == result["count"] else None
        result["buckets"].append(dict(group_stats, id=group["id"], share=share, protocolShare=protocol_share))
        for row in sample:
            if "risk" in row:
                row["state"] = observation(data, row, protocol_share)
    return result


def all_frames(data):
    for scene in data["market"]["scenes"]:
        for day in range(1, data["market"]["sessions"] + 1):
            for period in PERIODS:
                yield inspect(data, scene["id"], day, period)


def main():
    from scripts.build_showcase import payload

    data = payload()
    market = data["market"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scene", choices=[s["id"] for s in market["scenes"]], default="narrow")
    parser.add_argument("--window", type=int, choices=PERIODS, default=1)
    parser.add_argument("--day", type=int, default=market["sessions"])
    parser.add_argument("--all", action="store_true", help="emit one JSON object per line, for tests")
    args = parser.parse_args()
    if not 1 <= args.day <= market["sessions"]:
        parser.error("day outside the example")
    if args.all:
        for frame in all_frames(data):
            print(json.dumps(frame, ensure_ascii=False, allow_nan=False, default=float, separators=(",", ":")))
    else:
        print(json.dumps(inspect(data, args.scene, args.day, args.window), indent=2,
                         ensure_ascii=False, allow_nan=False, default=float))


if __name__ == "__main__":
    main()
