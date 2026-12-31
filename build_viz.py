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

from viz_data import TEAM_ORDER, TEAM_CODE, industry, sponsor_label, league_bucket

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
        brand = sponsor_label(r["brand_partner"])
        out.append(
            {
                "id": r["deal_id"],
                "team": r["team_or_athletes"],
                "code": TEAM_CODE[r["team_or_athletes"]],
                "brand": brand,
                "ind": industry(r),
                "place": r["placement_or_rights"],
                "broadcast": r["property_type"].startswith("Team Media"),
                "src": r["source_name"],
                "url": r["source_url"],
                "verified": r["last_verified"],
            }
        )
    return out


TEAM_SET = set(TEAM_ORDER)


def export_stats(network: dict, deals: list) -> dict:
    edges = network["edges"]
    props_per_sponsor: dict[str, set] = {}
    leagues_per_sponsor: dict[str, set] = {}
    for e in edges:
        props_per_sponsor.setdefault(e["sponsor"], set()).add(e["property"])
        leagues_per_sponsor.setdefault(e["sponsor"], set()).add(league_bucket(e))
    multi_prop = [s for s, ps in props_per_sponsor.items() if len(ps) >= 2]
    multi_league = sorted(
        [(s, sorted(leagues_per_sponsor[s])) for s in leagues_per_sponsor if len(leagues_per_sponsor[s]) >= 2],
        key=lambda x: (-len(x[1]), x[0]),
    )
    league_set = set()
    for e in edges:
        league_set.add(league_bucket(e))
    sponsorship_only = [
        r
        for r in csv.DictReader(open(HERE / "deals.csv", encoding="utf-8", newline=""))
        if r["row_type"] == "deal"
        and r["league_or_property"] == "WNBA"
        and r["property_type"].startswith("Team Sponsorship")
        and r["team_or_athletes"] in TEAM_SET
    ]
    team_by_brand = {}
    for d in deals:
        if not d["broadcast"]:
            team_by_brand.setdefault(d["brand"], set()).add(d["team"])
    repeat = sorted([{"brand": b, "teams": sorted(ts)} for b, ts in team_by_brand.items() if len(ts) > 1],
                    key=lambda x: (-len(x["teams"]), x["brand"]))
    return {
        "teamCount": len(TEAM_ORDER),
        "teamBrands": len(team_by_brand),
        "repeatTeamBrands": repeat,
        "wnbaTeamDeals": len(deals),
        "wnbaSponsorshipOnlyCount": len(sponsorship_only),
        "broadcastDealIds": [d["id"] for d in deals if d["broadcast"]],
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
        "teamOrder": TEAM_ORDER,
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