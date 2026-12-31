#!/usr/bin/env python3
"""Validate the tracker files. Run from the repo folder:  python3 validate.py

Checks deals.csv and deals.json (schema, IDs, row types, amounts, value labels,
sources, dates, archive links, wording rules), plus facts.csv/json and
assets.csv/json (required fields, allowed types, unique ids, URL format, CSV and
JSON agreeing, no local paths, no image files) and that index.html and README.md
carry the data and the "why I open sourced" text. Prints one line per check and
exits with code 1 if any check fails.
"""
import csv, datetime, json, pathlib, re, sys
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
COLS = ("deal_id,row_type,brand_partner,category,property_type,league_or_property,team_or_athletes,"
        "placement_or_rights,total_value_usd,annual_value_usd,value_as_stated,value_basis,deal_duration,"
        "start_year,end_year,status,source_name,source_type,source_url,archive_url,last_verified,notes").split(",")
BASES = {"Primary disclosed", "Third-party estimate (not primary)", "Undisclosed"}
ROW_TYPES = {"deal", "benchmark"}
STATUSES = {"Active", "Completed", "Replaced"}
SOURCE_TYPES = {"League or team release", "Brand release", "Partner page", "Trade press",
                "Research firm", "Social media post", "Venue release", "Other"}
NUM = ("total_value_usd", "annual_value_usd")
NULLABLE = set(NUM) | {"value_as_stated", "archive_url"}
BENCHMARK_IDS = {"WF-079"}
WHY = ("The big reports give you totals, and those are estimates. I wanted you to be able to open "
       "the list, see the source for each deal, and tell me what I missed.")
SUBMIT = "issues/new?template=submit-a-deal.yml"

results = []
def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))

def read(name):
    p = HERE / name
    return p.read_text(encoding="utf-8") if p.exists() else None

raw = read("deals.csv")
if raw is None:
    print("FAIL deals.csv is missing"); sys.exit(1)
table = list(csv.reader(raw.splitlines(keepends=True)))
header, body = table[0], table[1:]
check("deals.csv has the 22 v3 columns in order", header == COLS, f"found {len(header)} columns")
check("every row has the same number of cells", all(len(r) == len(header) for r in body))
rows = list(csv.DictReader(raw.splitlines(keepends=True)))
if header != COLS:
    for n, ok, d in results: print(("PASS " if ok else "FAIL ") + n, d)
    sys.exit(1)

ids = [r["deal_id"] for r in rows]
dupes = [i for i, c in Counter(ids).items() if c > 1]
check("deal_id values are unique", not dupes, f"duplicates: {dupes}" if dupes else "")
check("deal_id values look like WF-001", all(re.fullmatch(r"WF-\d{3}", i) for i in ids))
check("row_type is deal or benchmark", all(r["row_type"] in ROW_TYPES for r in rows),
      str([r["deal_id"] for r in rows if r["row_type"] not in ROW_TYPES]))
bench = {r["deal_id"] for r in rows if r["row_type"] == "benchmark"}
check("benchmark rows are exactly " + ", ".join(sorted(BENCHMARK_IDS)), bench == BENCHMARK_IDS, str(sorted(bench)))
deals = [r for r in rows if r["row_type"] == "deal"]
with (HERE / "research" / "wnba-2026-expansion.tsv").open(encoding="utf-8", newline="") as expansion_file:
    expansion_count = len(list(csv.DictReader(expansion_file, delimiter="\t")))
check("80 original deals plus expansion and 1 benchmark", len(deals) == 80 + expansion_count and len(rows) - len(deals) == 1,
      f"{len(deals)} deals, {len(rows) - len(deals)} benchmark")

# Preserve the original eight-team sample; the expansion covers the other seven.
wnba = [r for r in deals if r["league_or_property"] == "WNBA" and r["property_type"].startswith("Team")]
coverage = Counter(r["team_or_athletes"] for r in wnba)
check("15 WNBA teams, each with 5 to 11 sampled deals",
      len(coverage) == 15 and all(5 <= n <= 11 for n in coverage.values()), str(dict(coverage)))
keys = [(r["team_or_athletes"], r["brand_partner"].casefold()) for r in wnba]
check("WNBA team and brand pairs are unique", len(keys) == len(set(keys)))

bad_num = [(r["deal_id"], c, r[c]) for r in rows for c in NUM if r[c] and not re.fullmatch(r"[1-9]\d*", r[c])]
check("amounts are plain positive whole USD numbers (never 0)", not bad_num, str(bad_num))
bad_basis = [(r["deal_id"], r["value_basis"]) for r in rows if r["value_basis"] not in BASES]
check("value_basis uses only the three allowed labels", not bad_basis, str(bad_basis))
bad_status = [(r["deal_id"], r["status"]) for r in rows if r["status"] not in STATUSES]
check("status uses only Active, Completed, Replaced", not bad_status, str(bad_status))
bad_st = [(r["deal_id"], r["source_type"]) for r in rows if r["source_type"] not in SOURCE_TYPES]
check("source_type uses only the allowed kinds", not bad_st, str(bad_st))

def has_amount(r):
    return any(r[c] for c in NUM) or bool(r["value_as_stated"])
undisclosed_with_value = [r["deal_id"] for r in rows if r["value_basis"] == "Undisclosed" and has_amount(r)]
check("Undisclosed rows have no amount", not undisclosed_with_value, str(undisclosed_with_value))
valued_without_amount = [r["deal_id"] for r in rows if r["value_basis"] != "Undisclosed" and not r["value_as_stated"]]
check("rows with a value label carry the value as stated", not valued_without_amount, str(valued_without_amount))

def digits_in(text):
    # numbers written in the text, with commas removed, so 5.68M matches 5680000 and 2.2 billion matches 2200000000
    out = set()
    for m in re.finditer(r"\d[\d,]*(?:\.\d+)?\s*(billion|million|m\b)?", text, re.I):
        num = float(m.group(0).split()[0].rstrip(",").replace(",", "").rstrip("bBmM") or 0)
        unit = (m.group(1) or "").lower()
        if unit == "billion": num *= 1e9
        elif unit in ("million", "m"): num *= 1e6
        out.add(int(round(num)))
    return out
unsupported = []
for r in rows:
    text = " ".join([r["value_as_stated"], r["notes"]])
    for c in NUM:
        if r[c] and r[c].isdigit() and int(r[c]) not in digits_in(text):
            unsupported.append((r["deal_id"], c, r[c]))
check("every USD amount appears in the row's stated value or notes", not unsupported, str(unsupported))
gbp_usd = [r["deal_id"] for r in rows if "GBP" in r["value_as_stated"] and any(r[c] for c in NUM)]
check("figures published in GBP are not converted into the USD columns", not gbp_usd, str(gbp_usd))

no_src = [r["deal_id"] for r in rows if not r["source_url"].startswith(("https://", "http://"))]
check("every row has a source link", not no_src, str(no_src))
check("every row names its source", all(r["source_name"].strip() for r in rows))
bad_arch = [(r["deal_id"], r["archive_url"]) for r in rows
            if r["archive_url"] and not re.fullmatch(r"https://web\.archive\.org/web/\d{14}/.+", r["archive_url"])]
check("archive links, when present, are Wayback Machine snapshot links", not bad_arch, str(bad_arch))

def valid_date(s):
    try:
        datetime.date.fromisoformat(s); return bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", s))
    except ValueError:
        return False
bad_dates = [(r["deal_id"], r["last_verified"]) for r in rows if not valid_date(r["last_verified"])]
check("last_verified is a valid YYYY-MM-DD date", not bad_dates, str(bad_dates))
def valid_year(s):
    return s in ("TBD", "Not stated") or bool(re.fullmatch(r"(19|20)\d{2}", s))
bad_years = [(r["deal_id"], r["start_year"], r["end_year"]) for r in rows
             if not (valid_year(r["start_year"]) and valid_year(r["end_year"]))]
check("start_year and end_year are years, TBD, or Not stated", not bad_years, str(bad_years))

# deals.json matches deals.csv
try:
    js = json.loads(read("deals.json") or "null")
except json.JSONDecodeError as e:
    js = None
check("deals.json is valid JSON", isinstance(js, list))
if isinstance(js, list):
    check("deals.json has the same rows and columns as deals.csv",
          len(js) == len(rows) and all(list(j.keys()) == COLS for j in js))
    diffs = []
    for c_row, j_row in zip(rows, js):
        for c in COLS:
            v = c_row[c]
            if c in NUM:
                exp = (int(v) if v.isdigit() else v) if v else None
            elif c in NULLABLE and v == "":
                exp = None
            else:
                exp = v
            if j_row.get(c) != exp:
                diffs.append((c_row["deal_id"], c, v, j_row.get(c)))
    check("deals.json values match deals.csv (blanks are null, amounts are numbers)", not diffs, str(diffs[:5]))

# benchmark stays out of counts
b79 = next((r for r in rows if r["deal_id"] == "WF-079"), None)
check("WF-079 is the SponsorUnited benchmark, labeled not primary",
      b79 is not None and b79["row_type"] == "benchmark" and b79["value_basis"] == "Third-party estimate (not primary)"
      and b79["annual_value_usd"] == "136100000")

# page and README
html = read("index.html") or ""
readme = read("README.md") or ""
m = re.search(r'const DEALS = JSON\.parse\((".*?")\);\n', html, re.S)
page_rows = json.loads(json.loads(m.group(1))) if m else []
check("index.html carries all rows from deals.csv", [p["id"] for p in page_rows] == ids)
mismatch = [p["id"] for p, r in zip(page_rows, rows)
            if p["archive"] != r["archive_url"] or p["url"] != r["source_url"] or p["rtype"] != r["row_type"]]
check("index.html source, archive and row type match deals.csv", not mismatch, str(mismatch))
check("index.html has the 'Why I open sourced the tracker' block with the exact text",
      "Why I open sourced the tracker" in html and WHY.split("tell me what I missed")[0] in html and WHY.split("tell me what I missed")[1] in html
      and re.search(r'<a href="[^"]*' + re.escape(SUBMIT) + r'"[^>]*>tell me what I missed</a>', html) is not None)
check("README.md has 'Why I open sourced this' with the exact text",
      "## Why I open sourced this" in readme and WHY in readme)


def is_under_node_modules(p: pathlib.Path) -> bool:
    return "node_modules" in p.parts


def is_under_exports(p: pathlib.Path) -> bool:
    try:
        p.relative_to(HERE / "exports")
    except ValueError:
        return False
    return True


# wording and privacy rules
files = [
    p
    for p in HERE.rglob("*")
    if p.is_file() and p.suffix in (".csv", ".json", ".md", ".html", ".py", ".yml") and not is_under_node_modules(p)
]
texts = {str(p.relative_to(HERE)): p.read_text(encoding="utf-8", errors="replace") for p in files}
dash = [f for f, t in texts.items() if "\u2014" in t or "\u2013" in t or "\u2012" in t]
check("no em or en dashes", not dash, str(dash))
banned = [f for f, t in texts.items() if re.search("the " + "receipts|proof " + "tax|playoff " + "8|abdo" + "men", t, re.I)]
check("no banned phrases", not banned, str(banned))
private = [f for f, t in texts.items() if re.search(r"/work" + "space|/home/" + "box|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][a-z]{2,}", t)]
check("no local paths or email addresses", not private, str(private))


# ---------- facts.csv / facts.json and assets.csv / assets.json ----------
FACT_COLS = ["id", "fact", "value", "unit", "period", "type", "source_name", "source_url", "primary", "as_of", "note"]
FACT_TYPES = {"reported", "modeled estimate", "forecast", "survey", "exposure value"}
ASSET_COLS = ["id", "subject", "type", "source page", "image URL", "owner", "captured date", "official yes/no"]
ASSET_TYPES = {"team logo", "sponsor logo", "jersey", "jersey crop", "facility", "giveaway photo"}
URL_RE = re.compile(r"https?://[^\s/$.?#].[^\s]*")
LOCAL_RE = re.compile(r"/work" + r"space|/home/" + r"box|file://|\.\./|publish-kit|asset-library|post-map|proposed-deals|check_posts|wf17|tracker:", re.I)
IMG_EXT = {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif", ".avif", ".tif", ".tiff", ".bmp", ".ico"}

def load_pair(name, cols, idcol):
    craw, jraw = read(name + ".csv"), read(name + ".json")
    check(f"{name}.csv and {name}.json exist", craw is not None and jraw is not None)
    if craw is None or jraw is None:
        return None
    table = list(csv.reader(craw.splitlines(keepends=True)))
    check(f"{name}.csv has the expected columns in order", table[0] == cols, f"found {table[0]}")
    check(f"{name}.csv rows all have {len(cols)} cells", all(len(x) == len(cols) for x in table[1:]))
    crows = list(csv.DictReader(craw.splitlines(keepends=True)))
    try:
        jrows = json.loads(jraw)
    except json.JSONDecodeError:
        jrows = None
    check(f"{name}.json is a JSON list", isinstance(jrows, list))
    if isinstance(jrows, list):
        check(f"{name}.json rows have the same columns in order", all(isinstance(j, dict) and list(j.keys()) == cols for j in jrows))
        same = len(jrows) == len(crows) and all(
            isinstance(j, dict) and all(str(j.get(c, "")) == c_row.get(c, "") for c in cols) for c_row, j in zip(crows, jrows))
        check(f"{name}.csv and {name}.json agree row for row", same, f"{len(crows)} csv rows, {len(jrows)} json rows")
    ids = [r.get(idcol, "") for r in crows]
    dup = sorted(i for i, n in Counter(ids).items() if n > 1)
    check(f"{name} ids are unique", not dup, str(dup))
    return crows

def is_url(v):
    return bool(URL_RE.fullmatch(v.strip()))

frows = load_pair("facts", FACT_COLS, "id")
if frows is not None:
    check("fact ids look like FCT-001", all(re.fullmatch(r"FCT-\d{3}", r["id"]) for r in frows),
          str([r["id"] for r in frows if not re.fullmatch(r"FCT-\d{3}", r["id"])]))
    req = ["id", "fact", "value", "unit", "period", "type", "source_name", "source_url", "primary", "as_of"]
    miss = [(r["id"], c) for r in frows for c in req if not r.get(c, "").strip()]
    check("every fact has all required fields", not miss, str(miss))
    bad = [(r["id"], r["type"]) for r in frows if r["type"] not in FACT_TYPES]
    check("fact type uses only reported, modeled estimate, forecast, survey, exposure value", not bad, str(bad))
    bad = [(r["id"], r["primary"]) for r in frows if r["primary"] not in ("yes", "no")]
    check("fact primary is yes or no", not bad, str(bad))
    bad = [(r["id"], r["source_url"]) for r in frows if not is_url(r["source_url"])]
    check("every fact has a source_url in URL form", not bad, str(bad))
    bad = [(r["id"], r["as_of"]) for r in frows if not re.fullmatch(r"\d{4}-\d{2}(-\d{2})?", r["as_of"])]
    check("fact as_of is YYYY-MM-DD or YYYY-MM", not bad, str(bad))
    d25 = [r["id"] for r in frows if "deloitte" in (r["source_name"] + r["fact"]).lower() and "broadcast" in r["fact"].lower()
           and (r["value"].strip().rstrip("%") == "25" or r["unit"].lower() == "percent")]
    check("no fact states Deloitte's broadcast share as a printed 25%", not d25, str(d25))

arows = load_pair("assets", ASSET_COLS, "id")
if arows is not None:
    slug = r"[a-z0-9]+(-[a-z0-9]+)*"
    check("asset ids are lowercase slugs", all(re.fullmatch(slug, r["id"]) for r in arows),
          str([r["id"] for r in arows if not re.fullmatch(slug, r["id"])]))
    miss = [(r["id"], c) for r in arows for c in ASSET_COLS if not r.get(c, "").strip()]
    check("every asset has all required fields", not miss, str(miss))
    bad = [(r["id"], r["type"]) for r in arows if r["type"] not in ASSET_TYPES]
    check("asset type uses only the allowed kinds", not bad, str(bad))
    bad = [(r["id"], r["official yes/no"]) for r in arows if r["official yes/no"] not in ("yes", "no")]
    check("asset official yes/no is yes or no", not bad, str(bad))
    bad = [(r["id"], c, r[c]) for r in arows for c in ("source page", "image URL")
           if r[c] != "source not recorded" and not is_url(r[c])]
    check("asset source page and image URL are URLs (or 'source not recorded')", not bad, str(bad))
    bad = [r["id"] for r in arows if r["source page"] == "source not recorded" and r["image URL"] == "source not recorded"]
    check("every asset has at least one recorded source link", not bad, str(bad))
    bad = [(r["id"], r["captured date"]) for r in arows
           if r["captured date"] != "source not recorded" and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", r["captured date"])]
    check("asset captured date is YYYY-MM-DD (or 'source not recorded')", not bad, str(bad))
    bad = [r["id"] for r in arows if "giveaway" in (r["id"] + r["type"]).lower() or "backup" in r["id"].lower()]
    check("no backup giveaway photos in the public asset list", not bad, str(bad))
    bad = [r["id"] for r in arows if re.search(r"slide|caption|our post|carousel|threads|bluesky|reel", " ".join(r.values()), re.I)]
    check("no notes about our posts in the public asset list", not bad, str(bad))

for name in ("facts.csv", "facts.json", "assets.csv", "assets.json"):
    t = read(name) or ""
    check(f"{name}: no local or private file paths", not LOCAL_RE.search(t),
          str(sorted(set(m.group(0) for m in LOCAL_RE.finditer(t)))))
    check(f"{name}: no em or en dashes", not re.search("[\u2012\u2013\u2014]", t))

imgs = [
    str(p.relative_to(HERE))
    for p in HERE.rglob("*")
    if p.is_file()
    and p.suffix.lower() in IMG_EXT
    and not is_under_exports(p)
    and not is_under_node_modules(p)
]
check("no image files in the public kit (except exports/samples)", not imgs, str(imgs))

# ---------- sponsorship visualizations / network data ----------
NL_COLS = (
    "link_id,sponsor,property,property_group,industry,role,source_name,source_url,"
    "as_of,disclosure_label,link_kind,notes"
).split(",")
NL_GROUPS = {
    "WNBA league",
    "WNBA teams",
    "Unrivaled",
    "NWSL",
    "NCAA women's basketball",
    "WSL",
    "AUSL",
    "LOVB",
}
NL_INDS = {"F", "H", "C", "A", "O"}
NL_LABELS = {"disclosed", "reported", "estimate"}
NL_KINDS = {"sponsor", "facility"}

nl_path = HERE / "data" / "network_links.csv"
nl_raw = nl_path.read_text(encoding="utf-8") if nl_path.exists() else None
check("data/network_links.csv exists", nl_raw is not None)
if nl_raw:
    nl_rows = list(csv.DictReader(nl_raw.splitlines()))
    check("network_links.csv header", list(csv.reader(nl_raw.splitlines()))[0] == NL_COLS)
    miss = [(r["link_id"], c) for r in nl_rows for c in NL_COLS[:10] if not r.get(c, "").strip()]
    check("network_links required fields (through disclosure_label)", not miss, str(miss[:5]))
    bad = [(r["link_id"], r["property_group"]) for r in nl_rows if r["property_group"] not in NL_GROUPS]
    check("network_links property_group values", not bad, str(bad))
    bad = [(r["link_id"], r["industry"]) for r in nl_rows if r["industry"] not in NL_INDS]
    check("network_links industry codes", not bad, str(bad))
    bad = [(r["link_id"], r["disclosure_label"]) for r in nl_rows if r["disclosure_label"] not in NL_LABELS]
    check("network_links disclosure_label", not bad, str(bad))
    bad = [(r["link_id"], r["link_kind"]) for r in nl_rows if r["link_kind"] not in NL_KINDS]
    check("network_links link_kind", not bad, str(bad))
    bad = [(r["link_id"], r["source_url"]) for r in nl_rows if not r["source_url"].startswith(("http://", "https://"))]
    check("network_links source_url", not bad, str(bad))
    bad = [(r["link_id"], r["as_of"]) for r in nl_rows if not valid_date(r["as_of"])]
    check("network_links as_of YYYY-MM-DD", not bad, str(bad))

edge_path = HERE / "data" / "network_edges.json"
try:
    net = json.loads(edge_path.read_text(encoding="utf-8")) if edge_path.exists() else None
except json.JSONDecodeError:
    net = None
check("data/network_edges.json exists and parses", isinstance(net, dict) and "edges" in net)
if isinstance(net, dict) and "edges" in net:
    bad = []
    for e in net["edges"]:
        if not e.get("source_url", "").startswith(("http://", "https://")):
            bad.append((e.get("id"), "url"))
        if not e.get("as_of_iso") or not valid_date(e["as_of_iso"]):
            bad.append((e.get("id"), "as_of_iso"))
        if not e.get("as_of"):
            bad.append((e.get("id"), "as_of"))
    check("network_edges every link has source and as-of", not bad, str(bad[:6]))

viz_html = read("visualizations.html") or ""
check("visualizations.html exists", bool(viz_html))
check("index.html links to visualizations.html", "visualizations.html" in html)
check("visualizations.html embeds WF_DATA", "const WF_DATA =" in viz_html and "network" in viz_html)

# Expanded visualization invariants
from build_viz import wnba_team_deals, export_stats
from viz_data import TEAM_ORDER
vd = wnba_team_deals()
check("viz all 15 teams and 108 rows", set(d["team"] for d in vd)==set(TEAM_ORDER) and len(vd)==108)
if net:
    st = export_stats(net, vd)
    check("viz 106 sponsorships plus two broadcast rows", st["wnbaSponsorshipOnlyCount"]==106 and len(st["broadcastDealIds"])==2)
    check("viz normalized repeat buyers", st["teamBrands"]==96 and len(st["repeatTeamBrands"])==9 and len(next(r["teams"] for r in st["repeatTeamBrands"] if r["brand"]=="Albert"))==3)
    check("viz only seven league/competition buckets", len(st["leaguesCovered"])==7)
    check("viz Albert Sparks edge is unique and tracker-sourced", [e["id"] for e in net["edges"] if e["sponsor"]=="Albert" and e["property"]=="Los Angeles Sparks"]==["WF-106"])
    layout=json.loads((HERE/"data/network_layouts.json").read_text())
    nodes={f"s:{e['sponsor']}" for e in net["edges"]}|{f"p:{e['property']}" for e in net["edges"]}
    check("viz all network nodes have positions in both all layouts", all(nodes==set(layout["layouts"][k]["pos"]) for k in ("mobileAll","desktopAll")))
    embedded=json.loads(re.search(r"const WF_DATA = (.*?);</script>",viz_html).group(1))
    check("viz generated data exactly matches current data and stats", embedded["wnbaDeals"]==vd and embedded["exportStats"]==st and embedded["network"]==net)
    check("viz reviewed Chicago and Toronto industry overrides", {d["brand"]:d["ind"] for d in vd if d["brand"] in ("StubHub","BDO Canada","Post University")}=={"StubHub":"C","BDO Canada":"F","Post University":"O"})

fails = 0
for n, ok, d in results:
    print(("PASS " if ok else "FAIL ") + n + (f"  [{d}]" if d and not ok else ""))
    fails += not ok
n_arch = sum(1 for r in rows if r["archive_url"])
print(f"info: {len(rows)} rows, {len(deals)} deals, {len(rows) - len(deals)} benchmark, "
      f"{n_arch} rows with an archive link, {len(set(r['source_url'] for r in rows))} unique source links")
print("RESULT: " + ("all checks passed" if not fails else f"{fails} check(s) failed"))
sys.exit(1 if fails else 0)
