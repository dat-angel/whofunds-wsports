# Who Funds Women's Sports? Open-Source Sponsor Tracker

An open, source-checked dataset of **commercial sponsorships and brand partnerships in women's sports**: who the brands are, what they sponsor, where they appear, and whether a deal value is public.

Positioning: tracking the money, brands, and fans funding the business of women's sports.

Live interactive view and weekly analysis: **[beatriz.page](https://beatriz.page)**

## Why I open sourced this

The big reports give you totals, and those are estimates. I wanted you to be able to open the list, see the source for each deal, and tell me what I missed.

[Tell me what I missed: submit a deal or a correction](https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml)

## What is in this starter set

This is an expanded, source-checked sample: **129 deals and 1 market benchmark** (130 rows in `deals.csv`). It covers all 15 franchises that played the 2026 WNBA season, with 5 to 11 sampled team-level deals each (including the original two Atlanta team broadcast deals). This is not a complete sponsor census.

| Slice | Deals |
|---|---|
| WNBA team deals across eight teams (Golden State Valkyries, Atlanta Dream, Las Vegas Aces, New York Liberty, Minnesota Lynx, Washington Mystics, Indiana Fever, Dallas Wings), checked Dec 19, 2026 | 59 |
| WNBA team deals across the other seven 2026 franchises, checked Dec 30, 2026 | 49 |
| WNBA league media rights deal | 1 |
| Unrivaled Season 3 league partners (partners page, checked Dec 20, 2026) | 18 |
| Women's Super League (WSL) title sponsorship rows (Barclays, 2022-2025 and 2025-2028) | 2 |
| **Total deals** | **129** |
| Market benchmark: SponsorUnited estimate of WNBA team sponsorship spending in 2026 (not a deal) | 1 row |

By value label, across the 129 deals:

| `value_basis` | Deals |
|---|---|
| `Primary disclosed` | 1 |
| `Third-party estimate (not primary)` | 4 |
| `Undisclosed` | 124 |

The benchmark row is also labeled `Third-party estimate (not primary)`. Houston and Cleveland did not play in the 2026 season and are outside this sample. The 2026 Connecticut Sun season is included; no rights are inferred for a subsequent season or relocation.

The original eight-team 59-deal sample remains unchanged; it is distinct from the expanded 108 team-level rows.

Not included on purpose: Spiideo (announced by Unrivaled on Dec 9, 2026 but not on the partners page as of Dec 20, 2026), standalone arena naming-rights deals, historic deals, and deals still marked "needs check" in the underlying audit.

## Files

| File | What it is |
|---|---|
| `deals.csv` | The dataset, one row per line. The source of truth. |
| `deals.json` | The same rows as JSON. Blank `total_value_usd`, `annual_value_usd`, `value_as_stated` and `archive_url` cells are `null`. |
| `index.html` | The interactive tracker page. It carries a copy of the data, with filters, search, and links to each source. |
| `build_deals.py` | Rebuilds `deals.csv` and `deals.json`. The previous 17-column release is stored inside the script; additions are read from the evidence manifest in `research/`. Archive links come from `archive_urls.json`. |
| `build_page.py` | Rebuilds `index.html` from `page_template.html` and `deals.csv`. |
| `page_template.html` | The page layout that `build_page.py` fills with the data. |
| `fetch_archives.py` | Looks up existing Wayback Machine snapshots for each `source_url` and saves them to `archive_urls.json`. Read-only: it never asks the Wayback Machine to save a page. |
| `archive_urls.json` | The lookup results: each `source_url` mapped to an existing snapshot, or blank when none was found. |
| `validate.py` | Checks the files. Exits with a nonzero code if anything fails. |
| `build_network.py` | Builds `data/network_edges.json` from `deals.csv` and `data/network_links.csv`. |
| `build_viz.py` | Builds `visualizations.html` from `visualizations_template.html` and the network data. |
| `visualizations.html` | Interactive d3 charts (network, industry mix, matrix). |
| `data/network_links.csv` | Cross-league and WNBA league links for the network (documented in `data/NETWORK_LINKS.md`). |
| `.github/ISSUE_TEMPLATE/` | Forms for submitting a deal and for flagging an update. |

## How deals are counted

These rules describe what the starter set actually does.

- **One row is one deal between one brand and one property.** A property is a league (Unrivaled), a team (for example the Indiana Fever), the league's media rights, or a league title sponsorship (the WSL).
- **A brand that sponsors more than one property gets one row per property.** GEICO has three rows (Unrivaled, Minnesota Lynx, Dallas Wings). Ally, Sephora, Harvey and Albert have two rows each. Barclays has three rows (New York Liberty, and two WSL terms).
- **Parent companies are not merged.** The brand is named as the source names it, with the parent in parentheses where the audit recorded it, for example `Chase (JPMorganChase)`, `Lilly (Eli Lilly)` and `Alipay+ (Ant International)`.
- **A deal shared with a sister team or a parent company is one row**, listed under the WNBA team, with the sharing noted in `property_type`. Examples: Wings Credit Union and U.S. Bank (Lynx and Timberwolves), Goldin (Mystics and Wizards), MatchWornShirt (Fever and Pacers), bet365 (Mystics, Wizards and Capitals via Monumental), and Google Gemini (Warriors, Valkyries and Chase Center).
- **Renewals and extensions.** Where a renewal is the current deal, the row points to the renewal or extension release and the notes give the earlier dates. Examples: Mount Sinai and Unrivaled (renewed Jan 12, 2026), Sephora and Unrivaled (extended Dec 14, 2026), Sprite and Unrivaled (extended Dec 4, 2026). The Barclays WSL deal is the exception: the completed 2022-2025 term (WF-080) and the 2025-2028 renewal (WF-081) are both kept, because both have published value information.
- **Status.** `Active` means the deal was current when checked for the relevant season. The Dec. 30 expansion includes documented 2026-season and one-event activations, not promises of renewal or continued rights in 2027. `Completed` is used for the finished Barclays 2022-2025 term.
- **Benchmarks are not deals.** A row with `row_type` = `benchmark` is a market-wide estimate, not a contract between one brand and one property. WF-079 (SponsorUnited's estimate for all WNBA teams in 2026) is the only benchmark. Benchmarks are left out of deal counts and category shares.
- **Not in this starter set:** individual athlete endorsement and NIL deals, league-level WNBA sponsors other than the media rights deal, standalone arena naming-rights deals, historic deals, and the Houston and Cleveland teams.
- **Checked dates.** The 59 WNBA team deals were checked on Dec 19, 2026. The other 22 original rows were checked on Dec 20, 2026. Another 49 WNBA team rows were checked on Dec 30, 2026. `last_verified` holds that date for each row.

## The columns

| Column | Meaning |
|---|---|
| `deal_id` | Stable ID, `WF-001`, `WF-002`, and so on. Never reuse an ID. |
| `row_type` | `deal` or `benchmark`. |
| `brand_partner` | Brand or rights holder paying for the deal. For the benchmark, a description of the estimate. |
| `category` | Brand's industry (for example Financial Services, Beauty, Healthcare). |
| `property_type` | Kind of deal, for example Team Sponsorship, Leaguewide, League Uniform, Title Sponsorship, League Media Rights, or League Benchmark (aggregate estimate). |
| `league_or_property` | League or property: WNBA, Unrivaled, or Women's Super League (WSL). |
| `team_or_athletes` | Team, clubs, or rights covered. |
| `placement_or_rights` | What the brand gets (for example "left shoulder (jersey patch)", "front of jersey", naming rights, official partner title). |
| `total_value_usd` | Total deal value in USD, as a plain number, only when published in USD. Blank otherwise. Never 0 for an unknown value. |
| `annual_value_usd` | Yearly or single-season value in USD, as a plain number, only when the source states it. Blank otherwise. |
| `value_as_stated` | The value as the source words it, including figures published in another currency (for example GBP). Blank when undisclosed. |
| `value_basis` | How the value is known. One of three labels, see below. Required on every row. |
| `deal_duration` | Term as stated by the source (Multi-year, Four years, Through 2028), or `Not stated`. |
| `start_year` / `end_year` | Years as stated by the source; `TBD` or `Not stated` when unknown. |
| `status` | `Active`, `Completed`, or `Replaced`. |
| `source_name` | Who published the source. |
| `source_type` | Kind of source: League or team release, Brand release, Partner page, Trade press, Research firm, Social media post, Venue release, or Other. |
| `source_url` | Public URL backing the row. Required. |
| `archive_url` | An existing Wayback Machine snapshot of `source_url`, so the row can still be checked if the page moves. Blank when no snapshot was found, or when the lookup could not be completed. A blank does not mean the source is wrong; use `source_url`. |
| `last_verified` | Date (YYYY-MM-DD) the row was last checked against its source. |
| `notes` | Context, caveats, secondary sources, and the wording behind any estimate. |

Values are never converted between currencies, averaged, reduced to a midpoint, or split across years. A figure published in GBP stays in GBP, in `value_as_stated`, and the USD columns stay blank.

## What the value labels mean

Every row carries one of three `value_basis` labels, so readers can tell what kind of number they are looking at:

| `value_basis` | Meaning | Example in this starter set |
|---|---|---|
| `Primary disclosed` | The league, team, or brand itself published the value. | Barclays, Dec 15, 2021: "more than £30 million" in women's and girls' football, 2022-2025 (WF-080). |
| `Third-party estimate (not primary)` | The number comes from a research firm's model or from media reporting that cites sources. It is **not** a contract disclosure. | WNBA media rights, about $2.2 billion over 11 years, reported by ESPN (WF-078). GlobalData 2025 season estimates for the Indiana Fever deals with Lilly ($5.68M a season) and Salesforce ($3.05M a season) (WF-063, WF-064). |
| `Undisclosed` | The deal is confirmed, but no value is public. The value columns are blank. | Almost every WNBA team deal and every Unrivaled partner deal. |

Rules for values:

1. Never enter a number without a public source that states it.
2. Never present a modeled estimate or a media report as a disclosed price. Label it `Third-party estimate (not primary)` and quote or describe the source's wording in `notes`.
3. Tiers such as "seven figures" or "multimillion-dollar" are not figures. Keep the row `Undisclosed` and mention the tier in `notes`.
4. Sponsorship prices for WNBA teams and Unrivaled partners are almost never published. `Undisclosed` is the honest default.
5. Leave value columns blank when no figure is published. Do not enter 0.

## Other public sources to cross-check

These are broad industry reports. **Neither one publishes a deal-by-deal list**, so they cannot confirm or replace individual rows. Use them only as market context.

- **SponsorUnited.** Modeled estimates, not primary disclosures.
  - WNBA sponsorship grew from $72.3 million in 2024 to $105 million in 2025: [Breakout Plays: the trends winning sports sponsorship in 2026, women's sports](https://www.sponsorunited.com/insights/breakout-plays-the-trends-winning-sports-sponsorship-in-2026-womens-sports)
  - Estimated WNBA team sponsorship spending of $136.1 million in 2026: [2026 WNBA & NWSL Sponsorship Intelligence Report](https://wnba-nwsl-2026-report.go.sponsorunited.com), with a [summary on sponsorunited.com](https://www.sponsorunited.com/insights/wnba-nwsl-sponsorship-intelligence-report-2026). The report page is the source for the benchmark row WF-079. The figure is a modeled estimate, not a disclosure, and it is not a deal.
- **Relo Metrics.** [2026 WNBA Regular Season Insights Report](https://insights.relometrics.com/2026-wnba-insights-report): over $608M in Sponsor Media Value for the 2026 regular season. Sponsor Media Value is an estimate of the media exposure sponsors received. It is **not money paid** for sponsorships, so do not add it to deal values or compare it with them.

## What else is in the kit

| File | What it is |
|---|---|
| `deals.csv` / `deals.json` | The sponsorship deals, one row per deal, each with its source link. |
| [2026 team expansion research](research/wnba-2026-expansion.md) | Source and announcement-date table, coverage reconciliation and logo links. |
| `facts.csv` / `facts.json` | 92 figures quoted from public sources, such as market totals, growth rates, league sponsor counts and forecasts. Each row is labeled by type (`reported`, `modeled estimate`, `forecast`, `survey`, `exposure value`) and marked `primary` yes or no, so estimates, forecasts and surveys from research firms and media are easy to tell apart from figures a league, team or brand stated itself. |
| `assets.csv` / `assets.json` | 76 references to team logos, sponsor logos, jerseys, jersey crops and facility photos, each with the public page and image link where it was found and whether that source is official. The list holds links only, not the images. |

Source links point to the publisher's own page or file. Some links can change or expire, so `last_verified` and `as_of` record when a row was last checked.

## Image rights

Logos, jerseys, photos and other images belong to their owners, such as the leagues, teams, brands and photographers. This project links to where each image is published and does not host or redistribute the images. Nothing in this repository grants a license to use any logo or photo. The CC BY 4.0 license below covers the data in this repository only.

## How to add a deal or flag an update

**Add a deal:** open a [Submit a deal](https://github.com/dat-angel/whofunds-wsports/issues/new?template=submit-a-deal.yml) issue, or open a pull request that adds a row to `deals.csv`.

**Flag an update:** each row on the tracker page has a "Flag an update" link that opens a [Flag an update](https://github.com/dat-angel/whofunds-wsports/issues/new?template=flag-an-update.yml) issue with the `deal_id` filled in.

Minimum evidence:

1. A public URL that can be checked: a league, team or brand announcement, a partner page, or a trade report. Not a generic homepage.
2. The announcement date, or the date you checked a partner page.
3. The brand and the property (league or team).
4. For a value, the exact quote or figure from the source, and whether the league, team or brand stated it (`Primary disclosed`) or a research firm or media report estimated it (`Third-party estimate (not primary)`).

After editing, run `python3 build_deals.py`, `python3 build_expansion_assets.py`, `python3 build_page.py` and `python3 validate.py`. To refresh archive links, run `python3 fetch_archives.py` first; it only reads the Wayback Machine's index of existing snapshots. Maintainers assign new IDs; never reuse an old one.

## Sponsorship visualizations

Open `visualizations.html` in a browser (or use the **Visualizations** link on `index.html`) for three d3 views:

1. **Node-link network** of sponsors, WNBA teams, and cross-league properties (data from `deals.csv` plus `data/network_links.csv`).
2. **Industry mix by team** (stacked bars for all 15 2026 WNBA teams, 108 sampled rows including two broadcast rows).
3. **Team by sponsor matrix** for the same team deals. Scroll horizontally on mobile.

The 2026 expanded social cut uses 108 sampled team-level rows (106 sponsorships and two Atlanta media rows). Nine of 96 distinct normalized sponsorship brands appear on multiple teams; Albert appears on three. Network counts include league and cross-league links, not broadcast rows. Category mapping lives in `viz_data.py`: consumer technology is consumer, education and professional services are Other except reviewed deal-specific overrides (e.g., BDO Canada is Finance); use the same mapping in network and mix. The original dated eight-team research remains unchanged.

Rebuild after data changes:

```bash
python3 build_network.py
python3 build_network_layout.py
python3 build_viz.py
python3 build_page.py   # only if the tracker page changed
python3 validate.py
```

**Social PNG exports** (1080×1350 and 1080×1080, with WHO FUNDS framing and `@beatrizdotpage`):

```bash
cd scripts
npm install
npx playwright install chromium
npm run export
```

Brand social slides (connectors, industry mix, repeat buyers, by the numbers, sources, closing) render to `exports/samples/social/` via the same `npm run export` command. Contact sheets: `npm run contact-sheet` (portrait) and `npm run contact-sheet -- 1080x1080` (square). The jersey carousel is separate; generic patch or badge wording does not prove location. The older generic exports directly in `exports/samples/` depict the historical eight-team view; use the current branded cards in `exports/samples/social/` for the expanded snapshot. Interactive page screenshots: `npm run screenshots` into `exports/samples/pr-screenshots/`.

**Approved social graphics (Dec 30, 2026):** Final Instagram-ready PNGs, an interactive logo network page, logo PNGs, and attribution notes live in `exports/social/approved-2026-12-30/`. Open `network.html` there locally (or follow **Network with logos** on `visualizations.html`). See `LOGOS.md` in that folder for sources and trademark notice.

## How to cite

Data is licensed under **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**: free to use, cite and remix with attribution. Third-party figures remain the estimates of their original publishers; cite them as labeled in `value_basis`.

Copy this citation:

```
Beatriz, "Who Funds Women's Sports? Open-Source Sponsor Tracker," beatriz.page, source-checked 2026 sample, checked Dec 19 to 30, 2026. https://github.com/dat-angel/whofunds-wsports (CC BY 4.0)
```

## Showing it on beatriz.page

The site can read the raw files directly:

```
https://raw.githubusercontent.com/dat-angel/whofunds-wsports/main/deals.csv
https://raw.githubusercontent.com/dat-angel/whofunds-wsports/main/deals.json
```
