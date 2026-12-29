"""
BYOS (Bring Your Own Signal) Public Plugin Protocol.

This module defines the open architectural boundary between:
  1. Layer 1 — Open Industrial Cognition (chains, bottlenecks, L1-L5 evidence, living theses)
  2. Layer 2 — Open Real-Time Market Observation (dual-speed memory bus, multi-timeframe stitching,
     macro camp flow, intra-chain relay, objective red-team guardrails)
  3. Private Kernel — User's proprietary quantitative indicators, timing valves, and decision logic.

No proprietary indicators, private parameters, or live trading logic are included in this file.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from math import isfinite
import re
from typing import Dict, List, Literal, Optional, Protocol, get_args, runtime_checkable

PROTOCOL_VERSION = "2.0.0"

def _finite(value: object) -> bool:
    if type(value) not in (int, float):
        return False
    try:
        return isfinite(value)
    except OverflowError:
        return False


def _nonempty(value: object) -> bool:
    return isinstance(value, str) and bool(value.strip())


def parse_timestamp(value: str) -> datetime:
    """Require an offset and normalize fractional seconds for Python 3.9 through 3.12."""
    if not isinstance(value, str):
        raise ValueError("expected an ISO timestamp with offset")
    found = re.fullmatch(
        r"([0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2})(?:\.([0-9]{1,6}))?"
        r"(Z|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])", value
    )
    if not found:
        raise ValueError("expected an ISO timestamp with offset")
    stamp, fraction, offset = found.groups()
    if fraction:
        stamp += "." + fraction.ljust(6, "0")
    try:
        return datetime.fromisoformat(stamp + offset.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError("invalid date or time") from None


def _timestamp(value: str) -> bool:
    try:
        parse_timestamp(value)
        return True
    except ValueError:
        return False


EvidenceLevel = Literal["L1", "L2", "L3", "L4", "L5", "L1-L2", "L2-L3", "L3-L4", "L4-L5"]
FulfillmentStage = Literal["P", "F", "B", "O", "E", "C", "NONE"]
BusSpeedTier = Literal["focus_2s", "market_15s", "background_60s", "sleep_0cpu"]

ThesisStatus = Literal["proposed", "strengthened", "revised", "contested", "invalidated"]
RelayZone = Literal["pioneer_divergence", "active_relay", "upstream_coiling", "neutral"]
AssessmentState = Literal[
    "OBSERVE", "WATCHLIST", "TRIGGER_CANDIDATE", "BLOCKED_BY_RISK", "INSUFFICIENT_DATA", "REDACTED"
]


@dataclass(frozen=True)
class MarketPulseFrame:
    """In-memory, zero-disk-accumulation real-time quote snapshot for a single entity."""

    entity_id: str
    asof_ts: str
    last_price: Optional[float]
    prev_close_adjusted: Optional[float]
    turnover_amount: Optional[float]
    estimated_full_day_turnover: Optional[float]
    speed_tier: BusSpeedTier
    ex_dividend_aligned: bool = True

    @property
    def pct_change(self) -> Optional[float]:
        """Decimal return. A real flat quote is 0.0, an unusable comparison is None."""
        if (self.ex_dividend_aligned is not True or not _finite(self.last_price)
                or not _finite(self.prev_close_adjusted)
                or self.last_price <= 0 or self.prev_close_adjusted <= 0):
            return None
        try:
            result = (self.last_price - self.prev_close_adjusted) / self.prev_close_adjusted
        except OverflowError:
            return None
        return result if _finite(result) else None


@dataclass(frozen=True)
class ChainNodeContext:
    """Industrial cognition context attached to an observed market entity."""

    sector_id: str
    node_id: str
    node_depth: int
    bottleneck_summary: str
    evidence_level: EvidenceLevel
    fulfillment_stage: FulfillmentStage
    living_thesis_status: ThesisStatus
    relay_zone: RelayZone


@dataclass(frozen=True)
class RedTeamChecks:
    """Objective pre-action risk checklist (independent of proprietary alpha)."""

    has_special_treatment_risk: Optional[bool] = None
    has_extreme_valuation_flag: Optional[bool] = None
    has_upcoming_lockup_release_30d: Optional[bool] = None
    has_recent_major_shareholder_reduction: Optional[bool] = None
    notes: List[str] = field(default_factory=list)

    @property
    def has_hard_blocker(self) -> bool:
        return self.has_special_treatment_risk is True or self.has_extreme_valuation_flag is True

    @property
    def is_complete(self) -> bool:
        return all(type(flag) is bool for flag in (
            self.has_special_treatment_risk, self.has_extreme_valuation_flag,
            self.has_upcoming_lockup_release_30d, self.has_recent_major_shareholder_reduction,
        ))


@dataclass(frozen=True)
class ObservationSnapshot:
    """Unified payload handed from the open observation engine to a private SignalPlugin."""

    pulse: MarketPulseFrame
    chain_context: ChainNodeContext
    macro_camp_share_pct: Optional[float]
    red_team: RedTeamChecks
    custom_features: Dict[str, float] = field(default_factory=dict)


@dataclass(frozen=True)
class SignalAssessment:
    """Standardized output returned by any user-implemented SignalPlugin."""

    plugin_id: str
    entity_id: str
    state: AssessmentState
    confidence: Optional[float]
    rationale: str
    invalidation_condition: str


@runtime_checkable
class SignalPlugin(Protocol):
    """Protocol implemented privately by each researcher to plug in proprietary analytics."""

    plugin_id: str
    version: str

    def evaluate(self, snapshot: ObservationSnapshot) -> SignalAssessment:
        """Evaluate an objective observation snapshot and return a structured assessment."""
        ...


def missing_fields(snapshot: ObservationSnapshot) -> List[str]:
    """Collect field names only. Never echo received values or custom feature names."""
    pulse, node = snapshot.pulse, snapshot.chain_context
    amount, projected = pulse.turnover_amount, pulse.estimated_full_day_turnover
    share = snapshot.macro_camp_share_pct
    features = snapshot.custom_features
    checks = (
        ("entity_id", _nonempty(pulse.entity_id)),
        ("asof_ts", _timestamp(pulse.asof_ts)),
        ("pct_change", pulse.pct_change is not None),
        ("turnover_amount", _finite(amount) and amount >= 0),
        ("estimated_full_day_turnover", projected is None or (_finite(projected) and projected >= 0)),
        ("speed_tier", pulse.speed_tier in get_args(BusSpeedTier)),
        ("sector_id", _nonempty(node.sector_id)),
        ("node_id", _nonempty(node.node_id)),
        ("node_depth", type(node.node_depth) is int and 1 <= node.node_depth <= 4),
        ("bottleneck_summary", _nonempty(node.bottleneck_summary)),
        ("evidence_level", node.evidence_level in get_args(EvidenceLevel)),
        ("fulfillment_stage", node.fulfillment_stage in get_args(FulfillmentStage)),
        ("living_thesis_status", node.living_thesis_status in get_args(ThesisStatus)),
        ("relay_zone", node.relay_zone in get_args(RelayZone)),
        ("macro_camp_share_pct", _finite(share) and 0 <= share <= 100),
        ("red_team", snapshot.red_team.is_complete),
        ("custom_features", isinstance(features, dict) and all(
            _nonempty(k) and _finite(v) for k, v in features.items()
        )),
    )
    return [field_name for field_name, valid in checks if not valid]


class ReferenceNoOpSignalPlugin:
    """
    Public reference placeholder plugin.

    Demonstrates the contract without embedding any proprietary trading formula.
    It enforces only the objective red-team hard blocker and leaves alpha scoring redacted.
    """

    plugin_id = "public.reference.noop"
    version = PROTOCOL_VERSION

    def evaluate(self, snapshot: ObservationSnapshot) -> SignalAssessment:
        if snapshot.red_team.has_hard_blocker:
            return SignalAssessment(
                plugin_id=self.plugin_id,
                entity_id=snapshot.pulse.entity_id,
                state="BLOCKED_BY_RISK",
                confidence=None,
                rationale="Blocked by objective red-team risk guardrail before signal evaluation.",
                invalidation_condition="Wait until risk flags are resolved in official disclosures.",
            )

        missing = missing_fields(snapshot)
        if missing:
            return SignalAssessment(
                plugin_id=self.plugin_id, entity_id=snapshot.pulse.entity_id, state="INSUFFICIENT_DATA",
                confidence=None, rationale="Missing or invalid fields: " + ", ".join(missing),
                invalidation_condition="Verify data coverage, adjustment basis and risk evidence.",
            )

        return SignalAssessment(
            plugin_id=self.plugin_id,
            entity_id=snapshot.pulse.entity_id,
            state="REDACTED",
            confidence=None,
            rationale=(
                f"Chain context attached ({snapshot.chain_context.sector_id}/{snapshot.chain_context.node_id}, "
                f"evidence {snapshot.chain_context.evidence_level}). "
                "Proprietary timing and selection model is intentionally decoupled."
            ),
            invalidation_condition="Defined inside the user's private SignalPlugin implementation.",
        )
