#!/usr/bin/env python3
"""Build index.html (v3) from page_template.html (the previous page) and deals.csv.

The design stays the same. This script swaps in the v3 data, updates the counts so the
page reports the current deal and market benchmark counts, and adds the extra filters, download buttons,
archive links and "Flag an update" links. Run build_deals.py first.
"""
import csv, json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
SRC_HTML = HERE / "page_template.html"
OUT_HTML = HERE / "index.html"
rows = list(csv.DictReader(open(HERE / "deals.csv", encoding="utf-8", newline="")))

BUCKETS = {
    "Financial Services": "Financial Services & Insurance", "Insurance": "Financial Services & Insurance",
    "Healthcare": "Healthcare & Pharma", "Sports Nutrition": "Healthcare & Pharma",
    "AI & Enterprise Tech": "Tech & AI", "Consumer Technology": "Tech & AI",
    "Apparel & Retail": "Apparel & Footwear", "Apparel & Footwear": "Apparel & Footwear",
    "Recovery Footwear": "Apparel & Footwear", "Sporting Goods": "Apparel & Footwear",
    "Beverage": "Food & Beverage", "Food & Snacks": "Food & Beverage", "Spirits": "Food & Beverage",
    "Grocery & Retail": "Food & Beverage", "Media & Streaming": "Media & Telecom",
    "Telecom & Media": "Media & Telecom", "Broadcast / Media": "Media & Telecom",
    "Beauty": "Beauty & Wellness", "Fitness": "Beauty & Wellness",
    "Memorabilia": "Collectibles & Memorabilia", "Trading Cards & Collectibles": "Collectibles & Memorabilia",
    "Automotive": "Auto & Mobility", "Airline": "Auto & Mobility",
}
OTHER = "Other Partners"

def pgroup(r):
    if r["row_type"] == "benchmark":
        return "Market benchmark"
    pt = r["property_type"]
    if pt.startswith("Team Sponsorship"):
        return "Team sponsorship"
    return pt

slim = []
for r in rows:
    slim.append({
        "id": r["deal_id"], "rtype": r["row_type"], "brand": r["brand_partner"], "cat": r["category"],
        "bucket": BUCKETS.get(r["category"], OTHER), "ptype": r["property_type"], "pgroup": pgroup(r),
        "league": r["league_or_property"], "team": r["team_or_athletes"], "place": r["placement_or_rights"],
        "total": r["total_value_usd"], "annual": r["annual_value_usd"], "stated": r["value_as_stated"],
        "basis": r["value_basis"], "src": r["source_name"], "srctype": r["source_type"], "url": r["source_url"],
        "archive": r["archive_url"], "verified": r["last_verified"], "status": r["status"],
    })

html = SRC_HTML.read_text(encoding="utf-8")

def rep(old, new, count=1):
    global html
    n = html.count(old)
    if n != count:
        raise SystemExit(f"build_page.py: expected {count} match(es), found {n}: {old[:90]!r}")
    html = html.replace(old, new)

WHY = """
<div class="wrap">
<section class="why" id="why-open-source" aria-labelledby="why-open-source-title">
  <h2 id="why-open-source-title">Why I open sourced the tracker</h2>
  <div class="why-row">
    <p>The big reports give you totals, and those are estimates. I wanted you to be able to open the list, see the source for each deal, and <a href="https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml" target="_blank" rel="noopener">tell me what I missed</a>.</p>
    <a class="btn mint" href="https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml" target="_blank" rel="noopener">Submit a Deal ↗</a>
  </div>
</section>
</div>
"""
rep("</header>\n\n<main class=\"wrap\">", "</header>\n" + WHY + "\n<main class=\"wrap\">")

# ---------- embedded data ----------
m = re.search(r'const DEALS = JSON\.parse\((".*?")\);\n', html, re.S)
if not m:
    raise SystemExit("build_page.py: DEALS block not found")
payload = json.dumps(json.dumps(slim, ensure_ascii=False, separators=(",", ":")), ensure_ascii=False)
html = html[:m.start()] + "const DEALS = JSON.parse(" + payload + ");\n" + html[m.end():]

# ---------- CSS additions ----------
CSS = '''
/* ---------- v3: coverage note, filters, downloads, benchmark rows, row links ---------- */
/* ---------- v3: why I open sourced the tracker ---------- */
.why{margin:6px 0 24px;padding:16px 20px 16px 22px;background:var(--mint-soft);border:1.5px solid var(--mint-line);border-left:6px solid var(--mint);border-radius:14px;box-shadow:4px 4px 0 rgba(0,40,130,.08)}
.why h2{margin:0 0 6px;font-size:19px;line-height:1.25;color:var(--navy);letter-spacing:-.01em}
.why-row{display:flex;align-items:center;justify-content:space-between;gap:14px 22px;flex-wrap:wrap}
.why p{margin:0;font-size:16px;line-height:1.5;color:var(--ink);max-width:760px}
.why p a{font-weight:700}
.why .btn{flex:none}
@media (max-width: 640px){ .why{margin:4px 0 18px;padding:13px 14px 14px 16px} .why h2{font-size:17.5px} .why p{font-size:15px} }
/* ---------- v3: pound amounts shown short, with the detail beneath ---------- */
.val .amt.amt-short{white-space:normal;overflow-wrap:anywhere}
.val .amt-detail{display:block;font-size:12px;font-weight:600;color:var(--ink);line-height:1.3;max-width:100%;overflow-wrap:anywhere}
td .val .amt-detail{max-width:190px}
.dcard .val .amt-detail{text-align:right}
.coverage{padding:12px 16px;border-bottom:1px solid var(--line);font-size:13.5px;line-height:1.5;color:var(--ink);background:var(--white)}
.coverage b{color:var(--navy)}
.filters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;padding:0 16px 12px}
.fsel{display:flex;flex-direction:column;gap:3px;min-width:0}
.fsel span{font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:600}
.fsel select{width:100%;max-width:none;height:38px;font-size:13px}
.resetf{align-self:end;height:38px;border:0;background:transparent;color:var(--navy);font:700 12.5px var(--sans);text-decoration:underline;cursor:pointer;padding:0 4px;justify-self:start}
.dl{display:inline-flex;gap:6px}
@media (min-width: 641px){ .repo-bar{flex-wrap:wrap} .repo-left{flex:1 1 100%} .repo-right{flex:1 1 100%;flex-wrap:wrap} }
.dl + .dl{margin-left:4px;padding-left:10px;border-left:1.5px solid rgba(91,103,121,.25)}
.dl .btn{padding:7px 11px}
.rowlinks{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:5px;font-size:11.5px}
.rowlinks a{color:var(--muted);font-weight:600;text-decoration:underline;text-decoration-color:rgba(91,103,121,.4);text-underline-offset:2px}
.rowlinks a:hover{color:var(--navy)}
.bm-tag{display:inline-block;font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--navy);background:#fff;border:1.5px dashed var(--navy);border-radius:6px;padding:1px 6px;margin-top:4px}
tbody tr.benchmark td{background:repeating-linear-gradient(135deg,#F4F7FA 0 10px,#EDF1F6 10px 20px)}
tbody tr.benchmark td:first-child{box-shadow:inset 4px 0 0 var(--navy)}
.dcard.benchmark{background:repeating-linear-gradient(135deg,#F4F7FA 0 10px,#EDF1F6 10px 20px);border:1.5px dashed var(--navy)}
.bm-note{display:block;font-size:11.5px;color:var(--muted);margin-top:4px;line-height:1.35}
@media (max-width: 900px){ .filters{grid-template-columns:repeat(2,minmax(0,1fr))} }
@media (max-width: 640px){
  .coverage{padding:10px 12px;font-size:13px}
  .filters{padding:0 12px 10px;gap:8px}
  .repo-right{grid-template-columns:1fr 1fr}
  .repo-right .dl{display:contents}
  .dl + .dl{margin-left:0;padding-left:0;border-left:0}
}
'''
rep("</style>", CSS + "</style>")

# ---------- repo bar: downloads beside Submit a deal ----------
rep('''        <a class="btn mint" href="https://github.com/dat-angel/whofunds-wsports/issues/new/choose" target="_blank" rel="noopener">Submit a Deal ↗</a>
      </div>''',
'''        <a class="btn mint" href="https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml" target="_blank" rel="noopener">Submit a Deal ↗</a>
        <span class="dl">
          <a class="btn ghost" href="deals.csv" download>Download CSV</a>
          <a class="btn ghost" href="deals.json" download>Download JSON</a>
        </span>
        <span class="dl" aria-label="Facts downloads">
          <a class="btn ghost" href="facts.csv" download>Facts CSV</a>
          <a class="btn ghost" href="facts.json" download>Facts JSON</a>
        </span>
        <span class="dl" aria-label="Asset reference downloads">
          <a class="btn ghost" href="assets.csv" download>Assets CSV</a>
          <a class="btn ghost" href="assets.json" download>Assets JSON</a>
        </span>
      </div>
    </div>

    <p class="coverage" id="coverage"></p>''')
rep('<p class="coverage" id="coverage"></p>\n    </div>\n', '<p class="coverage" id="coverage"></p>\n')
rep('<a href="https://github.com/dat-angel/whofunds-wsports/issues/new/choose" target="_blank" rel="noopener">Submit it.</a>',
    '<a href="https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml" target="_blank" rel="noopener">Submit it.</a>')

# ---------- filters ----------
rep('''    <div class="pills" id="pills" role="group" aria-label="Quick filters"></div>''',
'''    <div class="filters" role="group" aria-label="Filters">
      <label class="fsel"><span>League or property</span><select class="catsel" id="fLeague"></select></label>
      <label class="fsel"><span>Team</span><select class="catsel" id="fTeam"></select></label>
      <label class="fsel"><span>Category</span><select class="catsel" id="fBucket"></select></label>
      <label class="fsel"><span>Value label</span><select class="catsel" id="fBasis"></select></label>
      <label class="fsel"><span>Property type</span><select class="catsel" id="fPtype"></select></label>
      <button type="button" class="resetf" id="resetF">Reset filters</button>
    </div>
    <div class="pills" id="pills" role="group" aria-label="Quick filters"></div>''')

# ---------- JS: value helpers ----------
rep('''  return v.replace(/\\s*\\(.*\\)\\s*$/, "").replace(" reported", " (reported)");
}''', '''  return v;
}''')

rep('''function valueHTML(d){
  const k = basisKind(d);
  if (k === "private") return '<div class="val"><span class="badge private">Undisclosed</span></div>';
  const badge = k === "disclosed" ? '<span class="badge disclosed">Disclosed</span>' : '<span class="badge estimate">Estimate · not primary</span>';
  const note = valueNote(d);
  return '<div class="val"><span class="amt">' + esc(money(d.value)) + '</span>' + badge + (note ? '<span class="per">' + esc(note) + '</span>' : '') + '</div>';
}''',
'''const isBench = (d) => d.rtype === "benchmark";
function amountText(d){
  // USD figures are shown as published. Figures published in another currency are
  // shown in the source wording (value_as_stated); nothing is converted.
  if (d.total) return money(d.total);
  if (d.annual && !d.total) return money(d.annual);
  return d.stated || "";
}
const AMOUNT_PARTS = {
  // [short amount, detail beneath]. Together they carry the full value_as_stated wording.
  "WF-080": ["more than £30 million", "over 2022-2025 (GBP)"],
  "WF-081": ["£45m, reported", "in the region of £15m a year (GBP)"],
};
function amountParts(d){
  return AMOUNT_PARTS[d.id] || null;
}
function valueHTML(d){
  const k = basisKind(d);
  if (k === "private") return '<div class="val"><span class="badge private">Undisclosed</span></div>';
  const badge = k === "disclosed" ? '<span class="badge disclosed">Disclosed</span>' : '<span class="badge estimate">Estimate · not primary</span>';
  const note = valueNote(d);
  const parts = amountParts(d);
  if (parts){
    // Short amount on top, the rest of the source wording beneath it. Nothing is dropped.
    return '<div class="val"><span class="amt amt-short" title="' + esc(d.stated) + '">' + esc(parts[0]) + '</span>' +
      '<span class="amt-detail">' + esc(parts[1]) + '</span>' + badge + '</div>';
  }
  const amt = amountText(d);
  const long = amt.length > 16;
  return '<div class="val"><span class="amt"' + (long ? ' style="white-space:normal;font-size:13.5px"' : '') + ' title="' + esc(d.stated) + '">' + esc(amt) + '</span>' + badge + (note ? '<span class="per">' + esc(note) + '</span>' : '') + '</div>';
}''')

rep('''function srcHTML(d){
  return '<a href="' + esc(d.url) + '" target="_blank" rel="noopener"><span>' + esc(d.src) + '</span>' + EXT + '</a>';
}''',
'''const REPO_ISSUES = "https://github.com/dat-angel/whofunds-wsports/issues/new";
function flagURL(d){
  return REPO_ISSUES + "?template=flag-an-update.yml&title=" + encodeURIComponent("Update: " + d.id + " ") + "&deal_id=" + encodeURIComponent(d.id);
}
function srcHTML(d){
  let s = '<a href="' + esc(d.url) + '" target="_blank" rel="noopener"><span>' + esc(d.src) + '</span>' + EXT + '</a>';
  s += '<span class="rowlinks">';
  if (d.archive) s += '<a href="' + esc(d.archive) + '" target="_blank" rel="noopener" title="Saved copy on the Wayback Machine">Archived copy</a>';
  s += '<a href="' + esc(flagURL(d)) + '" target="_blank" rel="noopener" title="Open a GitHub issue for ' + esc(d.id) + '">Flag an update</a></span>';
  return s;
}
function benchTag(d){
  return isBench(d) ? '<span class="bm-tag">Market benchmark</span><span class="bm-note">Not a single deal. Left out of deal counts and category shares.</span>' : '';
}''')

# ---------- JS: stats ----------
old_stats_start = html.index("/* ---------- stats ---------- */")
old_stats_end = html.index("/* ---------- filters ---------- */")
html = html[:old_stats_start] + '''/* ---------- stats ---------- */
const DEAL_ROWS = DEALS.filter((d) => !isBench(d));
const BENCH_ROWS = DEALS.filter(isBench);
const N = DEAL_ROWS.length;          // deals only
const NB = BENCH_ROWS.length;        // market benchmarks
const count = (fn) => DEAL_ROWS.filter(fn).length;
const nLeague = (l) => count((d) => leagueShort(d) === l);
const nDisclosed = count((d) => basisKind(d) === "disclosed");
const nEstimate = count((d) => basisKind(d) === "estimate");
const nPrivate = count((d) => basisKind(d) === "private");
const nNumber = nDisclosed + nEstimate;
const leagues = [...new Set(DEAL_ROWS.map(leagueShort))];
const wnbaTeams = [...new Set(DEAL_ROWS.filter((d) => leagueShort(d) === "WNBA" && d.pgroup.startsWith("Team")).map((d) => d.team))];

$("#stats").innerHTML =
  '<div class="statpills">' +
  '<span class="stat mint"><b>' + N + '</b> deals</span>' +
  '<span class="stat"><b>' + NB + '</b> market benchmark</span>' +
  '<span class="stat"><b>' + leagues.length + '</b> leagues</span>' +
  '<span class="stat"><b>' + nDisclosed + '</b> primary disclosed</span>' +
  '<span class="stat"><b>' + nEstimate + '</b> third-party estimate</span>' +
  '<span class="stat"><b>' + nPrivate + '</b> undisclosed</span>' +
  '</div><div class="statnote"><svg width="34" height="16" viewBox="0 0 34 16" aria-hidden="true"><path d="M2 3c8 9 18 11 28 6" fill="none" stroke="#002882" stroke-width="1.6" stroke-linecap="round"/><path d="m25 6 5.5 3-4 4" fill="none" stroke="#002882" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Most checks stay private. We track them anyway.</div>';

$("#coverage").innerHTML = '<b>Starter set: ' + N + ' deals and ' + NB + ' market benchmark.</b> Coverage: ' +
  nLeague("WNBA") + ' WNBA deals (' + (nLeague("WNBA") - count((d) => d.ptype === "League Media Rights")) + ' team deals across ' +
  wnbaTeams.length + ' teams, plus the league media rights deal), ' +
  nLeague("Unrivaled") + ' Unrivaled league partner deals, and ' + nLeague("WSL") +
  ' Women\\'s Super League title sponsorship rows. The benchmark is SponsorUnited\\'s estimate of team sponsorship spending across all WNBA teams in 2026. It is not a single deal, so it is left out of deal counts and category shares. Starter sample checked Dec 19 to 20; expansion checked Dec 30, 2026.';

''' + html[old_stats_end:]

# ---------- JS: filters ----------
fs = html.index("/* ---------- filters ---------- */")
fe = html.index("function render(){")
html = html[:fs] + '''/* ---------- filters ---------- */
const state = {q:"", league:"all", team:"all", numbered:false, bucket:"all", basis:"all", pgroup:"all", expanded:false, hl:null};
const buckets = {};
DEAL_ROWS.forEach((d) => { buckets[d.bucket] = (buckets[d.bucket] || 0) + 1; });
const bucketList = Object.entries(buckets).sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const countBy = (list, fn) => { const m = {}; list.forEach((d) => { const k = fn(d); m[k] = (m[k] || 0) + 1; }); return m; };
function fillSelect(sel, allLabel, entries){
  const cur = sel.value;
  sel.innerHTML = '<option value="all">' + esc(allLabel) + '</option>' +
    entries.map(([v, label, n]) => '<option value="' + esc(v) + '">' + esc(label) + ' (' + n + ')</option>').join("");
  if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
}
const LEAGUE_LABEL = {"WNBA":"WNBA", "Unrivaled":"Unrivaled", "WSL":"Women's Super League"};
function setupFilters(){
  const lc = countBy(DEAL_ROWS, leagueShort);
  fillSelect($("#fLeague"), "All leagues and properties", leagues.map((l) => [l, LEAGUE_LABEL[l] || l, lc[l]]));
  const pool = state.league === "all" ? DEALS : DEALS.filter((d) => leagueShort(d) === state.league);
  const tc = countBy(pool, (d) => d.team);
  fillSelect($("#fTeam"), "All teams", Object.keys(tc).sort().map((t) => [t, teamShort(t), tc[t]]));
  if (state.team !== "all" && !(state.team in tc)) state.team = "all";
  $("#fTeam").value = state.team;
  const allBuckets = countBy(DEALS, (d) => d.bucket);
  fillSelect($("#fBucket"), "All categories", bucketList.map(([b]) => [b, b, buckets[b]]).concat(
    Object.keys(allBuckets).filter((b) => !(b in buckets)).map((b) => [b, b + " (benchmark only)", 0])));
  const basisC = countBy(DEAL_ROWS, (d) => d.basis);
  fillSelect($("#fBasis"), "All value labels", ["Primary disclosed", "Third-party estimate (not primary)", "Undisclosed"].map((b) => [b, b, basisC[b] || 0]));
  const pc = countBy(DEALS, (d) => d.pgroup);
  const order = ["Team sponsorship", "Team Media / Broadcast", "Leaguewide", "League Uniform", "League Media Rights", "Title Sponsorship", "Market benchmark"];
  const plabel = {"Team Media / Broadcast":"Team media / broadcast", "Leaguewide":"Leaguewide partner", "League Uniform":"League uniform", "League Media Rights":"League media rights", "Title Sponsorship":"Title sponsorship"};
  fillSelect($("#fPtype"), "All property types", order.filter((p) => p in pc).concat(Object.keys(pc).filter((p) => !order.includes(p))).map((p) => [p, plabel[p] || p, pc[p]]));
}
$("#cat").style.display = "none";  // replaced by the Category filter above

const PILLS = [
  {id:"all", label:"All rows", n:DEALS.length},
  {id:"WNBA", label:"WNBA", n:DEALS.filter((d) => leagueShort(d) === "WNBA").length},
  {id:"Unrivaled", label:"Unrivaled", n:nLeague("Unrivaled")},
  {id:"WSL", label:"WSL", n:nLeague("WSL")},
  {id:"numbered", label:"Only deals with a number", n:nNumber},
];
function renderPills(){
  $("#pills").innerHTML = PILLS.map((p) => {
    const on = p.id === "numbered" ? state.numbered : (p.id === "all" ? (state.league === "all" && !state.numbered) : state.league === p.id);
    return '<button type="button" class="pill" data-pill="' + p.id + '" aria-pressed="' + on + '">' + p.label + '<span class="n">(' + p.n + ')</span></button>';
  }).join("");
}

/* Default display order: the rows with a public number first (primary disclosed,
   then third-party estimates), then WNBA front-of-jersey deals, then everything else
   in deals.csv order. deals.csv itself stays unchanged. */
const basisRank = (d) => ({disclosed: 0, estimate: 1, private: 2})[basisKind(d)];
function defaultRank(d){
  if (basisKind(d) !== "private") return basisRank(d);
  if (leagueShort(d) === "WNBA" && spotOf(d).label === "front of jersey") return 3;
  return 4;
}
const DEFAULT_ORDER = DEALS.map((d, i) => [d, i])
  .sort((a, b) => defaultRank(a[0]) - defaultRank(b[0]) || basisRank(a[0]) - basisRank(b[0]) || a[1] - b[1])
  .map(([d]) => d);

function filtered(){
  const q = state.q.trim().toLowerCase();
  return DEFAULT_ORDER.filter((d) => {
    if (state.league !== "all" && leagueShort(d) !== state.league) return false;
    if (state.team !== "all" && d.team !== state.team) return false;
    if (state.numbered && (basisKind(d) === "private" || isBench(d))) return false;
    if (state.bucket !== "all" && d.bucket !== state.bucket) return false;
    if (state.basis !== "all" && d.basis !== state.basis) return false;
    if (state.pgroup !== "all" && d.pgroup !== state.pgroup) return false;
    if (q){
      const hay = [d.id, d.brand, d.team, d.league, leagueShort(d), d.place, d.cat, d.bucket, d.src, d.pgroup, spotOf(d).label].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

''' + html[fe:]

# ---------- JS: render rows ----------
rep('''    '<tr data-id="' + d.id + '"' + (state.hl === d.id ? ' class="hl"' : '') + '>' +
    '<td><span class="brand">' + esc(d.brand) + '<span class="sub">' + esc(d.id) + '</span></span></td>' +''',
'''    '<tr data-id="' + d.id + '"' + ((state.hl === d.id ? ' class="hl' + (isBench(d) ? ' benchmark' : '') + '"' : (isBench(d) ? ' class="benchmark"' : ''))) + '>' +
    '<td><span class="brand">' + esc(d.brand) + '<span class="sub">' + esc(d.id) + '</span>' + (isBench(d) ? '<span class="bm-tag">Market benchmark</span>' : '') + '</span></td>' +''')
rep('''    '<article class="dcard' + (state.hl === d.id ? ' hl' : '') + '" data-id="' + d.id + '">' +
    '<div class="r1"><span class="brand">' + esc(d.brand) + '<span class="sub">' + esc(d.id) + ' · ' + esc(leagueShort(d)) + '</span></span><div class="valbox">' + valueHTML(d) + '</div></div>' +''',
'''    '<article class="dcard' + (state.hl === d.id ? ' hl' : '') + (isBench(d) ? ' benchmark' : '') + '" data-id="' + d.id + '">' +
    '<div class="r1"><span class="brand">' + esc(d.brand) + '<span class="sub">' + esc(d.id) + ' · ' + esc(leagueShort(d)) + '</span>' + benchTag(d) + '</span><div class="valbox">' + valueHTML(d) + '</div></div>' +''')

rep('''  renderPills();
  const list = filtered();''', '''  renderPills();
  setupFilters();
  const list = filtered();
  const listDeals = list.filter((d) => !isBench(d)).length;
  const listBench = list.length - listDeals;
  const rowsTxt = listDeals + (listDeals === 1 ? ' deal' : ' deals') + (listBench ? ' + ' + listBench + ' market benchmark' : '');''')
rep("""more.innerHTML = '<span class="count">Showing ' + show.length + ' of ' + list.length + (list.length !== N ? ' matching' : '') + ' deals</span>' +
      '<button type="button" class="btn navy" id="toggleAll">' + (state.expanded ? 'Show first ' + PAGE + ' only' : 'Show all ' + list.length + ' deals') + '</button>';""",
"""more.innerHTML = '<span class="count">Showing ' + show.length + ' of ' + list.length + ' rows: ' + rowsTxt + '</span>' +
      '<button type="button" class="btn navy" id="toggleAll">' + (state.expanded ? 'Show first ' + PAGE + ' only' : 'Show all ' + list.length + ' rows') + '</button>';""")
rep("""more.innerHTML = '<span class="count">Showing ' + list.length + ' of ' + list.length + (list.length !== N ? ' matching' : '') + ' deals</span>';""",
"""more.innerHTML = '<span class="count">Showing ' + list.length + ' of ' + list.length + ' rows: ' + rowsTxt + '</span>';""")

# ---------- JS: events ----------
rep('''  else if (id === "all"){ state.league = "all"; state.numbered = false; state.bucket = "all"; state.q = ""; $("#q").value = ""; $("#cat").value = "all"; }
  else state.league = (state.league === id) ? "all" : id;''',
'''  else if (id === "all"){ resetAll(); return; }
  else { state.league = (state.league === id) ? "all" : id; $("#fLeague").value = state.league; }''')
rep('''$("#cat").addEventListener("change", (e) => { state.bucket = e.target.value; state.hl = null; render(); });''',
'''$("#cat").addEventListener("change", (e) => { state.bucket = e.target.value; state.hl = null; render(); });
function resetAll(){
  Object.assign(state, {q:"", league:"all", team:"all", numbered:false, bucket:"all", basis:"all", pgroup:"all", expanded:false, hl:null});
  $("#q").value = ""; $("#callout").classList.remove("on");
  ["#fLeague", "#fTeam", "#fBucket", "#fBasis", "#fPtype"].forEach((s) => { $(s).value = "all"; });
  render();
}
$("#fLeague").addEventListener("change", (e) => { state.league = e.target.value; state.hl = null; render(); });
$("#fTeam").addEventListener("change", (e) => { state.team = e.target.value; state.hl = null; render(); });
$("#fBucket").addEventListener("change", (e) => { state.bucket = e.target.value; state.hl = null; render(); });
$("#fBasis").addEventListener("change", (e) => { state.basis = e.target.value; state.hl = null; render(); });
$("#fPtype").addEventListener("change", (e) => { state.pgroup = e.target.value; state.hl = null; render(); });
$("#resetF").addEventListener("click", resetAll);''')

# ---------- waffle ----------
rep('''  const sorted = [...DEALS].sort((a,b) => order[basisKind(a)] - order[basisKind(b)]);
  const cols = 9, step = 29, r = 11, off = 14;''',
'''  const sorted = [...DEAL_ROWS].sort((a,b) => order[basisKind(a)] - order[basisKind(b)]);
  const cols = 10, step = 26, r = 10, off = 13;''')
rep('''  $("#waffle").innerHTML = s;''',
'''  BENCH_ROWS.forEach((d, j) => {
    const i = sorted.length + j;
    const cx = off + (i % cols) * step + 8, cy = off + Math.floor(i / cols) * step;
    s += '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + (2 * r) + '" height="' + (2 * r) + '" rx="3" fill="#ffffff" stroke="#002882" stroke-width="2" stroke-dasharray="3 2"><title>' + esc(d.brand + " · market benchmark, not a deal") + '</title></rect>';
  });
  $("#waffle").innerHTML = s;''')
rep('''    '<div class="bigstat">' + pct + '%<span class="of"> private</span><small>' + nPrivate + ' of ' + N + ' deals have no public price</small></div>' +''',
'''    '<div class="bigstat">' + pct + '%<span class="of"> private</span><small>' + nPrivate + ' of ' + N + ' deals have no public price</small></div>' +''')
rep('''    '<li><span class="sw" style="background:#DCE3EF;border-color:#B9C5DA"></span><b>' + nPrivate + '</b> Undisclosed</li>' +
    '</ul>';''',
'''    '<li><span class="sw" style="background:#DCE3EF;border-color:#B9C5DA"></span><b>' + nPrivate + '</b> Undisclosed</li>' +
    '<li><span class="sw" style="background:#fff;border:2px dashed #002882;border-radius:3px"></span><b>' + NB + '</b> Market benchmark (not a deal, not counted above)</li>' +
    '</ul>';''')
rep("""$("#gapNote").innerHTML = 'Each dot is one deal in <b>deals.csv</b>.""",
    """$("#gapNote").innerHTML = 'Each dot is one of the <b>' + N + ' deals</b> in <b>deals.csv</b>. The dashed square is the market benchmark.""")

# ---------- category note ----------
rep("""account for <b>' + sum3 + '</b> of ' + N + ' deals, nearly half the tracker.';""",
    """account for <b>' + sum3 + '</b> of ' + N + ' deals' + (sum3 * 2 === N ? ', half the deals.' : '.');""")
rep("""  const go = (el) => { state.bucket = el.dataset.bucket; $("#cat").value = state.bucket;""",
    """  const go = (el) => { state.bucket = el.dataset.bucket; $("#fBucket").value = state.bucket;""")

rep("""$("#numbersSrc").innerHTML = N + ' rows · deals.csv<br>checked Dec 19 to 20, 2026';""",
    """$("#numbersSrc").innerHTML = N + ' deals + ' + NB + ' market benchmark · deals.csv<br>checked Dec 19 to 30, 2026';""")

OUT_HTML.write_text(html, encoding="utf-8")
print("wrote", OUT_HTML, "| rows", len(slim), "| deals", sum(s["rtype"] == "deal" for s in slim), "| benchmark", sum(s["rtype"] == "benchmark" for s in slim))
