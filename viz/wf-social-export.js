/**
 * Brand social slides (A-F). Rendered at fixed 1080px frames for Playwright export.
 * Query: ?slide=connectors|industry-mix|repeat-buyers|jersey|by-the-numbers|sources|closing&format=1080x1350|1080x1080
 */
const NAVY = "#002882";
const BG = "#E8EEFA";
const LINE = "#C9D5EE";
const MUTED = "#8B9BB5";
const DRAW = "#D9603A";
const WHITE = "#FFFFFF";
const FADE = 0.32;

const MARGIN = 72;
const LABEL = 30;
const MONO = 22;
const HEADLINE = 44;

const TEAM_ORDER = [
  "Golden State Valkyries",
  "Atlanta Dream",
  "Las Vegas Aces",
  "New York Liberty",
  "Minnesota Lynx",
  "Washington Mystics",
  "Indiana Fever",
  "Dallas Wings",
];

const MIX_COL = {
  F: "#002882",
  H: "#4FA3D1",
  C: "#E9C46A",
  A: "#C9941A",
  O: "#64748B",
};
const INDS = ["F", "H", "C", "A", "O"];

const LEAGUE_LABEL = {
  WNBA: "WNBA",
  Unrivaled: "Unrivaled",
  NWSL: "NWSL",
  "NCAA women's basketball": "NCAA WBB",
  WSL: "WSL",
  AUSL: "AUSL",
  LOVB: "LOVB",
};

const { network, wnbaDeals, exportStats } = WF_DATA;

function params() {
  return new URLSearchParams(location.search);
}

function frame() {
  const fmt = params().get("format") || "1080x1350";
  const square = fmt === "1080x1080";
  return { w: 1080, h: square ? 1080 : 1350, square };
}

function leagueBucket(property) {
  if (TEAM_ORDER.includes(property) || property === "WNBA league" || property === "Los Angeles Sparks") return "WNBA";
  const map = {
    Unrivaled: "Unrivaled",
    NWSL: "NWSL",
    "NCAA women's basketball": "NCAA women's basketball",
    WSL: "WSL",
    "Athletes Unlimited Softball League": "AUSL",
    "League One Volleyball": "LOVB",
  };
  return map[property] || property;
}

function connectorData() {
  const by = new Map();
  network.edges.forEach((e) => {
    const lg = leagueBucket(e.property);
    if (!by.has(e.sponsor)) by.set(e.sponsor, new Set());
    by.get(e.sponsor).add(lg);
  });
  const brands = [...by.entries()]
    .filter(([, ls]) => ls.size >= 2)
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
    .slice(0, 8);
  const leagues = [...new Set(brands.flatMap(([, ls]) => [...ls]))].sort();
  return { brands, leagues, by };
}

function valkyriesTeam() {
  return "Golden State Valkyries";
}

function handDrawnCircle(svg, cx, cy, rx, ry) {
  svg
    .append("path")
    .attr(
      "d",
      `M ${cx - rx * 0.12} ${cy - ry}
       C ${cx + rx * 1.2} ${cy - ry * 1.05}, ${cx + rx * 1.15} ${cy + ry * 1.02}, ${cx} ${cy + ry}
       C ${cx - rx * 1.15} ${cy + ry * 1.05}, ${cx - rx * 1.1} ${cy - ry * 0.9}, ${cx - rx * 0.1} ${cy - ry * 0.95}`
    )
    .attr("fill", "none")
    .attr("stroke", DRAW)
    .attr("stroke-width", 2.5)
    .attr("stroke-linecap", "round");
}

function slideShell(headline, footerText, drawChart) {
  const { w, h, square } = frame();
  document.documentElement.style.cssText = `width:${w}px;height:${h}px;margin:0;background:${BG}`;
  document.body.style.cssText = `width:${w}px;height:${h}px;margin:0;overflow:hidden;background:${BG};color:${NAVY};font-family:Inter,system-ui,sans-serif`;
  const root = d3.select("body").html("");
  const pad = MARGIN;
  const inner = root
    .append("div")
    .style("width", `${w}px`)
    .style("height", `${h}px`)
    .style("padding", `${pad}px`)
    .style("box-sizing", "border-box")
    .style("display", "flex")
    .style("flex-direction", "column");

  const brand = inner.append("div").style("font-family", "IBM Plex Mono, monospace").style("font-size", "22px");
  brand.html(`<span style="font-weight:700;margin-right:10px">b.</span><span style="letter-spacing:0.14em;font-weight:600">WHO FUNDS</span>`);

  inner
    .append("h1")
    .style("margin", square ? "20px 0 16px" : "26px 0 20px")
    .style("font-size", square ? `${HEADLINE - 6}px` : `${HEADLINE}px`)
    .style("line-height", 1.12)
    .style("font-weight", 700)
    .style("max-width", `${w - pad * 2}px`)
    .text(headline);

  const card = inner
    .append("div")
    .style("flex", "1")
    .style("background", WHITE)
    .style("border", `1px solid ${LINE}`)
    .style("border-radius", "18px")
    .style("padding", square ? "20px 24px" : "28px 32px")
    .style("min-height", square ? "520px" : "720px")
    .style("position", "relative");

  drawChart(card);

  const foot = inner.append("div").style("margin-top", square ? "14px" : "18px").style("font-family", "IBM Plex Mono, monospace").style("font-size", `${MONO}px`).style("line-height", 1.45).style("color", MUTED);
  foot.text(footerText);
  foot.append("div").style("margin-top", "8px").style("font-weight", 600).style("color", NAVY).text("@beatrizdotpage");
}

function renderConnectors(card) {
  const { brands, leagues } = connectorData();
  const { w, h, square } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const chartH = (square ? 520 : 720) - 40;
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const leftX = chartW * 0.28;
  const rightX = chartW * 0.72;
  const top = 24;
  const rowH = Math.min(72, (chartH - top - 24) / Math.max(brands.length, 1));
  const brandY = (i) => top + i * rowH + rowH / 2;
  const leagueY = (i) => top + i * ((chartH - top - 24) / Math.max(leagues.length, 1)) + ((chartH - top - 24) / Math.max(leagues.length, 1)) / 2;

  brands.forEach(([name], i) => {
    const y = brandY(i);
    svg
      .append("text")
      .attr("x", leftX - 16)
      .attr("y", y + 10)
      .attr("text-anchor", "end")
      .attr("fill", NAVY)
      .attr("font-size", LABEL)
      .attr("font-weight", 700)
      .text(name.length > 18 ? name.slice(0, 16) + "…" : name);
    svg.append("circle").attr("cx", leftX).attr("cy", y).attr("r", 8).attr("fill", NAVY);
  });

  leagues.forEach((lg, i) => {
    const y = leagueY(i);
    const label = LEAGUE_LABEL[lg] || lg;
    svg
      .append("text")
      .attr("x", rightX + 16)
      .attr("y", y + 10)
      .attr("text-anchor", "start")
      .attr("fill", MUTED)
      .attr("font-size", LABEL - 4)
      .attr("font-weight", 600)
      .text(label);
    svg.append("rect").attr("x", rightX - 8).attr("y", y - 8).attr("width", 16).attr("height", 16).attr("rx", 3).attr("fill", WHITE).attr("stroke", MUTED).attr("stroke-width", 2);
  });

  const by = connectorData().by;
  brands.forEach(([name], bi) => {
    const y1 = brandY(bi);
    const lset = by.get(name);
    leagues.forEach((lg, li) => {
      if (!lset.has(lg)) return;
      const y2 = leagueY(li);
      const mx = (leftX + rightX) / 2;
      svg
        .append("line")
        .attr("x1", leftX + 10)
        .attr("y1", y1)
        .attr("x2", rightX - 12)
        .attr("y2", y2)
        .attr("stroke", NAVY)
        .attr("stroke-width", 2)
        .attr("opacity", 0.55);
    });
  });
}

function renderIndustryMix(card) {
  const { w, square } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const chartH = (square ? 520 : 720) - 40;
  const teams = [...TEAM_ORDER].sort(
    (a, b) => wnbaDeals.filter((d) => d.team === b).length - wnbaDeals.filter((d) => d.team === a).length
  );
  const max = d3.max(teams, (t) => wnbaDeals.filter((d) => d.team === t).length) || 1;
  const highlight = valkyriesTeam();
  const rowH = Math.min(58, (chartH - 20) / teams.length);
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const g = svg.append("g").attr("transform", "translate(200,10)");
  const barW = chartW - 220;
  const aiCount = wnbaDeals.filter((d) => d.team === highlight && d.ind === "A").length;
  const totalVal = wnbaDeals.filter((d) => d.team === highlight).length;

  teams.forEach((team, i) => {
    const deals = wnbaDeals.filter((d) => d.team === team);
    const y = i * rowH;
    const isHi = team === highlight;
    if (isHi) {
      g.append("rect")
        .attr("x", -12)
        .attr("y", y - 6)
        .attr("width", barW + 60)
        .attr("height", rowH - 4)
        .attr("rx", 10)
        .attr("fill", BG)
        .attr("stroke", NAVY)
        .attr("stroke-width", 2);
    }
    g.append("text")
      .attr("x", -16)
      .attr("y", y + 34)
      .attr("text-anchor", "end")
      .attr("font-size", LABEL - 2)
      .attr("font-weight", isHi ? 700 : 500)
      .attr("fill", NAVY)
      .attr("opacity", isHi ? 1 : FADE)
      .text(team.replace("Golden State ", "G.S. "));

    const x = d3.scaleLinear().domain([0, max]).range([0, barW]);
    let x0 = 0;
    INDS.forEach((k) => {
      const n = deals.filter((d) => d.ind === k).length;
      if (!n) return;
      const bw = x(n);
      g.append("rect")
        .attr("x", x0)
        .attr("y", y + 8)
        .attr("width", bw)
        .attr("height", rowH - 20)
        .attr("fill", MIX_COL[k])
        .attr("opacity", isHi ? 1 : FADE);
      x0 += bw;
    });
    g.append("text")
      .attr("x", barW + 12)
      .attr("y", y + 34)
      .attr("font-family", "IBM Plex Mono, monospace")
      .attr("font-size", LABEL - 4)
      .attr("opacity", isHi ? 1 : FADE)
      .text(deals.length);
  });

  const hiRow = teams.indexOf(highlight);
  const noteY = hiRow * rowH + rowH / 2 + 12;
  handDrawnCircle(svg, 48, 10 + noteY - 10, 42, 22);
  svg
    .append("text")
    .attr("x", 98)
    .attr("y", 10 + noteY)
    .attr("font-size", MONO)
    .attr("font-weight", 600)
    .attr("fill", DRAW)
    .text(`${aiCount} of ${totalVal} sponsors are AI and enterprise tech`);
}

function renderRepeatBuyers(card) {
  const { w, square } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const chartH = (square ? 520 : 720) - 40;
  const rows = [
    {
      brand: "Albert",
      teams: ["Atlanta Dream", "Dallas Wings"],
      extra: "Los Angeles Sparks (sourced network link, Dream release Apr 8, 2026)",
    },
    { brand: "GEICO", teams: ["Minnesota Lynx", "Dallas Wings"], extra: null },
    { brand: "Harvey", teams: ["Golden State Valkyries", "New York Liberty"], extra: null },
  ];
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const rowH = square ? 120 : 150;
  rows.forEach((row, i) => {
    const y = 40 + i * rowH;
    svg
      .append("text")
      .attr("x", 0)
      .attr("y", y)
      .attr("font-size", 36)
      .attr("font-weight", 700)
      .text(row.brand);
    row.teams.forEach((t, j) => {
      const tx = 0 + j * 320;
      svg
        .append("rect")
        .attr("x", tx)
        .attr("y", y + 20)
        .attr("width", 300)
        .attr("height", 52)
        .attr("rx", 10)
        .attr("fill", NAVY);
      svg
        .append("text")
        .attr("x", tx + 16)
        .attr("y", y + 54)
        .attr("fill", WHITE)
        .attr("font-size", MONO)
        .attr("font-weight", 600)
        .text(t);
    });
    if (row.extra) {
      svg
        .append("text")
        .attr("x", 0)
        .attr("y", y + 92)
        .attr("font-size", MONO - 2)
        .attr("fill", MUTED)
        .text(row.extra);
    }
  });
  handDrawnCircle(svg, chartW - 80, chartH - 60, 55, 40);
}

function jerseySlot(place) {
  const p = place.toLowerCase();
  if (/\bfront\b/.test(p) && !/\bshoulder\b/.test(p)) return "front";
  if (/\bshoulder\b/.test(p) || /\bpatch\b/.test(p) || /\bbadge\b/.test(p)) return "shoulder";
  return null;
}

function renderJersey(card) {
  const { w, square } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const chartH = (square ? 520 : 720) - 40;
  const slots = { front: [], shoulder: [] };
  wnbaDeals.forEach((d) => {
    const s = jerseySlot(d.place);
    if (!s) return;
    slots[s].push({ team: d.team, brand: d.brand, ind: d.ind });
  });
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const cx = chartW / 2;
  const cy = chartH / 2 - 20;
  svg
    .append("path")
    .attr(
      "d",
      `M ${cx} ${cy - 160} L ${cx + 110} ${cy - 120} L ${cx + 95} ${cy + 140} L ${cx - 95} ${cy + 140} L ${cx - 110} ${cy - 120} Z`
    )
    .attr("fill", WHITE)
    .attr("stroke", NAVY)
    .attr("stroke-width", 3);
  svg
    .append("ellipse")
    .attr("cx", cx)
    .attr("cy", cy - 70)
    .attr("rx", 38)
    .attr("ry", 28)
    .attr("fill", BG)
    .attr("stroke", NAVY)
    .attr("stroke-width", 2);
  const label = (x, y, title, lines, color) => {
    svg.append("text").attr("x", x).attr("y", y).attr("font-size", LABEL).attr("font-weight", 700).text(title);
    lines.slice(0, 3).forEach((ln, i) => {
      svg
        .append("text")
        .attr("x", x)
        .attr("y", y + 36 + i * 32)
        .attr("font-size", MONO)
        .attr("fill", color)
        .text(ln);
    });
  };
  const frontEx = slots.front
    .filter((d) => d.ind === "H")
    .slice(0, 3)
    .map((d) => `${d.brand} · ${d.team.replace(" Golden State", "").slice(0, 12)}`);
  const shEx = slots.shoulder
    .filter((d) => d.ind === "F")
    .slice(0, 3)
    .map((d) => `${d.brand} · ${d.team.replace(" Golden State", "").slice(0, 12)}`);
  label(24, 60, "Front (healthcare)", frontEx, MIX_COL.H);
  label(chartW - 320, 60, "Shoulder (finance)", shEx, MIX_COL.F);
  svg
    .append("text")
    .attr("x", cx)
    .attr("y", cy + 200)
    .attr("text-anchor", "middle")
    .attr("font-size", MONO)
    .attr("fill", MUTED)
    .text("Placements from deals.csv, eight WNBA teams");
  handDrawnCircle(svg, cx + 130, cy - 30, 50, 36);
}

function renderByTheNumbers(card) {
  const st = exportStats;
  const cells = [
    { n: String(st.wnbaTeamDeals), l: "WNBA team deals", d: "Eight teams, WF-019 to WF-077 (includes two broadcast partners)" },
    { n: String(st.sourcedNetworkLinks), l: "Sourced cross-league links", d: "deals.csv plus network_links.csv" },
    { n: String(st.brandsTwoPlusProperties), l: "Brands on 2+ properties", d: "Network default view" },
    { n: String(st.leaguesCovered.length), l: "Leagues in network", d: st.leaguesCovered.join(", ") },
  ];
  const { w, square } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const chartH = (square ? 520 : 720) - 40;
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const cw = (chartW - 24) / 2;
  const ch = (chartH - 24) / 2;
  cells.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col * (cw + 24);
    const y = row * (ch + 24);
    svg
      .append("rect")
      .attr("x", x)
      .attr("y", y)
      .attr("width", cw)
      .attr("height", ch)
      .attr("rx", 14)
      .attr("fill", BG)
      .attr("stroke", LINE);
    svg
      .append("text")
      .attr("x", x + cw / 2)
      .attr("y", y + ch / 2 - 10)
      .attr("text-anchor", "middle")
      .attr("font-size", 56)
      .attr("font-weight", 800)
      .text(c.n);
    svg
      .append("text")
      .attr("x", x + cw / 2)
      .attr("y", y + ch / 2 + 32)
      .attr("text-anchor", "middle")
      .attr("font-size", LABEL - 2)
      .attr("font-weight", 700)
      .text(c.l);
    svg
      .append("text")
      .attr("x", x + cw / 2)
      .attr("y", y + ch / 2 + 62)
      .attr("text-anchor", "middle")
      .attr("font-size", MONO - 2)
      .attr("fill", MUTED)
      .text(c.d.length > 42 ? c.d.slice(0, 40) + "…" : c.d);
  });
}

function renderSources(card) {
  const { w } = frame();
  const chartW = w - MARGIN * 2 - 64;
  const accent = card.append("svg").attr("width", chartW).attr("height", 90);
  handDrawnCircle(accent, 88, 48, 42, 30);
  const lines = [
    "Open source tracker: github.com/dat-angel/whofunds-wsports",
    "59 WNBA team rows on eight teams (WF-019 to WF-077): 57 sponsorship placements plus WF-034 and WF-037 broadcast partners.",
    "Cross-league links in data/network_links.csv with source URL and as-of on every row.",
    "Deal counts and network links only. Undisclosed prices stay in the dataset, not on these slides.",
    "Checked Dec 19 to 20, 2026 unless noted on the row.",
  ];
  const div = card
    .append("div")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", `${MONO}px`)
    .style("line-height", 1.55)
    .style("color", NAVY)
    .style("max-width", `${chartW}px`);
  lines.forEach((ln) => div.append("p").style("margin", "0 0 18px").text(ln));
}

function renderClosing(card) {
  const div = card
    .append("div")
    .style("display", "flex")
    .style("flex-direction", "column")
    .style("justify-content", "center")
    .style("height", "100%")
    .style("padding", "0 12px");
  div.append("p").style("font-size", "40px").style("font-weight", 700).style("margin", "0 0 24px").text("Tell me what I missed.");
  div
    .append("p")
    .style("font-size", `${MONO}px`)
    .style("font-family", "IBM Plex Mono, monospace")
    .style("margin", "0 0 12px")
    .text("beatriz.page · github.com/dat-angel/whofunds-wsports");
  div.append("p").style("font-size", `${MONO}px`).style("font-family", "IBM Plex Mono, monospace").style("color", MUTED).text("Who Funds Women's Sports? CC BY 4.0 data kit.");
  const { w, square } = frame();
  const svg = card.append("svg").attr("width", w - MARGIN * 2 - 64).attr("height", 100);
  handDrawnCircle(svg, 120, 55, 48, 32);
}

const SLIDES = {
  connectors: {
    headline: "Most brands stick with one corner of women's sports. A few connect the leagues.",
    foot: "Connector brands from network data (2+ leagues). Straight lines, sourced links. Not deal values.",
    draw: renderConnectors,
  },
  "industry-mix": {
    headline: "Each WNBA team sells sponsorships to a different industry mix.",
    foot: `Eight WNBA teams in deals.csv (${exportStats.wnbaTeamDeals} rows WF-019 to WF-077, checked Dec 19, 2026). Counts include broadcast partners WF-034 and WF-037.`,
    draw: renderIndustryMix,
  },
  "repeat-buyers": {
    headline: "Three brands buy more than one team in this starter set.",
    foot: "Atlanta Dream, Dallas Wings, Lynx, Valkyries, Liberty from deals.csv. Sparks cited on Dream release via network link.",
    draw: renderRepeatBuyers,
  },
  jersey: {
    headline: "Healthcare takes the front. Finance takes the shoulder.",
    foot: "Jersey placements from deals.csv on eight WNBA teams. Examples shown; full list on visualizations.html.",
    draw: renderJersey,
  },
  "by-the-numbers": {
    headline: "What is in the Who Funds starter set, counted from sources.",
    foot: "Verified row counts only. Almost all team deals are undisclosed on price (not repeated here).",
    draw: renderByTheNumbers,
  },
  sources: {
    headline: "Sources and method.",
    foot: "Who Funds open source tracker. CC BY 4.0 on the dataset.",
    draw: renderSources,
  },
  closing: {
    headline: "Open the list. Check the link. Flag what I missed.",
    foot: "Who Funds Women's Sports · open source sponsor tracker.",
    draw: renderClosing,
  },
};

const slide = params().get("slide") || "connectors";
const spec = SLIDES[slide];
if (spec) {
  slideShell(spec.headline, spec.foot, spec.draw);
}

requestAnimationFrame(() => {
  document.body.dataset.ready = "1";
});