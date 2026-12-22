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
from typing import Dict, List, Literal, Optional, Protocol, runtime_checkable

EvidenceLevel = Literal["L1", "L2", "L3", "L4", "L5", "L1-L2", "L2-L3", "L3-L4", "L4-L5"]
FulfillmentStage = Literal["P", "F", "B", "O", "E", "C", "NONE"]
BusSpeedTier = Literal["focus_2s", "market_15s", "background_60s", "sleep_0cpu"]


@dataclass(frozen=True)
class MarketPulseFrame:
    """In-memory, zero-disk-accumulation real-time quote snapshot for a single entity."""

    entity_id: str
    asof_ts: str
    last_price: float
    prev_close_adjusted: float
    turnover_amount: float
    estimated_full_day_turnover: Optional[float]
    speed_tier: BusSpeedTier
    ex_dividend_aligned: bool = True

    @property
    def pct_change(self) -> float:
        if self.prev_close_adjusted <= 0:
            return 0.0
        return (self.last_price - self.prev_close_adjusted) / self.prev_close_adjusted


@dataclass(frozen=True)
class ChainNodeContext:
    """Industrial cognition context attached to an observed market entity."""

    sector_id: str
    node_id: str
    node_depth: int
    bottleneck_summary: str
    evidence_level: EvidenceLevel
    fulfillment_stage: FulfillmentStage
    living_thesis_status: Literal["proposed", "strengthened", "revised", "contested", "invalidated"]
    relay_zone: Literal["pioneer_divergence", "active_relay", "upstream_coiling", "neutral"]


@dataclass(frozen=True)
class RedTeamChecks:
    """Objective pre-action risk checklist (independent of proprietary alpha)."""

    has_special_treatment_risk: bool = False
    has_extreme_valuation_flag: bool = False
    has_upcoming_lockup_release_30d: bool = False
    has_recent_major_shareholder_reduction: bool = False
    notes: List[str] = field(default_factory=list)

    @property
    def has_hard_blocker(self) -> bool:
        return self.has_special_treatment_risk or self.has_extreme_valuation_flag


@dataclass(frozen=True)
class ObservationSnapshot:
    """Unified payload handed from the open observation engine to a private SignalPlugin."""

    pulse: MarketPulseFrame
    chain_context: ChainNodeContext
    macro_camp_share_pct: float
    red_team: RedTeamChecks
    custom_features: Dict[str, float] = field(default_factory=dict)


@dataclass(frozen=True)
class SignalAssessment:
    """Standardized output returned by any user-implemented SignalPlugin."""

    plugin_id: str
    entity_id: str
    state: Literal["OBSERVE", "WATCHLIST", "TRIGGER_CANDIDATE", "BLOCKED_BY_RISK", "REDACTED"]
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


class ReferenceNoOpSignalPlugin:
    """
    Public reference placeholder plugin.

    Demonstrates the contract without embedding any proprietary trading formula.
    It enforces only the objective red-team hard blocker and leaves alpha scoring redacted.
    """

    plugin_id = "public.reference.noop"
    version = "1.0.0"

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
