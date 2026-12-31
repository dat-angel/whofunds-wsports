#!/usr/bin/env python3
"""Refresh verified expansion logo links and render the review evidence table."""
import csv
import json
import pathlib
import re
from collections import Counter

HERE = pathlib.Path(__file__).resolve().parent
RESEARCH = HERE / "research"
with (RESEARCH / "wnba-2026-expansion.tsv").open(encoding="utf-8", newline="") as f:
    deals = list(csv.DictReader(f, delimiter="\t"))
with (RESEARCH / "wnba-2026-logos.tsv").open(encoding="utf-8", newline="") as f:
    logos = {r["brand"]: r for r in csv.DictReader(f, delimiter="\t")}

# Existing asset pair remains the source for the original non-expansion items.
assets_path = HERE / "assets.csv"
with assets_path.open(encoding="utf-8", newline="") as f:
    reader = csv.DictReader(f)
    columns = reader.fieldnames
    assets = [r for r in reader if not r["id"].startswith("logo-sponsor-expansion-2026-")]
for brand, item in logos.items():
    if not item["verification"].startswith("Direct "):
        continue
    slug = re.sub(r"[^a-z0-9]+", "-", brand.lower()).strip("-")
    assets.append(dict(zip(columns, [
        "logo-sponsor-expansion-2026-" + slug, brand + " logo", "sponsor logo",
        item["source_page"], item["image_url"], brand, "2026-12-30", item["official"],
    ])))
with assets_path.open("w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=columns)
    w.writeheader()
    w.writerows(assets)
(HERE / "assets.json").write_text(json.dumps(assets, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def esc(s):
    return s.replace("|", "\\|")

# The user's five research categories are kept here; the existing deals schema
# retains its finer-grained industries for backwards-compatible site filters.
out = [
    "# 2026 WNBA sponsor expansion", "",
    "Checked December 30, 2026. This is a source-checked 2026-season sample, not an exhaustive census or evidence of renewal in 2027. The 59-deal original eight-team sample is unchanged.", "",
    "The four thin teams have 23 additional sponsors: Phoenix (5), Seattle (6), Toronto (6), and Los Angeles (6). Their nine already-logged entries were independently verified and reconciled because none had reached the public dataset. The three other missing teams were reconciled from the previously logged names, with one independently confirmed substitute.", "",
    "| Team | Added to public dataset |", "|---|---:|",
]
for team, n in Counter(r["team"] for r in deals).items():
    out.append(f"| {team} | {n} |")
out += ["", "## Deal evidence", "", "| Team | Sponsor name | Category | Deal role | Source URL | Announcement date | Direct logo |", "|---|---|---|---|---|---|---|"]
for r in deals:
    l = logos.get(r["brand"])
    logo = "[Direct asset](" + l["image_url"] + ")" if l and l["verification"].startswith("Direct ") else ("See logo notes" if l else "Not audited in this pass")
    out.append("| " + " | ".join(esc(v) for v in [r["team"], r["brand"], r["report_category"], r["role"], "[Source](" + r["source_url"] + ")", r["announcement"], logo]) + " |")
out += ["", "## Logo provenance", "", "Only links are stored, not image files. A direct file fetch verifies format, not license or exact seasonal artwork. Commons marks and older/global variants are identified; source-page-only or mismatched assets are not added as verified logos. PNG files labeled alpha have an alpha channel or transparency chunk. Existing logged Chicago, Connecticut and Portland brands were reconciled for deal status, not exhaustively logo-audited.", "", "| Sponsor | Official/Commons source | Direct file | Verification / caveat |", "|---|---|---|---|"]
for brand, l in logos.items():
    direct = f"[Asset]({l['image_url']})" if l["image_url"] else "Not verified"
    out.append("| " + " | ".join(esc(v) for v in [brand, "[Source](" + l["source_page"] + ")", direct, l["verification"] + ". " + l["notes"]]) + " |")
out += [
    "", "## Exclusions and scope", "",
    "- Chicago State Farm: 2025 community court work and an undated foundation page, but no distinct 2026 activation or term verified; not counted.",
    "- Connecticut New England Ford: original published agreement was for 2025; no 2026 continuation verified. The team's September 25, 2026 release supports Yale New Haven Health as a separate verified activation.",
    "- League-only WNBA Changemakers, standalone arena naming, facilities vendors without confirmed sponsor rights, and 2027-only activations excluded. Mortgage Matchup has a separate team-specific mortgage title alongside its arena and league rights; no arena price is attributed to the team deal.",
    "- No new contract value is reported for the team-specific rows. Dates distinguish original announcements from dated confirmations, and unknown dates stay unstated.",
    "", "Machine-readable sources: [deal evidence](wnba-2026-expansion.tsv) and [logo evidence](wnba-2026-logos.tsv). The public dataset uses stable IDs WF-082 to WF-130.", "",
]
(RESEARCH / "wnba-2026-expansion.md").write_text("\n".join(out), encoding="utf-8")
print(f"{len(deals)} deal evidence rows; {len(assets)} total asset links")
