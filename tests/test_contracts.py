"""Deliberate invalid examples keep a green check from meaning only 'JSON parsed'."""
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from scripts.build_showcase import OUTPUT, payload, source
from scripts.contracts import (
    ContractError, check_board, check_market, check_research, check_schema,
    load_examples, read, schema_for, validate,
)


class ExampleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = load_examples()

    def test_browser_derives_all_published_nodes_and_roles(self):
        built = payload()
        self.assertEqual(built["chains"], self.data["chains"])
        self.assertEqual(sum(len(b["chain_nodes"]) for b in built["chains"]), 25)
        self.assertEqual(sum(len(b["companies"]) for b in built["chains"]), 4)
        self.assertEqual(OUTPUT.read_bytes(), source().encode("utf-8"))

    def test_invalid_chain_fields(self):
        for change in (
            dict(node_depth=True), dict(node_depth=0), dict(node_depth=5), dict(node_depth=2),
            dict(name=" "), dict(stage="L9"), dict(profit_retention="unknown"),
            dict(parent_node_id="missing"), dict(unknown="value"),
        ):
            with self.subTest(change=change), self.assertRaises(ContractError):
                board = deepcopy(self.data["chains"][0])
                board["chain_nodes"][0].update(change)
                check_board(board)

    def test_duplicate_and_future(self):
        for key, update in (
            ("duplicate", lambda b: b["chain_nodes"].append(b["chain_nodes"][0])),
            ("company", lambda b: b["companies"][0].update(node_id="missing")),
            ("date", lambda b: b.update(asof="2025-02-30")),
            ("future", lambda b: b["companies"][0].update(evidence_date="2099-12-31")),
            ("score", lambda b: b["companies"][0].update(score_total=101)),
            ("required", lambda b: b["chain_nodes"][1].pop("parent_node_id")),
            ("cycle", lambda b: b["chain_nodes"][1].update(parent_node_id=b["chain_nodes"][1]["node_id"])),
        ):
            with self.subTest(key=key), self.assertRaises(ContractError):
                board = deepcopy(self.data["chains"][0])
                update(board)
                check_board(board)

    def test_strict_parser_and_unknown_constraints(self):
        with TemporaryDirectory() as directory:
            path = Path(directory)/"bad.json"
            for raw in ('{"a":1,"a":2}', '{"x":NaN}', '1e9999', '-Infinity'):
                path.write_text(raw, encoding="utf-8")
                with self.assertRaises(ContractError):
                    read(path)
        with self.assertRaises(ContractError):
            check_schema({"properties": {"new": {"unhandled": 5}}})
        validate(None, {"type": ["number", "null"], "minimum": 0})
        self.assertIn("enum", schema_for("event")["properties"]["grade"])

    def test_research_foreign_keys(self):
        for table, change in [
            ("events", dict(grade="X")), ("events", dict(entities=["missing"])),
            ("events", dict(published_at="2026-12-31T15:00:00+08:00")),
            ("events", dict(published_at="2026-12-21T12:00:00")),
            ("events", dict(thesis_id="different")), ("theses", dict(source_refs=[])),
            ("theses", dict(status="unverified")), ("theses", dict(mapped_entities=["missing"])),
            ("theses", dict(watch_triggers=[])),
        ]:
            with self.subTest(change=change), self.assertRaises(ContractError):
                data = deepcopy(self.data)
                data[table][0].update(change)
                check_research(data["chains"], data["theses"], data["events"])

    def test_market_mappings_and_basis_points(self):
        roles = check_research(self.data["chains"], self.data["theses"], self.data["events"])
        for table, change in [
            ("members", dict(weight=2)), ("members", dict(group="grid")),
            ("members", dict(risk=[False, False, 0, False])),
            ("scenes", dict(last_bp=[])), ("scenes", dict(missing_amount=["missing"])),
            ("groups", dict(chain="missing")),
        ]:
            with self.subTest(change=change), self.assertRaises(ContractError):
                market = deepcopy(self.data["market"])
                market[table][0].update(change)
                check_market(market, roles)
