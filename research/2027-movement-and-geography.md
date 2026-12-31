# Who Funds | 2027 sponsor movement and market geography

Version 1.0, Dec 30, 2026 (Pacific). Selected next research lanes: sponsor movement and local-vs-national geography. The 2026 tracker and approved social graphics remain unchanged.

## Data

- `2027-sponsor-baseline.csv`: a frozen watchlist of all 106 sponsorship rows from the 2026 sample (15 teams). Excludes 2 Atlanta broadcast rows. Baseline ID points to `deals.csv`. Term fields are what the original source reported, not 2027 verification. Of 106: 4 reported end years include 2027, 1 stated 10-year term starting in 2019 spans 2027, 1 reported 12-month agreement overlaps 2027 without covering the full season, 4 state a 2026 boundary outside the relocation, 5 Connecticut rows require transfer verification (one of those also has a 2026 boundary), and 91 have no confirmed 2027 status based on baseline term alone.
- `2027-sponsor-movement.csv`: 29 reviewed evidence records, not 29 new sponsorship agreements. 2 new team sponsorships; 2 media/marketing evidence records; 5 previously contracted carryovers; 5 activation launches/expansions; 7 specifically announced 2027 activations; 6 schedule release presentations (these were presented in 2026 or undated, not proof of 2027 contractual coverage); 1 franchise relocation; 1 term boundary. No confirmed exits, replacements or newly signed renewals established by this pass. The release date is distinct from activation dates. Use `WFM-` stable identifiers, add rather than overwrite historical events, and always connect to a baseline deal ID when possible.
- `2026-sponsor-geography.csv`: 28 selected 2026 deal rows, at least one per team. 78 of the 106 rows remain unclassified. Each reviewed location has a source and separate team-rights/activation source; the classification is an analytical label, not a claim of scope or spending in a deal.
- `2027-sponsor-geography.csv`: 2 newly announced Houston deals, separate from the 2026 denominator. Join by movement ID, not old Connecticut sponsor ID.

## Two stories worth telling first

### A new city, new money? Follow the Comets' sponsors

Connecticut's franchise is relocating to Houston for 2027; the league still has 15 teams. [Official relocation](https://www.wnba.com/news/wnba-nba-approve-connecticut-sun-sale) and [2027 schedule](https://www.wnba.com/news/2027-schedule-release). The two newly announced *team* partners in this research are Frost Bank and Williams. KHOU/KTBU under TEGNA is a separate media/marketing deal, not another team sponsorship. Frost is a Texas regional bank based in San Antonio; Williams is Tulsa-headquartered with nationwide operations and a major Houston office. Their financial terms are undisclosed. Five historical Connecticut sample deals stay with the 2026 Connecticut record; no transfer, termination, or replacement is inferred.

**Social card:** map Uncasville to Houston, two confirmed new sponsor badges, three labels: new team deals / media agreement / prior sponsors not yet reverified. No arrows suggesting Frost replaces the Connecticut bank or that Williams replaces another named partner. The next four months can turn this into a dated movement series.

### Hometown sponsor does not mean local business

Instead of labeling all sponsors local/national from their logo, display two independent dimensions: documented location relation and business operating footprint. Seattle-based Starbucks is international; Seattle-area PEMCO is regional. Kaiser Permanente's Oakland HQ is in the Valkyries' home metro but outside the Portland Fire market, where it has care operations. Hyatt Regency Portland is a named local property within a wider hotel chain. Toronto's CIBC is headquartered in the home market while sponsoring a cross-country slate.

Of the **28 selected** geography records, 20 have a same-metro documented location; 12 of those 20 have national, international or multiregional operations. This is illustrative, not a random or complete census. Do not rank teams by hometown share or infer that national sponsors spend more. Report coverage (28/106, 15/15 teams with at least one example) alongside any pilot chart.

**Social card:** two-axis dot matrix, one labeled dot per selected team sponsorship. Horizontal: same metro, same state/region, outside market. Vertical: site-specific/regional, multiregion/national, international. Annotate four memorable examples; optionally build team-specific market cards without extrapolating missing classifications. Label city for the documented location only (a dual HQ is not two deals).

## Collection rules

- Location kinds: HQ, dual HQ, HQ state/region only, principal address, named site, campus, regional delivery system or flagship store. Do not treat campus, named site or flagship store as corporate HQ.
- Location relation: same metro = documented relevant location in team's 2026 home metropolitan market; same state/region = documented wider geography but not verified same metro; outside market = documented location elsewhere. A dual HQ has one same-metro location if stated; list both. For Connecticut, use Uncasville, not its occasional away-market home venues. Houston is a 2027 market, not another 2026 team.
- Footprint: local_site (named location, not entire corporate group); regional (documented regional operations or service territory); multi_region (multi-state/region without claim of nationwide reach); national (documented broad domestic service/network); international (cross-border operations). Unknown if not evidenced. If location sources and footprint sources differ, preserve both (the evidence note may contain a second URL). Footprint is not contract scope.
- Movement status: new_team_deal requires direct new deal announcement; renewal/extension requires explicit wording; replacement requires prior partner and evidence of transition; departure must be stated; contracted_carryover is not a new signing. Activation evidence is not a signed term; schedule presentation is even narrower. A name absent from a current website remains unknown. Media, arena and league arrangements have separate scope. Any value is undisclosed unless specifically stated by a source; no inference from donation pledges.
- Workflow: append a new dated record with exact evidence URL and verified date; compare against this immutable baseline and prior movement file before adding. The original 59 and expanded 108 historical samples are preserved. Only publish new count-based stories when the relevant denominator, scope, time window and fact/source chain are clear. Match evidence fields to the chart; label samples as samples.
- Review priorities: use team/brand releases and public partner pages for explicit 2027 changes; prioritize 5 old Sun participants and documented 2026 terms; then complete location/footprint evidence for the 78 unclassified 2026 rows before making team rankings. Use no absence-based departures. Capture local activation locations and event dates when official. A Dallas healthcare sponsor currently listed on the partner page is a lead, not a dated 2026 deal until independently verified.

## Suggested recurring format

Monthly "Who's in, who's out, who's moving?" only when meaningful changes are confirmed. Pair team city maps with the brand's *actual* footprint, and show what is still unknown. For the 2027 calendar, 25 home games per team are an independently announced schedule fact, not a proxy for sponsorship price. User-approved publishing cadence and social graphic review remain separate.
