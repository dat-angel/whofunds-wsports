/**
 * Brand social slides (A-F). Rendered at fixed 1080px frames for Playwright export.
 */
const NAVY = "#002882";
const BG = "#E8EEFA";
const LINE = "#C9D5EE";
const MUTED = "#8B9BB5";
const DRAW = "#D9603A";
const WHITE = "#FFFFFF";
const FADE = 0.34;

const MARGIN = 72;
const LABEL = 30;
const MONO = 22;
const HEADLINE = 40;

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
const IND_NAME = { F: "Finance", H: "Healthcare", C: "Consumer", A: "AI & tech", O: "Other" };
const INDS = ["F", "H", "C", "A", "O"];

const LEAGUE_FULL = {
  WNBA: "WNBA",
  Unrivaled: "Unrivaled",
  NWSL: "NWSL",
  "NCAA women's basketball": "NCAA women's basketball",
  WSL: "WSL",
  AUSL: "Athletes Unlimited Softball League",
  LOVB: "League One Volleyball",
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

function chartBox() {
  const { w, square } = frame();
  const cardPad = square ? 40 : 48;
  return { chartW: w - MARGIN * 2 - cardPad, chartH: square ? 820 : 930 };
}

function wrapLines(text, maxChars) {
  const words = String(text).split(" ");
  const out = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

function appendWrappedText(svg, { x, y, text, maxChars, fontSize, fill, anchor, weight, mono }) {
  const lines = wrapLines(text, maxChars);
  const el = svg
    .append("text")
    .attr("x", x)
    .attr("y", y)
    .attr("text-anchor", anchor || "start")
    .attr("font-size", fontSize)
    .attr("fill", fill || NAVY)
    .attr("font-weight", weight || 400);
  if (mono) el.attr("font-family", "IBM Plex Mono, monospace");
  lines.forEach((ln, i) => {
    el.append("tspan").attr("x", x).attr("dy", i === 0 ? 0 : fontSize * 1.35).text(ln);
  });
  return lines.length;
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
  const leagueSet = [...new Set(brands.flatMap(([, ls]) => [...ls]))];
  const brandIndex = new Map(brands.map(([n], i) => [n, i]));
  const leagues = leagueSet.sort((a, b) => {
    const mean = (lg) => {
      const idx = brands.filter(([n]) => by.get(n).has(lg)).map(([n]) => brandIndex.get(n));
      return d3.mean(idx) ?? 0;
    };
    return mean(a) - mean(b);
  });
  return { brands, leagues, by };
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

function handDrawnArrow(svg, x1, y1, x2, y2) {
  const g = svg.append("g");
  g.append("path")
    .attr(
      "d",
      `M ${x1} ${y1} Q ${(x1 + x2) / 2 + 8} ${(y1 + y2) / 2 - 12} ${x2} ${y2}`
    )
    .attr("fill", "none")
    .attr("stroke", DRAW)
    .attr("stroke-width", 2.2)
    .attr("stroke-linecap", "round");
  const ang = Math.atan2(y2 - y1, x2 - x1);
  g.append("path")
    .attr(
      "d",
      `M ${x2} ${y2} l ${-10 * Math.cos(ang - 0.35)} ${-10 * Math.sin(ang - 0.35)} M ${x2} ${y2} l ${-10 * Math.cos(ang + 0.35)} ${-10 * Math.sin(ang + 0.35)}`
    )
    .attr("stroke", DRAW)
    .attr("stroke-width", 2.2)
    .attr("fill", "none");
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

  inner
    .append("div")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", "22px")
    .html(`<span style="font-weight:700;margin-right:10px">b.</span><span style="letter-spacing:0.14em;font-weight:600">WHO FUNDS</span>`);

  if (headline) {
    inner
      .append("h1")
      .style("margin", square ? "16px 0 12px" : "20px 0 14px")
      .style("font-size", square ? `${HEADLINE - 4}px` : `${HEADLINE}px`)
      .style("line-height", 1.15)
      .style("font-weight", 700)
      .text(headline);
  }

  const card = inner
    .append("div")
    .style("flex", "1")
    .style("background", WHITE)
    .style("border", `1px solid ${LINE}`)
    .style("border-radius", "18px")
    .style("padding", square ? "16px 20px" : "20px 24px")
    .style("min-height", square ? "820px" : "920px")
    .style("position", "relative")
    .style("overflow", "hidden");

  drawChart(card);

  const foot = inner
    .append("div")
    .style("margin-top", "12px")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", `${MONO}px`)
    .style("line-height", 1.45)
    .style("color", MUTED);
  foot.text(footerText);
  foot.append("div").style("margin-top", "6px").style("font-weight", 600).style("color", NAVY).text("@beatrizdotpage");
}

function leagueLines(label) {
  if (label.length <= 24) return [label];
  if (label.includes("Softball")) return ["Athletes Unlimited", "Softball League"];
  if (label.includes("Volleyball")) return ["League One", "Volleyball"];
  if (label.includes("basketball")) return ["NCAA women's", "basketball"];
  const mid = label.lastIndexOf(" ");
  if (mid > 8) return [label.slice(0, mid), label.slice(mid + 1)];
  return [label];
}

function renderConnectors(card) {
  const { brands, leagues, by } = connectorData();
  const { chartW, chartH } = chartBox();
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const leftX = chartW * 0.3;
  const rightX = chartW * 0.54;
  const leagueLabelX = rightX + 14;
  const top = 8;
  const bottomKey = 8;
  const n = Math.max(brands.length, leagues.length);
  const rowH = (chartH - top - bottomKey) / n;

  const brandY = (i) => top + i * rowH + rowH / 2;
  const leagueY = (i) => top + i * rowH + rowH / 2;

  const leagueIndex = new Map(leagues.map((lg, i) => [lg, i]));

  brands.forEach(([name], bi) => {
    const y1 = brandY(bi);
    const lset = by.get(name);
    leagues.forEach((lg) => {
      if (!lset.has(lg)) return;
      const y2 = leagueY(leagueIndex.get(lg));
      svg
        .append("line")
        .attr("x1", leftX + 12)
        .attr("y1", y1)
        .attr("x2", rightX + 8)
        .attr("y2", y2)
        .attr("stroke", NAVY)
        .attr("stroke-width", 2)
        .attr("opacity", 0.5);
    });
  });

  brands.forEach(([name], i) => {
    const y = brandY(i);
    if (name === "Ally" || name === "Panini") {
      handDrawnCircle(svg, leftX - 98, y + 6, 82, 52);
    }
  });

  brands.forEach(([name], i) => {
    const y = brandY(i);
    const count = by.get(name).size;
    svg
      .append("text")
      .attr("x", leftX - 20)
      .attr("y", y - 4)
      .attr("text-anchor", "end")
      .attr("fill", NAVY)
      .attr("font-size", LABEL)
      .attr("font-weight", 700)
      .text(name);
    svg
      .append("text")
      .attr("x", leftX - 20)
      .attr("y", y + 22)
      .attr("text-anchor", "end")
      .attr("fill", MUTED)
      .attr("font-size", MONO - 2)
      .attr("font-family", "IBM Plex Mono, monospace")
      .text(`${count} leagues`);
    svg.append("circle").attr("cx", leftX).attr("cy", y).attr("r", 9).attr("fill", NAVY);
  });

  leagues.forEach((lg, i) => {
    const y = leagueY(i);
    const label = LEAGUE_FULL[lg] || lg;
    const lines = leagueLines(label);
    const fs = 22;
    const block = svg.append("text").attr("text-anchor", "start").attr("fill", MUTED).attr("font-weight", 600);
    lines.forEach((ln, li) => {
      block
        .append("tspan")
        .attr("x", leagueLabelX)
        .attr("y", y + (li === 0 ? 4 : 24) + li * 20)
        .attr("font-size", fs)
        .text(ln);
    });
    svg.append("rect").attr("x", rightX - 10).attr("y", y - 10).attr("width", 18).attr("height", 18).attr("rx", 3).attr("fill", WHITE).attr("stroke", MUTED).attr("stroke-width", 2);
  });
}

function renderIndustryMix(card) {
  const highlight = "Golden State Valkyries";
  const teams = [...TEAM_ORDER].sort(
    (a, b) => wnbaDeals.filter((d) => d.team === b).length - wnbaDeals.filter((d) => d.team === a).length
  );
  const max = d3.max(teams, (t) => wnbaDeals.filter((d) => d.team === t).length) || 1;
  const { chartW, chartH } = chartBox();
  const labelW = 318;
  const totalW = 52;
  const padTop = 6;
  const hiExtra = 34;
  const rowH = Math.max(90, Math.floor((chartH - padTop - hiExtra) / teams.length));
  const barW = chartW - labelW - totalW - 16;
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const layerBg = svg.append("g");
  const layerBars = svg.append("g");
  const layerFg = svg.append("g");

  const aiCount = wnbaDeals.filter((d) => d.team === highlight && d.ind === "A").length;
  const totalVal = wnbaDeals.filter((d) => d.team === highlight).length;
  let aiSeg = null;
  let yOff = 0;

  teams.forEach((team) => {
    const deals = wnbaDeals.filter((d) => d.team === team);
    const y = yOff;
    const rowExtra = team === highlight ? hiExtra : 0;
    const isHi = team === highlight;
    const barTop = padTop + y + 8;
    const barHeight = rowH - 16;

    if (isHi) {
      layerBg
        .append("rect")
        .attr("x", labelW - 8)
        .attr("y", padTop + y - 2)
        .attr("width", barW + 20)
        .attr("height", rowH - 2)
        .attr("rx", 12)
        .attr("fill", BG)
        .attr("fill-opacity", 0.55)
        .attr("stroke", NAVY)
        .attr("stroke-width", 2);
    }

    const x = d3.scaleLinear().domain([0, max]).range([0, barW]);
    let x0 = 0;
    INDS.forEach((k) => {
      const n = deals.filter((d) => d.ind === k).length;
      if (!n) return;
      const bw = Math.max(x(n), 4);
      layerBars
        .append("rect")
        .attr("x", labelW + x0)
        .attr("y", barTop)
        .attr("width", bw)
        .attr("height", barHeight)
        .attr("fill", MIX_COL[k])
        .attr("opacity", isHi ? 1 : FADE);
      if (isHi && bw > 16) {
        layerFg
          .append("text")
          .attr("x", labelW + x0 + bw / 2)
          .attr("y", barTop + barHeight / 2 + 9)
          .attr("text-anchor", "middle")
          .attr("font-size", MONO)
          .attr("font-weight", 700)
          .attr("fill", k === "F" || k === "O" ? WHITE : NAVY)
          .text(n);
      }
      if (isHi && k === "A") {
        aiSeg = { x0: labelW + x0, x1: labelW + x0 + bw, cy: barTop + barHeight / 2 };
      }
      x0 += bw;
    });

    layerFg
      .append("text")
      .attr("x", labelW - 16)
      .attr("y", barTop + barHeight / 2 + 10)
      .attr("text-anchor", "end")
      .attr("font-size", team.length > 20 ? 26 : LABEL)
      .attr("font-weight", isHi ? 700 : 500)
      .attr("fill", NAVY)
      .attr("opacity", isHi ? 1 : FADE)
      .text(team);

    layerFg
      .append("text")
      .attr("x", labelW + barW + totalW)
      .attr("y", barTop + barHeight / 2 + 10)
      .attr("text-anchor", "end")
      .attr("font-family", "IBM Plex Mono, monospace")
      .attr("font-size", LABEL - 2)
      .attr("font-weight", isHi ? 700 : 500)
      .attr("opacity", isHi ? 1 : FADE)
      .text(deals.length);

    if (isHi && aiSeg) {
      const cx = (aiSeg.x0 + aiSeg.x1) / 2;
      const cy = aiSeg.cy;
      handDrawnCircle(layerFg, cx, cy, (aiSeg.x1 - aiSeg.x0) / 2 + 12, 28);
      const noteY = padTop + y + rowH + 26;
      const noteX = labelW;
      layerFg
        .append("text")
        .attr("x", noteX)
        .attr("y", noteY)
        .attr("font-size", MONO)
        .attr("font-weight", 600)
        .attr("fill", DRAW)
        .text(`${aiCount} of ${totalVal} sponsors: AI and enterprise tech`);
      handDrawnArrow(layerFg, noteX + 268, noteY - 8, cx, cy + 24);
    }

    yOff += rowH + rowExtra;
  });

  svg.attr("height", padTop + yOff + 4);
}

function renderRepeatBuyers(card) {
  const { chartW, chartH } = chartBox();
  const rows = [
    {
      brand: "Albert",
      teams: ["Atlanta Dream", "Dallas Wings"],
      extra: "Los Angeles Sparks also named on the Atlanta Dream release (network link).",
    },
    { brand: "GEICO", teams: ["Minnesota Lynx", "Dallas Wings"], extra: null },
    { brand: "Harvey", teams: ["Golden State Valkyries", "New York Liberty"], extra: null },
  ];
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const rowH = chartH / 2.85;
  const startY = 36;

  rows.forEach((row, i) => {
    const y = startY + i * rowH + 56;
    svg
      .append("text")
      .attr("x", 0)
      .attr("y", y)
      .attr("font-size", 44)
      .attr("font-weight", 700)
      .attr("fill", NAVY)
      .text(row.brand);
    if (row.brand === "Albert") {
      handDrawnCircle(svg, chartW * 0.34, y + 36, chartW * 0.34, 56);
    }
    row.teams.forEach((t, j) => {
      const tx = j * (chartW / 2 - 16);
      const pw = chartW / 2 - 24;
      const pillY = y + 24;
      svg
        .append("rect")
        .attr("x", tx)
        .attr("y", pillY)
        .attr("width", pw)
        .attr("height", 64)
        .attr("rx", 12)
        .attr("fill", NAVY);
      svg
        .append("text")
        .attr("x", tx + 20)
        .attr("y", pillY + 42)
        .attr("fill", WHITE)
        .attr("font-size", LABEL - 2)
        .attr("font-weight", 600)
        .text(t);
    });
    if (row.extra) {
      svg
        .append("text")
        .attr("x", 0)
        .attr("y", y + 108)
        .attr("font-size", MONO)
        .attr("fill", MUTED)
        .text(row.extra);
    }
  });
}

function jerseySlot(place) {
  const p = place.toLowerCase();
  if (/\bfront\b/.test(p) && !/\bshoulder\b/.test(p)) return "front";
  if (/\bshoulder\b/.test(p) || /\bpatch\b/.test(p) || /\bbadge\b/.test(p)) return "shoulder";
  return null;
}

function jerseyTankPath(cx, top) {
  const w = 118;
  const h = 300;
  const neck = 34;
  const shoulder = 108;
  return `M ${cx - neck} ${top + 32}
    C ${cx - neck} ${top + 8}, ${cx + neck} ${top + 8}, ${cx + neck} ${top + 32}
    L ${cx + shoulder} ${top + 62}
    C ${cx + shoulder + 22} ${top + 78}, ${cx + shoulder - 8} ${top + 98}, ${cx + shoulder - 28} ${top + 108}
    L ${cx + w - 10} ${top + h}
    L ${cx - w + 10} ${top + h}
    L ${cx - shoulder + 28} ${top + 108}
    C ${cx - shoulder + 8} ${top + 98}, ${cx - shoulder - 22} ${top + 78}, ${cx - shoulder} ${top + 62}
    Z`;
}

function renderJersey(card) {
  const { chartW, chartH } = chartBox();
  const slots = { front: [], shoulder: [] };
  wnbaDeals.forEach((d) => {
    const s = jerseySlot(d.place);
    if (!s) return;
    slots[s].push({ team: d.team, brand: d.brand, ind: d.ind });
  });
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const cx = chartW / 2;
  const jerseyTop = 24;
  svg
    .append("path")
    .attr("d", jerseyTankPath(cx, jerseyTop))
    .attr("fill", WHITE)
    .attr("stroke", NAVY)
    .attr("stroke-width", 4)
    .attr("stroke-linejoin", "round");

  const frontPt = { x: cx, y: jerseyTop + 175 };
  const shoulderPt = { x: cx + 92, y: jerseyTop + 78 };
  handDrawnCircle(svg, frontPt.x, frontPt.y, 44, 38);

  function callout(boxX, boxY, title, items, color, fromX, fromY, anchorX, anchorY) {
    const bw = Math.floor(chartW * 0.46);
    let bh = 40;
    items.forEach((ln) => {
      bh += wrapLines(ln, 32).length * 26;
    });
    svg
      .append("rect")
      .attr("x", boxX)
      .attr("y", boxY)
      .attr("width", bw)
      .attr("height", bh)
      .attr("rx", 12)
      .attr("fill", BG)
      .attr("stroke", color)
      .attr("stroke-width", 2);
    svg.append("text").attr("x", boxX + 14).attr("y", boxY + 34).attr("font-size", LABEL - 2).attr("font-weight", 700).text(title);
    let ty = boxY + 58;
    items.forEach((ln) => {
      const n = appendWrappedText(svg, {
        x: boxX + 14,
        y: ty,
        text: ln,
        maxChars: 32,
        fontSize: 19,
        fill: NAVY,
      });
      ty += n * 26;
    });
    const routeY = fromY - 52 - (anchorX > chartW / 2 ? 24 : 0);
    svg
      .append("path")
      .attr(
        "d",
        `M ${fromX} ${fromY} L ${fromX} ${routeY} L ${anchorX} ${routeY} L ${anchorX} ${anchorY}`
      )
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", 2);
  }

  const frontEx = slots.front
    .filter((d) => d.ind === "H")
    .slice(0, 3)
    .map((d) => `${d.brand}, ${d.team}`);
  const shEx = slots.shoulder
    .filter((d) => d.ind === "F")
    .slice(0, 3)
    .map((d) => `${d.brand}, ${d.team}`);

  const boxY = chartH - 228;
  const bw = Math.floor(chartW * 0.46);
  callout(8, boxY, "Front: healthcare", frontEx, MIX_COL.H, 8 + bw / 2, boxY, frontPt.x, frontPt.y + 6);
  callout(chartW - bw - 8, boxY, "Shoulder: finance", shEx, MIX_COL.F, chartW - bw / 2 - 8, boxY, shoulderPt.x, shoulderPt.y);
}

function renderByTheNumbers(card) {
  const st = exportStats;
  const cells = [
    { n: String(st.wnbaTeamDeals), l: "WNBA team deals", d: "Eight teams, incl. two broadcast partners" },
    { n: String(st.sourcedNetworkLinks), l: "Sourced cross-league links", d: "Each link has a public source" },
    { n: String(st.brandsTwoPlusProperties), l: "Brands on 2+ properties", d: "Network default view" },
    { n: String(st.leaguesCovered.length), l: "Leagues in the network", d: "WNBA through LOVB" },
  ];
  const { chartW, chartH } = chartBox();
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const cw = (chartW - 28) / 2;
  const ch = (chartH - 28) / 2;
  cells.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col * (cw + 28);
    const y = row * (ch + 28);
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
      .attr("y", y + ch / 2 - 8)
      .attr("text-anchor", "middle")
      .attr("font-size", 64)
      .attr("font-weight", 800)
      .text(c.n);
    svg
      .append("text")
      .attr("x", x + cw / 2)
      .attr("y", y + ch / 2 + 36)
      .attr("text-anchor", "middle")
      .attr("font-size", LABEL)
      .attr("font-weight", 700)
      .text(c.l);
    appendWrappedText(svg, {
      x: x + cw / 2,
      y: y + ch / 2 + 62,
      text: c.d,
      maxChars: 24,
      fontSize: MONO - 2,
      fill: MUTED,
      anchor: "middle",
      mono: true,
    });
    if (i === 2) handDrawnCircle(svg, x + cw - 28, y + 28, 22, 18);
  });
}

function renderSources(card) {
  const { chartW, chartH } = chartBox();
  const lines = [
    "Who Funds is an open source sponsorship tracker on GitHub (dat-angel/whofunds-wsports).",
    "59 team-level WNBA rows on eight teams: sponsorship placements plus two named broadcast partners.",
    "Cross-league links each cite a public URL and a last-checked date.",
    "These slides show counts and links only, not undisclosed deal values.",
    "Team deals last checked Dec 19, 2026; network links Dec 19 to 20, 2026.",
  ];
  const pad = 20;
  const wrap = card
    .append("div")
    .style("width", `${chartW}px`)
    .style("height", `${chartH}px`)
    .style("padding", `${pad}px`)
    .style("box-sizing", "border-box")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", "24px")
    .style("line-height", "1.55")
    .style("color", NAVY)
    .style("display", "flex")
    .style("flex-direction", "column")
    .style("justify-content", "center")
    .style("gap", "20px")
    .style("position", "relative");

  lines.forEach((ln) => wrap.append("p").style("margin", "0").style("max-width", "100%").text(ln));

  const accent = wrap
    .append("svg")
    .attr("width", 36)
    .attr("height", 36)
    .style("position", "absolute")
    .style("left", "8px")
    .style("top", "16px");
  handDrawnCircle(accent, 18, 18, 14, 12);
}

function renderClosing(card) {
  const { chartW, chartH } = chartBox();
  const wrap = card
    .append("div")
    .style("width", `${chartW}px`)
    .style("height", `${chartH}px`)
    .style("display", "flex")
    .style("flex-direction", "column")
    .style("align-items", "center")
    .style("justify-content", "center")
    .style("text-align", "center")
    .style("gap", "28px");

  const link = wrap
    .append("p")
    .style("font-size", "34px")
    .style("font-weight", 700)
    .style("margin", "0")
    .style("line-height", 1.25);
  link.text("github.com/dat-angel/whofunds-wsports");

  const cta = wrap.append("p").style("font-size", "52px").style("font-weight", 800).style("margin", "0").text("Tell me what I missed.");

  wrap
    .append("p")
    .style("font-size", "32px")
    .style("font-weight", 600)
    .style("margin", "0")
    .style("color", NAVY)
    .text("@beatrizdotpage");

  const accent = card
    .append("svg")
    .attr("width", chartW)
    .attr("height", chartH)
    .style("position", "absolute")
    .style("top", "0")
    .style("left", "0")
    .style("pointer-events", "none");
  handDrawnCircle(accent, chartW / 2, chartH / 2 + 20, 200, 72);
}

const FOOT_MIX =
  "Source: Who Funds open source tracker, eight WNBA teams, team deals checked Dec 19, 2026. Includes two broadcast partners.";
const FOOT_CONN =
  "Source: Who Funds network links across leagues. Partnerships with public sources, not dollars. Checked Dec 19, 2026.";
const FOOT_REPEAT =
  "Source: Who Funds team deals on Atlanta Dream, Dallas Wings, Lynx, Valkyries, and Liberty. Sparks via sourced network link.";
const FOOT_JERSEY = "Source: Who Funds open source tracker, jersey placements on eight WNBA teams, checked Dec 19, 2026.";
const FOOT_NUM =
  "Source: Who Funds open source tracker. Counts verified from the dataset; prices mostly undisclosed.";
const FOOT_SRC = "Source: Who Funds open source tracker. CC BY 4.0 on the data.";
const FOOT_CLOSE = "Who Funds Women's Sports. Open the repo and flag gaps.";

const SLIDES = {
  connectors: {
    headline: "Most brands stick with one corner of women's sports. A few connect the leagues.",
    foot: FOOT_CONN,
    draw: renderConnectors,
  },
  "industry-mix": {
    headline: "5 of the Valkyries' 11 sponsors are AI and tech. No other team comes close.",
    foot: FOOT_MIX,
    draw: renderIndustryMix,
  },
  "repeat-buyers": {
    headline: "Three brands buy more than one team in this starter set.",
    foot: FOOT_REPEAT,
    draw: renderRepeatBuyers,
  },
  jersey: {
    headline: "Healthcare takes the front. Finance takes the shoulder.",
    foot: FOOT_JERSEY,
    draw: renderJersey,
  },
  "by-the-numbers": {
    headline: "What is in the Who Funds starter set, counted from sources.",
    foot: FOOT_NUM,
    draw: renderByTheNumbers,
  },
  sources: {
    headline: "Sources and method.",
    foot: FOOT_SRC,
    draw: renderSources,
  },
  closing: {
    headline: "",
    foot: FOOT_CLOSE,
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