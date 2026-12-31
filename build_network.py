#!/usr/bin/env python3
"""Build data/network_edges.json from deals.csv and data/network_links.csv."""
import csv
import datetime as dt
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
DEALS = HERE / "deals.csv"
LINKS = HERE / "data" / "network_links.csv"
OUT = HERE / "data" / "network_edges.json"

LINK_COLS = (
    "link_id,sponsor,property,property_group,industry,role,source_name,source_url,"
    "as_of,disclosure_label,link_kind,notes"
).split(",")

CAT_TO_IND = {
    "Financial Services": "F",
    "Insurance": "F",
    "Healthcare": "H",
    "Sports Nutrition": "H",
    "Beauty": "C",
    "Apparel & Retail": "C",
    "Apparel & Footwear": "C",
    "Beverage": "C",
    "Food & Snacks": "C",
    "Spirits": "C",
    "Grocery & Retail": "C",
    "Recovery Footwear": "C",
    "AI & Enterprise Tech": "A",
    "Consumer Technology": "A",
    "Education": "A",
    "Professional Services": "A",
    "Broadcast / Media": "O",
    "Media & Streaming": "O",
    "Telecom & Media": "O",
    "Automotive": "O",
    "Energy": "O",
    "Entertainment": "O",
    "Sports Betting & Casino": "O",
    "Trading Cards & Collectibles": "O",
    "Memorabilia": "O",
    "Sporting Goods": "O",
}


def sponsor_label(brand: str) -> str:
    if brand.startswith("Chase ("):
        return "Chase"
    if brand.startswith("Lilly ("):
        return "Lilly"
    if brand == "CVS Pharmacy":
        return "CVS Health"
    return brand


def basis_label(value_basis: str) -> str:
    if value_basis == "Primary disclosed":
        return "disclosed"
    if value_basis == "Third-party estimate (not primary)":
        return "estimate"
    return "reported"


def fmt_as_of(iso: str) -> str:
    d = dt.date.fromisoformat(iso)
    return d.strftime("%b %d, %Y").replace(" 0", " ")


def edge_from_deal(row: dict) -> dict | None:
    league = row["league_or_property"]
    ptype = row["property_type"]
    if row["row_type"] != "deal":
        return None
    if league == "WNBA" and ptype.startswith("Team Sponsorship"):
        prop = row["team_or_athletes"]
        group = "WNBA teams"
    elif league == "Unrivaled":
        prop = "Unrivaled"
        group = "Unrivaled"
    elif league.startswith("Women's Super League") and ptype.startswith("Title Sponsorship"):
        if row["status"] != "Active":
            return None
        prop = "WSL"
        group = "WSL"
    else:
        return None
    kind = "facility" if "facility naming" in ptype.lower() or "facility naming" in row["placement_or_rights"].lower() else "sponsor"
    return {
        "id": row["deal_id"],
        "sponsor": sponsor_label(row["brand_partner"]),
        "property": prop,
        "property_group": group,
        "industry": CAT_TO_IND.get(row["category"], "O"),
        "role": row["placement_or_rights"],
        "source_name": row["source_name"],
        "source_url": row["source_url"],
        "as_of_iso": row["last_verified"],
        "as_of": fmt_as_of(row["last_verified"]),
        "disclosure_label": basis_label(row["value_basis"]),
        "link_kind": kind,
        "from_deal_id": row["deal_id"],
    }


def edge_from_link(row: dict) -> dict:
    return {
        "id": row["link_id"],
        "sponsor": row["sponsor"],
        "property": row["property"],
        "property_group": row["property_group"],
        "industry": row["industry"],
        "role": row["role"],
        "source_name": row["source_name"],
        "source_url": row["source_url"],
        "as_of_iso": row["as_of"],
        "as_of": fmt_as_of(row["as_of"]),
        "disclosure_label": row["disclosure_label"],
        "link_kind": row["link_kind"],
        "from_deal_id": "",
    }


def load_links():
    raw = LINKS.read_text(encoding="utf-8")
    rows = list(csv.DictReader(raw.splitlines()))
    if not rows:
        raise SystemExit("network_links.csv is empty")
    if list(rows[0].keys()) != LINK_COLS:
        raise SystemExit(f"network_links.csv header mismatch: {list(rows[0].keys())}")
    return rows


def validate_edge(e: dict, label: str):
    for key in ("source_url", "as_of_iso", "as_of"):
        if not e.get(key):
            raise SystemExit(f"Missing {key} on {label}")
    if not e["source_url"].startswith(("http://", "https://")):
        raise SystemExit(f"Bad source_url on {label}")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["as_of_iso"]):
        raise SystemExit(f"Bad as_of_iso on {label}")


def main():
    deals = list(csv.DictReader(DEALS.open(encoding="utf-8", newline="")))
    link_rows = load_links()
    edges = []
    for r in deals:
        e = edge_from_deal(r)
        if e:
            validate_edge(e, r["deal_id"])
            edges.append(e)
    for r in link_rows:
        e = edge_from_link(r)
        validate_edge(e, r["link_id"])
        edges.append(e)

    # De-dupe identical sponsor-property-kind (keep deal-sourced over link if both)
    seen = {}
    for e in edges:
        k = (e["sponsor"], e["property"], e["link_kind"])
        if k not in seen or (e["from_deal_id"] and not seen[k]["from_deal_id"]):
            seen[k] = e
    edges = list(seen.values())
    edges.sort(key=lambda x: (x["property"], x["sponsor"]))

    prop_order = [
        "WNBA league",
        "Golden State Valkyries",
        "Atlanta Dream",
        "Las Vegas Aces",
        "New York Liberty",
        "Minnesota Lynx",
        "Washington Mystics",
        "Indiana Fever",
        "Dallas Wings",
        "Los Angeles Sparks",
        "Unrivaled",
        "NWSL",
        "NCAA women's basketball",
        "WSL",
        "Athletes Unlimited Softball League",
        "League One Volleyball",
    ]
    payload = {
        "generated": dt.date.today().isoformat(),
        "prop_order": prop_order,
        "property_groups": [
            "WNBA league",
            "WNBA teams",
            "Unrivaled",
            "NWSL",
            "NCAA women's basketball",
            "WSL",
            "AUSL",
            "LOVB",
        ],
        "edges": edges,
    }
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(edges)} edges to {OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()