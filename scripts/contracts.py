"""Offline checks for the schema subset used by the published research examples.

Only the keywords listed here are implemented. Reject unsupported keywords
instead of quietly downgrading a new schema to a parse-only check.
"""
from __future__ import annotations

from datetime import date, timedelta, timezone
import json
from math import isfinite
from pathlib import Path
import re

from interfaces.signal_plugin_protocol import parse_timestamp

ROOT = Path(__file__).resolve().parents[1]
SCHEMAS = {
    "board": "a-share-industrial-chain-selection/references/board-schema.json",
    "thesis": "sector-chain-evolution/references/chain-state-schema.json",
    "event": "policy-news-grading/references/catalyst-schema.json",
}
KEYWORDS = {"$schema", "title", "description", "type", "required", "enum", "minimum",
            "maximum", "items", "properties", "format"}
TYPES = {
    "object": lambda x: isinstance(x, dict),
    "array": lambda x: isinstance(x, list),
    "string": lambda x: isinstance(x, str),
    "integer": lambda x: type(x) is int,
    "number": lambda x: type(x) is int or (type(x) is float and isfinite(x)),
    "boolean": lambda x: type(x) is bool,
    "null": lambda x: x is None,
}


class ContractError(ValueError):
    """A message identifies the input field without repeating its value."""


def require(condition, where, explanation):
    if not condition:
        raise ContractError(f"{where}: {explanation}")


def read(path: Path):
    def object_pairs(pairs):
        result = {}
        for name, value in pairs:
            require(name not in result, path.name, "duplicate JSON key")
            result[name] = value
        return result

    def decimal(value):
        result = float(value)
        require(isfinite(result), path.name, "non-finite number")
        return result

    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=object_pairs,
                      parse_float=decimal, parse_constant=decimal)


def check_schema(schema, at="$"):
    require(type(schema) is dict and not set(schema) - KEYWORDS, at, "unsupported schema")
    kinds = schema.get("type", [])
    kinds = [kinds] if isinstance(kinds, str) else kinds
    require(isinstance(kinds, list) and all(k in TYPES for k in kinds), at, "unsupported type")
    require(schema.get("format") in (None, "date", "date-time"), at, "unsupported format")
    fields = schema.get("properties", {})
    require(set(schema.get("required", [])).issubset(fields), at, "undefined required field")
    for key, child in fields.items():
        check_schema(child, at + "." + key)
    if "items" in schema:
        check_schema(schema["items"], at + "[]")


def schema_for(key):
    schema = read(ROOT / "skills" / SCHEMAS[key])
    check_schema(schema, key)
    return schema


def validate(item, schema, at="$"):
    kinds = schema.get("type", [])
    kinds = [kinds] if isinstance(kinds, str) else kinds
    require(not kinds or any(TYPES[k](item) for k in kinds), at, "wrong type")
    if "enum" in schema:
        require(any(type(item) is type(v) and item == v for v in schema["enum"]), at, "invalid choice")
    if TYPES["number"](item):
        require(item >= schema.get("minimum", item) and item <= schema.get("maximum", item),
                at, "out of range")
    elif isinstance(item, str):
        require(item.strip(), at, "blank string")
        try:
            if schema.get("format") == "date":
                require(date.fromisoformat(item).isoformat() == item, at, "invalid date")
            if schema.get("format") == "date-time":
                parse_timestamp(item)
        except ValueError:
            raise ContractError(f"{at}: invalid date or time") from None
    elif isinstance(item, dict):
        fields = schema.get("properties", {})
        for name in schema.get("required", []):
            require(name in item, at + "." + name, "missing field")
        # Public examples use a strict subset. Additional fields need an explicit review.
        require(set(item).issubset(fields), at, "unexpected field")
        for name, value in item.items():
            validate(value, fields[name], at + "." + name)
    elif isinstance(item, list) and "items" in schema:
        for i, value in enumerate(item):
            validate(value, schema["items"], f"{at}[{i}]")


def index(rows, key, where):
    require(isinstance(rows, list) and rows, where, "expected a nonempty array")
    found = {}
    for i, row in enumerate(rows):
        name = row.get(key) if isinstance(row, dict) else None
        require(isinstance(name, str) and re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_-]{0,79}", name),
                f"{where}[{i}].{key}", "invalid identifier")
        require(name not in found, f"{where}[{i}].{key}", "duplicate identifier")
        found[name] = row
    return found


def check_board(board, at="board"):
    validate(board, schema_for("board"), at)
    require(any(c["priority"] == "primary" for c in board["main_contradictions"]), at, "no primary constraint")
    nodes = index(board["chain_nodes"], "node_id", at + ".chain_nodes")
    for name, node in nodes.items():
        parent = node["parent_node_id"]
        if parent is None:
            require(node["node_depth"] == 1, name, "root must start at depth one")
        else:
            require(parent in nodes and nodes[parent]["node_depth"] + 1 == node["node_depth"],
                    name, "missing parent or depth jump")
    for c in board["companies"]:
        require(c["node_id"] in nodes, at, "missing company node")
        require(c.get("evidence_date", board["asof"]) <= board["asof"], at, "future evidence")
    if board["companies"]:
        index(board["companies"], "entity_id", at + ".companies")
    return nodes


def local_event_time(value):
    try:
        return parse_timestamp(value).astimezone(timezone(timedelta(hours=8)))
    except (OverflowError, ValueError):
        raise ContractError("invalid event time") from None


def check_research(boards, theses, events):
    chains = index(boards, "sector_id", "chains")
    companies = {}
    for cid, board in chains.items():
        check_board(board, cid)
        examples = board["companies"]
        require(examples and len({c["node_id"] for c in examples}) == len(examples), cid,
                "the showcase needs example roles on distinct nodes")
        for c in examples:
            key = c["entity_id"]
            require(key not in companies, cid, "ambiguous entity")
            companies[key] = (cid, c["node_id"])
    thesis_by_id = index(theses, "thesis_id", "theses")
    event_by_id = index(events, "catalyst_id", "events")
    grouped = set()
    covered = set()
    for records, kind in ((thesis_by_id, "thesis"), (event_by_id, "event")):
        schema = schema_for(kind)
        for key, row in records.items():
            validate(row, schema, key)
            ids = row.get("mapped_entities" if kind == "thesis" else "entities")
            require(ids and len(ids) == len(set(ids)) and all(
                companies.get(i) == (row.get("sector_id"), row.get("node_id")) for i in ids
            ), key, "entity must belong to this node and chain")
            if kind == "thesis":
                require(not covered.intersection(ids), key, "multiple current theses for one role")
                covered.update(ids)
            else:
                require(row.get("source_name") and row.get("reviewed_status"), key, "missing review record")
    require(covered == set(companies), "theses", "example role without thesis")
    for tid, thesis in thesis_by_id.items():
        require(thesis["watch_triggers"] and thesis.get("source_refs"), tid, "missing evidence trail")
        refs = thesis["source_refs"]
        require(len(refs) == len(set(refs)), tid, "duplicate reference")
        last = None
        for ref in refs:
            event = event_by_id.get(ref)
            require(event and event.get("thesis_id") == tid and
                    set(event["entities"]) == set(thesis["mapped_entities"]), tid, "broken event reference")
            stamp = local_event_time(event["published_at"])
            require(stamp.date().isoformat() <= chains[thesis["sector_id"]]["asof"], tid, "future event")
            require(last is None or stamp > last, tid, "events must be ordered by publication")
            last = stamp
            grouped.add(ref)
        require(event_by_id[refs[-1]]["reviewed_status"] == thesis["status"], tid, "stale thesis state")
    require(grouped == set(event_by_id), "events", "orphan event")
    return companies


def unique_names(rows, key, where):
    names = [r.get(key) for r in rows.values()]
    require(all(isinstance(s, str) and s.strip() == s and s for s in names)
            and len(names) == len(set(names)), where, "blank or duplicate name")


def check_market(market, roles, boards=None):
    require(set(market) == {"sessions", "unit", "members", "groups", "scenes"}, "market", "fields changed")
    require(type(market["sessions"]) is int and market["sessions"] == 41, "market", "session count")
    require(market["unit"] == "示意单位", "market", "unexpected turnover unit")
    if boards is None:
        boards = [read(p) for p in sorted((ROOT / "examples/chains").glob("*.json"))]
    nodes = {b["sector_id"]: {n["node_id"] for n in b["chain_nodes"]} for b in boards}
    groups = index(market["groups"], "id", "market.groups")
    members = index(market["members"], "id", "market.members")
    scenes = index(market["scenes"], "id", "market.scenes")
    require(len(groups) == 7 and set(scenes) == {"narrow", "broad", "partial"}, "market", "scene coverage")
    unique_names(groups, "label", "market.groups")
    unique_names(scenes, "label", "market.scenes")
    unique_names(members, "name", "market.members")
    require({g.get("chain") for g in groups.values() if g.get("chain")} == set(nodes), "market", "unmapped chain")
    require(sum(g.get("chain") is not None for g in groups.values()) == len(nodes), "market", "duplicate chain")
    require("compute" in groups and len(roles) == 4, "market", "initial selection missing")
    for key, group in groups.items():
        require(set(group) == {"id", "label", "chain"} and
                (group["chain"] is None or group["chain"] in {s for s, _ in roles.values()}),
                key, "invalid chain mapping")
    require(set(roles).issubset(members), "market", "missing example entity")
    require({m.get("group") for m in members.values()} == set(groups), "market", "invalid or empty group")
    require(all(sum(r["group"] == g for r in members.values()) == 3 for g in groups), "market", "group size")
    for key, row in members.items():
        chain = groups[row["group"]]["chain"]
        expected = {"id", "name", "group", "weight"}
        if key in roles:
            expected.add("risk")
        elif chain is not None:
            expected.add("sample_node")
            require(row.get("sample_node") in nodes[chain], key, "unknown sector node")
        require(set(row) == expected, key, "unexpected member fields")
        require(type(row["weight"]) is int and row["weight"] > 0, key, "invalid weight")
        if key in roles:
            flags = row["risk"]
            require(roles[key][0] == groups[row["group"]]["chain"], key, "inconsistent chain")
            require(isinstance(flags, list) and len(flags) == 4 and
                    all(v is None or type(v) is bool for v in flags), key, "risk needs four explicit flags")
    require(sum(m["weight"] for m in members.values()) == 100, "market", "weights must sum to 100")
    for key, scene in scenes.items():
        require(set(scene) == {"id","label","last_bp","missing_amount"}, key, "scene fields changed")
        values = scene["last_bp"]
        require(isinstance(values, list) and len(values) == len(members) and
                all((v is None and key == "partial") or (type(v) is int and -10000 < v < 10000) for v in values),
                key, "one valid basis point change required per member")
        absent = scene["missing_amount"]
        require(isinstance(absent, list) and all(isinstance(item, str) and item in members for item in absent)
                and len(absent) == len(set(absent)) and (not absent or key == "partial"),
                key, "unknown or repeated turnover member")
        if key == "partial":
            require(None in values and absent, key, "partial scenario needs both gaps")


def load_examples():
    examples = ROOT / "examples"
    boards = [read(p) for p in sorted((examples / "chains").glob("*.json"))]
    theses = read(examples / "research/theses.json")
    events = read(examples / "research/catalysts.json")
    market = read(examples / "market.json")
    roles = check_research(boards, theses, events)
    check_market(market, roles, boards)
    return dict(chains=boards, theses=theses, events=events, market=market)
