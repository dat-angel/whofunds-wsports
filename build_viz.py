#!/usr/bin/env python3
"""Build visualizations.html from template + dataset files."""
import csv
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
TEMPLATE = HERE / "visualizations_template.html"
OUT = HERE / "visualizations.html"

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
}

TEAM_ORDER = [
    "Golden State Valkyries",
    "Atlanta Dream",
    "Las Vegas Aces",
    "New York Liberty",
    "Minnesota Lynx",
    "Washington Mystics",
    "Indiana Fever",
    "Dallas Wings",
]
TEAM_CODE = {
    "Golden State Valkyries": "VAL",
    "Atlanta Dream": "ATL",
    "Las Vegas Aces": "LVA",
    "New York Liberty": "NYL",
    "Minnesota Lynx": "MIN",
    "Washington Mystics": "WAS",
    "Indiana Fever": "IND",
    "Dallas Wings": "DAL",
}


def wnba_team_deals():
    rows = list(csv.DictReader(open(HERE / "deals.csv", encoding="utf-8", newline="")))
    out = []
    for r in rows:
        if r["row_type"] != "deal":
            continue
        if r["league_or_property"] != "WNBA":
            continue
        if not r["property_type"].startswith("Team Sponsorship"):
            continue
        if r["team_or_athletes"] not in TEAM_ORDER:
            continue
        brand = r["brand_partner"]
        if brand.startswith("Chase ("):
            brand = "Chase"
        if brand.startswith("Lilly ("):
            brand = "Lilly"
        if brand == "CVS Pharmacy":
            brand = "CVS Health"
        out.append(
            {
                "id": r["deal_id"],
                "team": r["team_or_athletes"],
                "code": TEAM_CODE[r["team_or_athletes"]],
                "brand": brand,
                "ind": CAT_TO_IND.get(r["category"], "O"),
                "place": r["placement_or_rights"],
                "src": r["source_name"],
                "url": r["source_url"],
                "verified": r["last_verified"],
            }
        )
    return out


def main():
    network = json.loads((HERE / "data" / "network_edges.json").read_text(encoding="utf-8"))
    layouts = json.loads((HERE / "data" / "network_layouts.json").read_text(encoding="utf-8"))
    deals = wnba_team_deals()
    payload = {"network": network, "layouts": layouts, "wnbaDeals": deals}
    html = TEMPLATE.read_text(encoding="utf-8")
    blob = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    rep = 'const WF_DATA = ' + blob + ';'
    if "const WF_DATA = null;" not in html:
        raise SystemExit("visualizations_template.html missing WF_DATA placeholder")
    html = html.replace("const WF_DATA = null;", rep)
    OUT.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT.name} ({len(deals)} WNBA team deals embedded)")


if __name__ == "__main__":
    main()