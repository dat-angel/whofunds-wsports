# Cross-league network links (supplement to `deals.csv`)

`network_links.csv` holds sponsor-to-property edges that are **not** generated from `deals.csv` rows, or that need an explicit network-only property name (for example `WNBA league` or `NWSL`).

## Columns

| Column | Meaning |
|---|---|
| `link_id` | Stable ID: `NL-001`, `NL-002`, and so on |
| `sponsor` | Brand name as shown in the network |
| `property` | League, team, or property node label |
| `property_group` | Filter group: `WNBA league`, `WNBA teams`, `Unrivaled`, `NWSL`, `NCAA women's basketball`, `WSL`, `AUSL`, `LOVB` |
| `industry` | `F`, `H`, `C`, `A`, or `O` (see visualizations page legend) |
| `role` | What the sponsor gets |
| `source_name` | Publisher of the source |
| `source_url` | Public URL (required) |
| `as_of` | Date checked or announced, `YYYY-MM-DD` |
| `disclosure_label` | `disclosed`, `reported`, or `estimate` |
| `link_kind` | `sponsor` or `facility` (facility = practice naming, dashed edge) |
| `notes` | Optional context |

## How edges are built

`build_network.py` merges:

1. **From `deals.csv`**: WNBA team sponsorship deals (eight teams), Unrivaled league partners (`WF-001` to `WF-018`), and the active WSL title row (`WF-081`) mapped to property `WSL`.
2. **From `network_links.csv`**: WNBA league-level partners, cross-league links (NWSL, NCAA, AUSL, LOVB), and the Los Angeles Sparks jersey patch for Albert (outside the eight-team tracker set).

Team deals and league deals stay separate nodes. Shared-with-NBA deals stay on the WNBA team row only; nothing is attributed to an NBA sister team.