"""Offline checks for the schema subset used by the published research examples.

Only the keywords listed here are implemented. Reject unsupported keywords
instead of quietly downgrading a new schema to a parse-only check.
"""
from __future__ import annotations

from datetime import date, datetime
import json
from math import isfinite
from pathlib import Path
import re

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
                require(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)", item),
                        at, "expected an ISO timestamp with offset")
                datetime.fromisoformat(item.replace("Z", "+00:00"))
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


def check_research(boards, theses, events):
    chains = index(boards, "sector_id", "chains")
    companies = {}
    for cid, board in chains.items():
        check_board(board, cid)
        for c in board["companies"]:
            key = c["entity_id"]
            require(key not in companies, cid, "ambiguous entity")
            companies[key] = (cid, c["node_id"])
    thesis_by_id = index(theses, "thesis_id", "theses")
    event_by_id = index(events, "catalyst_id", "events")
    grouped = set()
    for records, kind in ((thesis_by_id, "thesis"), (event_by_id, "event")):
        schema = schema_for(kind)
        for key, row in records.items():
            validate(row, schema, key)
            ids = row.get("mapped_entities" if kind == "thesis" else "entities")
            require(ids and all(companies.get(i) == (row["sector_id"], row["node_id"]) for i in ids),
                    key, "entity must belong to this node and chain")
    for tid, thesis in thesis_by_id.items():
        require(thesis["watch_triggers"] and thesis.get("source_refs"), tid, "missing evidence trail")
        refs = thesis["source_refs"]
        require(len(refs) == len(set(refs)), tid, "duplicate reference")
        for ref in refs:
            event = event_by_id.get(ref)
            require(event and event.get("thesis_id") == tid and
                    set(event["entities"]) == set(thesis["mapped_entities"]), tid, "broken event reference")
            require(event["published_at"][:10] <= chains[thesis["sector_id"]]["asof"], tid, "future event")
            grouped.add(ref)
    require(grouped == set(event_by_id), "events", "orphan event")
    return companies


def check_market(market, roles):
    require(set(market) == {"sessions", "unit", "members", "groups", "scenes"}, "market", "fields changed")
    require(type(market["sessions"]) is int and 21 <= market["sessions"] <= 120, "market", "session count")
    groups = index(market["groups"], "id", "market.groups")
    members = index(market["members"], "id", "market.members")
    scenes = index(market["scenes"], "id", "market.scenes")
    require(len(groups) == 7 and set(scenes) == {"narrow", "broad", "partial"}, "market", "scene coverage")
    for key, group in groups.items():
        require(set(group) == {"id","label","chain"} and
                (group["chain"] is None or group["chain"] in {s for s, _ in roles.values()}),
                key, "invalid chain mapping")
    require(set(roles).issubset(members), "market", "missing example entity")
    require({m.get("group") for m in members.values()} == set(groups), "market", "invalid or empty group")
    for key, row in members.items():
        require(set(row) == ({"id","name","group","weight","risk"} if key in roles else {"id","name","group","weight"}),
                key, "unexpected member fields")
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
        require(set(scene["missing_amount"]).issubset(members), key, "unknown turnover member")


def load_examples():
    examples = ROOT / "examples"
    boards = [read(p) for p in sorted((examples / "chains").glob("*.json"))]
    theses = read(examples / "research/theses.json")
    events = read(examples / "research/catalysts.json")
    market = read(examples / "market.json")
    roles = check_research(boards, theses, events)
    check_market(market, roles)
    return dict(chains=boards, theses=theses, events=events, market=market)
