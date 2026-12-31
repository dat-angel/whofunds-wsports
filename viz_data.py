"""Canonical 2026 team registry and reviewed industry crosswalk for visualizations."""
import csv
from pathlib import Path

TEAM_CODE = dict(zip([
    "Golden State Valkyries", "Atlanta Dream", "Las Vegas Aces", "New York Liberty",
    "Minnesota Lynx", "Washington Mystics", "Indiana Fever", "Dallas Wings",
    "Phoenix Mercury", "Seattle Storm", "Toronto Tempo", "Los Angeles Sparks",
    "Chicago Sky", "Connecticut Sun", "Portland Fire",
], ["VAL","ATL","LVA","NYL","MIN","WAS","IND","DAL","PHX","SEA","TOR","LAS","CHI","CON","POR"]))
TEAM_ORDER = list(TEAM_CODE)
CAT_TO_IND = {
    "Financial Services":"F", "Insurance":"F", "Healthcare":"H", "Sports Nutrition":"H",
    "Beauty":"C", "Apparel & Retail":"C", "Apparel & Footwear":"C", "Beverage":"C",
    "Food & Snacks":"C", "Spirits":"C", "Grocery & Retail":"C", "Recovery Footwear":"C",
    "Consumer Technology":"C", "Fitness":"C", "Trading Cards & Collectibles":"C",
    "Memorabilia":"C", "Sporting Goods":"C",
    "AI & Enterprise Tech":"A", "Education":"O", "Professional Services":"O",
}
REPORT_CODES = {"Finance & Insurance":"F","Healthcare & Pharma":"H","Consumer, Beauty & Retail":"C",
                "AI & Enterprise Tech":"A","Auto, Energy, Media & Other":"O"}
with (Path(__file__).parent / "research/wnba-2026-expansion.tsv").open(encoding="utf-8") as f:
    REVIEWED = {r["deal_id"]: REPORT_CODES[r["report_category"]] for r in csv.DictReader(f, delimiter="\t")}

def industry(row):
    return REVIEWED.get(row["deal_id"], CAT_TO_IND.get(row["category"], "O"))

def sponsor_label(brand):
    if brand.startswith("Chase ("): return "Chase"
    if brand.startswith("Lilly ("): return "Lilly"
    if brand == "CVS Pharmacy": return "CVS Health"
    return brand

def league_bucket(edge):
    group = edge["property_group"]
    return "WNBA" if group in ("WNBA league", "WNBA teams") else group
