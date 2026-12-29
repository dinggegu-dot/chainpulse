"""The contract describes observation only. Unknown risk never means checked."""
from dataclasses import replace
import unittest

from examples.inspect_observation import cases, example
from interfaces.signal_plugin_protocol import (
    RedTeamChecks, ReferenceNoOpSignalPlugin, SignalPlugin, missing_fields,
)


class ProtocolTests(unittest.TestCase):
    def setUp(self):
        self.row = example()
        self.plugin = ReferenceNoOpSignalPlugin()

    def check(self, row, state="INSUFFICIENT_DATA"):
        result = self.plugin.evaluate(row)
        self.assertEqual(result.state, state)
        self.assertEqual(result, self.plugin.evaluate(row))
        self.assertEqual(result.entity_id, row.pulse.entity_id)
        self.assertIsNone(result.confidence)
        self.assertTrue(result.invalidation_condition)

    def test_public_example(self):
        self.assertIsInstance(self.plugin, SignalPlugin)
        self.assertAlmostEqual(self.row.pulse.pct_change, .02)
        self.assertEqual(missing_fields(self.row), [])
        self.assertEqual([self.plugin.evaluate(r).state for _, r in cases()],
                         ["REDACTED", "INSUFFICIENT_DATA", "BLOCKED_BY_RISK"])

    def test_missing_quote_is_distinct_from_flat(self):
        self.assertEqual(replace(self.row.pulse, last_price=100).pct_change, 0.0)
        for field in ("prev_close_adjusted", "last_price"):
            for value in (0, -3, True, "3", None, float("nan"), float("inf"), 10**400):
                with self.subTest(field=field, value=value):
                    pulse = replace(self.row.pulse, **{field: value})
                    self.assertIsNone(pulse.pct_change)
                    self.check(replace(self.row, pulse=pulse))
        pulse = replace(self.row.pulse, ex_dividend_aligned=False)
        self.assertIsNone(pulse.pct_change)
        self.check(replace(self.row, pulse=pulse))
        self.assertIsNone(replace(self.row.pulse, last_price=1e308, prev_close_adjusted=1e-308).pct_change)

    def test_unknown_and_positive_risk_do_not_cancel_each_other(self):
        self.check(replace(self.row, red_team=RedTeamChecks()))
        self.check(replace(self.row, red_team=RedTeamChecks(0, False, False, False)))
        for flag in ("has_special_treatment_risk", "has_extreme_valuation_flag"):
            red = RedTeamChecks(**{flag: True})
            row = replace(self.row, red_team=red, pulse=replace(self.row.pulse, last_price=None))
            self.check(row, "BLOCKED_BY_RISK")
        # The two advisory flags remain visible without becoming hard blockers.
        self.check(replace(self.row, red_team=RedTeamChecks(False, False, True, True)), "REDACTED")

    def test_time_units_and_invalid_data_types(self):
        for key, value in [
            ("entity_id", " "), ("speed_tier", "freeform"), ("asof_ts", "2026-02-29T00:00:00Z"),
            ("asof_ts", "2026-01-01T00:00:00"), ("asof_ts", "2026-12-18T08:21:30+23:69"),
            ("turnover_amount", -1), ("turnover_amount", False), ("estimated_full_day_turnover", float("inf")),
        ]:
            self.check(replace(self.row, pulse=replace(self.row.pulse, **{key: value})))
        for value in (-.1, 101, float("nan"), None, False):
            self.check(replace(self.row, macro_camp_share_pct=value))
        clean = replace(self.row.pulse, asof_ts="2026-12-01T10:00:00Z", turnover_amount=0)
        self.check(replace(self.row, pulse=clean, macro_camp_share_pct=0), "REDACTED")

    def test_context_and_feature_values_are_not_disclosed(self):
        for key, value in [("node_id", ""), ("node_depth", 5), ("node_depth", True),
                           ("sector_id", " "), ("bottleneck_summary", ""), ("evidence_level", "L0"),
                           ("fulfillment_stage", "unknown"), ("living_thesis_status", "unsupported"),
                           ("relay_zone", "unsupported")]:
            self.check(replace(self.row, chain_context=replace(self.row.chain_context, **{key: value})))
        for value in (float("nan"), False, 5):
            row = replace(self.row, custom_features={"local_name": value})
            self.check(row, "REDACTED" if value == 5 else "INSUFFICIENT_DATA")
            self.assertNotIn("local_name", repr(self.plugin.evaluate(row)))

    def test_fractional_seconds_match_across_supported_runtimes(self):
        from interfaces.signal_plugin_protocol import parse_timestamp
        from scripts.contracts import local_event_time
        for digits in range(1, 7):
            fraction = "123456"[:digits]
            stamp = "2026-12-23T01:00:00." + fraction + "+12:00"
            self.assertEqual(parse_timestamp(stamp).microsecond, int(fraction.ljust(6, "0")))
            self.assertEqual(local_event_time(stamp).date().isoformat(), "2026-12-22")
            self.check(replace(self.row, pulse=replace(self.row.pulse, asof_ts=stamp)), "REDACTED")
        for raw in ("2026-12-22T10:00:00.1234567Z", "2026-12-22T10:00:00.Z", "2026-12-22T10:00:00+24:00"):
            with self.assertRaises(ValueError):
                parse_timestamp(raw)
