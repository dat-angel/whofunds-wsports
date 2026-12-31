#!/usr/bin/env python3
"""Build visualizations.html from template + dataset files."""
import csv
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
TEMPLATE = HERE / "visualizations_template.html"
OUT = HERE / "visualizations.html"
SOC_TEMPLATE = HERE / "exports" / "social-export.template.html"
SOC_OUT = HERE / "exports" / "social-export.html"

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
    "Media & Streaming": "O",
    "Broadcast / Media": "O",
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
        if not (r["property_type"].startswith("Team Sponsorship") or r["property_type"].startswith("Team Media")):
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


TEAM_SET = set(TEAM_ORDER)


def league_bucket(property_name: str) -> str:
    if property_name in TEAM_SET or property_name in ("WNBA league", "Los Angeles Sparks"):
        return "WNBA"
    if property_name == "Unrivaled":
        return "Unrivaled"
    if property_name == "NWSL":
        return "NWSL"
    if property_name == "NCAA women's basketball":
        return "NCAA women's basketball"
    if property_name == "WSL":
        return "WSL"
    if property_name == "Athletes Unlimited Softball League":
        return "AUSL"
    if property_name == "League One Volleyball":
        return "LOVB"
    return property_name


def export_stats(network: dict, deals: list) -> dict:
    edges = network["edges"]
    props_per_sponsor: dict[str, set] = {}
    leagues_per_sponsor: dict[str, set] = {}
    for e in edges:
        props_per_sponsor.setdefault(e["sponsor"], set()).add(e["property"])
        leagues_per_sponsor.setdefault(e["sponsor"], set()).add(league_bucket(e["property"]))
    multi_prop = [s for s, ps in props_per_sponsor.items() if len(ps) >= 2]
    multi_league = sorted(
        [(s, sorted(leagues_per_sponsor[s])) for s in leagues_per_sponsor if len(leagues_per_sponsor[s]) >= 2],
        key=lambda x: (-len(x[1]), x[0]),
    )
    league_set = set()
    for e in edges:
        league_set.add(league_bucket(e["property"]))
    sponsorship_only = [
        r
        for r in csv.DictReader(open(HERE / "deals.csv", encoding="utf-8", newline=""))
        if r["row_type"] == "deal"
        and r["league_or_property"] == "WNBA"
        and r["property_type"].startswith("Team Sponsorship")
        and r["team_or_athletes"] in TEAM_SET
    ]
    return {
        "wnbaTeamDeals": len(deals),
        "wnbaSponsorshipOnlyCount": len(sponsorship_only),
        "broadcastDealIds": ["WF-034", "WF-037"],
        "sourcedNetworkLinks": len(edges),
        "brandsTwoPlusProperties": len(multi_prop),
        "brandsTwoPlusLeagues": len(multi_league),
        "leaguesCovered": sorted(league_set),
        "connectorBrands": [s for s, _ in multi_league[:8]],
    }


def main():
    network = json.loads((HERE / "data" / "network_edges.json").read_text(encoding="utf-8"))
    layouts = json.loads((HERE / "data" / "network_layouts.json").read_text(encoding="utf-8"))
    deals = wnba_team_deals()
    payload = {
        "network": network,
        "layouts": layouts,
        "wnbaDeals": deals,
        "exportStats": export_stats(network, deals),
    }
    html = TEMPLATE.read_text(encoding="utf-8")
    blob = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    rep = 'const WF_DATA = ' + blob + ';'
    if "const WF_DATA = null;" not in html:
        raise SystemExit("visualizations_template.html missing WF_DATA placeholder")
    html = html.replace("const WF_DATA = null;", rep)
    OUT.write_text(html, encoding="utf-8")
    if SOC_TEMPLATE.exists():
        soc = SOC_TEMPLATE.read_text(encoding="utf-8").replace("const WF_DATA = null;", rep)
        SOC_OUT.write_text(soc, encoding="utf-8")
    print(f"Wrote {OUT.name} ({len(deals)} WNBA team deals embedded)")
    if SOC_TEMPLATE.exists():
        print(f"Wrote {SOC_OUT.relative_to(HERE)}")


if __name__ == "__main__":
    main()