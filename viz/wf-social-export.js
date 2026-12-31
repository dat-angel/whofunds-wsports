/**
 * Brand social slides (A-F). Rendered at fixed 1080px frames for Playwright export.
 */
const NAVY = "#002882";
const BG = "#E8EEFA";
const LINE = "#C9D5EE";
const MUTED = "#8B9BB5";
const FADE_NAME = "#7D8BB0";
const LEAGUE_TX = "#5A6FA8";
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
  AUSL: "Athletes Unlimited Softball",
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

let SOCIAL_LAYOUT = null;

function computeSocialLayout(layoutHeadlinePx) {
  const { h, square } = frame();
  const cardPadH = square ? 16 : 20;
  const cardPadW = square ? 20 : 24;
  const innerH = h - 2 * MARGIN;
  const kickerH = 28;
  const hp = layoutHeadlinePx || (square ? HEADLINE - 4 : HEADLINE);
  const headlineMarginT = square ? 12 : 18;
  const headlineMarginB = square ? 8 : 10;
  const headlineLines = square ? 1 : 2;
  const headlineBlock = headlineMarginT + Math.ceil(hp * 1.15) * headlineLines + headlineMarginB;
  const footMargin = 12;
  const sourceLines = square ? 2 : 3;
  const footBlock = footMargin + sourceLines * MONO * 1.45 + 6 + 36;
  const cardH = innerH - kickerH - headlineBlock - footBlock;
  const chartW = 1080 - 2 * MARGIN - cardPadW * 2;
  const chartH = cardH - cardPadH * 2;
  return { cardH, chartW, chartH, cardPadH, cardPadW };
}

function chartBox() {
  return { chartW: SOCIAL_LAYOUT.chartW, chartH: SOCIAL_LAYOUT.chartH };
}

function sponsorPropertyStats() {
  const by = new Map();
  network.edges.forEach((e) => {
    if (!by.has(e.sponsor)) by.set(e.sponsor, new Set());
    by.get(e.sponsor).add(e.property);
  });
  const total = by.size;
  const once = [...by.values()].filter((s) => s.size === 1).length;
  return { total, once, majorityOnce: once > total / 2 };
}

function bboxIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function bipartiteCrossings(brands, leagues, by) {
  const lIdx = new Map(leagues.map((lg, i) => [lg, i]));
  const edges = [];
  brands.forEach(([name], bi) => {
    by.get(name).forEach((lg) => {
      if (!lIdx.has(lg)) return;
      edges.push([bi, lIdx.get(lg)]);
    });
  });
  let crossings = 0;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const [a1, a2] = edges[i];
      const [b1, b2] = edges[j];
      if ((a1 - b1) * (a2 - b2) < 0) crossings += 1;
    }
  }
  return crossings;
}

function leagueOrderLegacy(leagueSet, brands, by) {
  const linkCount = (lg) => brands.filter(([n]) => by.get(n).has(lg)).length;
  const rest = leagueSet.filter((l) => l !== "WNBA" && l !== "Unrivaled");
  rest.sort((a, b) => linkCount(a) - linkCount(b));
  const mid = Math.floor(rest.length / 2);
  return [...rest.slice(0, mid), "Unrivaled", "WNBA", ...rest.slice(mid)].filter(
    (l, i, a) => a.indexOf(l) === i && leagueSet.includes(l)
  );
}

function leagueOrderBarycenter(leagueSet, brands, by) {
  let order = [...leagueSet];
  for (let iter = 0; iter < 12; iter++) {
    const scored = order.map((lg) => {
      const idx = brands
        .map(([n], i) => (by.get(n).has(lg) ? i : null))
        .filter((i) => i !== null);
      return { lg, bc: idx.length ? d3.mean(idx) : 0 };
    });
    scored.sort((a, b) => a.bc - b.bc || a.lg.localeCompare(b.lg));
    order = scored.map((s) => s.lg);
  }
  return order;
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
  const leaguesLegacy = leagueOrderLegacy(leagueSet, brands, by);
  const leagues = leagueOrderBarycenter(leagueSet, brands, by);
  const crossingBefore = bipartiteCrossings(brands, leaguesLegacy, by);
  const crossingAfter = bipartiteCrossings(brands, leagues, by);
  const threeLeagueBrands = brands.filter(([, ls]) => ls.size === 3).length;
  return { brands, leagues, by, threeLeagueBrands, crossingBefore, crossingAfter };
}

function handDrawnUnderline(svg, x, y, w) {
  svg
    .append("path")
    .attr("d", `M ${x} ${y} Q ${x + w * 0.5} ${y + 7} ${x + w} ${y + 1}`)
    .attr("fill", "none")
    .attr("stroke", DRAW)
    .attr("stroke-width", 3)
    .attr("stroke-linecap", "round");
}

function handDrawnBracket(svg, xRight, yTop, yBottom, count) {
  const g = svg.append("g");
  const xArm = xRight;
  const fs = 30;
  const midY = (yTop + yBottom) / 2;
  const label = svg
    .append("text")
    .attr("transform", `rotate(-90 36 ${midY})`)
    .attr("x", 36)
    .attr("y", midY)
    .attr("text-anchor", "middle")
    .attr("font-size", fs)
    .attr("font-weight", 600)
    .attr("fill", DRAW);
  label.append("tspan").attr("x", 36).attr("dy", "-0.4em").text(`${count} brands span`);
  label.append("tspan").attr("x", 36).attr("dy", "1.15em").text("3 leagues");
  g.append("path")
    .attr(
      "d",
      `M ${xArm} ${yTop} L ${xArm - 12} ${yTop} M ${xArm} ${yBottom} L ${xArm - 12} ${yBottom} M ${xArm - 12} ${yTop} L ${xArm - 12} ${yBottom}`
    )
    .attr("fill", "none")
    .attr("stroke", DRAW)
    .attr("stroke-width", 2.5)
    .attr("stroke-linecap", "round");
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

function slideShell(spec) {
  const { headline, foot: footerText, draw: drawChart, headlinePx, headlineHtml } = spec;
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
    .attr("class", "slide-kicker")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", "22px")
    .html(`<span style="font-weight:700;margin-right:10px">b.</span><span style="letter-spacing:0.14em;font-weight:600">WHO FUNDS</span>`);

  const hp = headlinePx || (square ? HEADLINE - 4 : HEADLINE);
  const headlineMargin = square ? "12px 0 8px" : "18px 0 10px";
  if (headline || headlineHtml) {
    const h1 = inner.append("h1").style("line-height", 1.15).style("font-weight", 700).style("margin", headlineMargin);
    h1.style("font-size", `${hp}px`);
    if (headlineHtml) h1.html(headlineHtml);
    else h1.text(headline);
  } else {
    inner
      .append("div")
      .style("flex", "0 0 auto")
      .style("height", `${Math.ceil(hp * 1.15)}px`)
      .style("margin", headlineMargin);
  }

  const layoutHp = square ? hp : Math.max(hp, 46);
  SOCIAL_LAYOUT = computeSocialLayout(layoutHp);
  const { cardH, cardPadH, cardPadW } = SOCIAL_LAYOUT;
  const card = inner
    .append("div")
    .style("flex", "0 0 auto")
    .style("height", `${cardH}px`)
    .style("background", WHITE)
    .style("border", `1px solid ${LINE}`)
    .style("border-radius", "18px")
    .style("padding", `${cardPadH}px ${cardPadW}px`)
    .style("box-sizing", "border-box")
    .style("position", "relative")
    .style("overflow", "hidden");

  drawChart(card);

  const foot = inner
    .append("div")
    .attr("class", "slide-foot")
    .style("margin-top", "12px")
    .style("flex", "0 0 auto")
    .style("font-family", "IBM Plex Mono, monospace")
    .style("font-size", `${MONO}px`)
    .style("line-height", 1.45)
    .style("color", MUTED);
  foot.append("div").attr("class", "slide-foot-source").text(footerText);
  foot
    .append("div")
    .attr("class", "slide-handle")
    .style("margin-top", "6px")
    .style("font-weight", 600)
    .style("color", NAVY)
    .text("@beatrizdotpage");
}

function leagueLines(label) {
  if (label === "Athletes Unlimited Softball") return [label];
  if (label.length <= 26) return [label];
  if (label.includes("Volleyball")) return ["League One", "Volleyball"];
  if (label.includes("basketball")) return ["NCAA women's", "basketball"];
  const mid = label.lastIndexOf(" ");
  if (mid > 8) return [label.slice(0, mid), label.slice(mid + 1)];
  return [label];
}

function renderConnectors(card) {
  const { square } = frame();
  const { brands, leagues, by, threeLeagueBrands, crossingBefore, crossingAfter } = connectorData();
  document.body.dataset.connectorCrossings = JSON.stringify({ before: crossingBefore, after: crossingAfter });
  const { chartW, chartH } = chartBox();
  const padL = square ? 92 : 100;
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const leftX = padL + (chartW - padL) * (square ? 0.26 : 0.24);
  const rightX = padL + (chartW - padL) * 0.52;
  const leagueLabelX = rightX + 14;
  const top = 8;
  const bottomKey = 4;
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

  const threeRows = brands
    .map((b, i) => (b[1].size === 3 ? i : -1))
    .filter((i) => i >= 0);
  if (threeRows.length) {
    const yTop = brandY(threeRows[0]) - rowH * 0.38;
    const yBot = brandY(threeRows[threeRows.length - 1]) + rowH * 0.38;
    handDrawnBracket(svg, leftX - 124, yTop, yBot, threeLeagueBrands);
  }

  brands.forEach(([name], i) => {
    const y = brandY(i);
    const count = by.get(name).size;
    const brand = svg
      .append("text")
      .attr("x", leftX - 20)
      .attr("y", y - 4)
      .attr("text-anchor", "end")
      .attr("fill", NAVY);
    brand.append("tspan").attr("font-size", LABEL).attr("font-weight", 700).text(name);
    brand
      .append("tspan")
      .attr("x", leftX - 20)
      .attr("dy", 26)
      .attr("font-size", MONO - 2)
      .attr("font-family", "IBM Plex Mono, monospace")
      .attr("fill", MUTED)
      .text(`${count} leagues`);
    svg.append("circle").attr("cx", leftX).attr("cy", y).attr("r", 9).attr("fill", NAVY);
  });

  leagues.forEach((lg, i) => {
    const y = leagueY(i);
    const label = LEAGUE_FULL[lg] || lg;
    const lines = leagueLines(label);
    const fs = 22;
    const block = svg.append("text").attr("text-anchor", "start").attr("fill", LEAGUE_TX).attr("font-weight", 600);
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
  const hiExtra = 50;
  const rowH = Math.floor((chartH - padTop - hiExtra) / teams.length);
  const barW = chartW - labelW - totalW - 16;
  const svg = card.append("svg").attr("width", chartW).attr("height", chartH);
  const layerBars = svg.append("g");
  const layerFg = svg.append("g");
  const SEG_FS = 24;
  const SEG_IN = {
    F: { label: "fin", light: false },
    H: { label: "health", light: false },
    C: { label: "cons", light: true },
    A: { label: "AI", light: true },
  };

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
      if (isHi && SEG_IN[k] && bw >= 38) {
        const seg = SEG_IN[k];
        layerFg
          .append("text")
          .attr("x", labelW + x0 + bw / 2)
          .attr("y", barTop + barHeight / 2 + 9)
          .attr("text-anchor", "middle")
          .attr("font-size", SEG_FS)
          .attr("font-weight", 700)
          .attr("fill", seg.light ? NAVY : WHITE)
          .text(`${seg.label} ${n}`);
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
      .attr("fill", isHi ? NAVY : FADE_NAME)
      .text(team);

    layerFg
      .append("text")
      .attr("x", labelW + barW + totalW)
      .attr("y", barTop + barHeight / 2 + 10)
      .attr("text-anchor", "end")
      .attr("font-family", "IBM Plex Mono, monospace")
      .attr("font-size", LABEL - 2)
      .attr("font-weight", isHi ? 700 : 500)
      .attr("fill", NAVY)
      .text(deals.length);

    if (isHi && aiSeg) {
      const cx = (aiSeg.x0 + aiSeg.x1) / 2;
      const cy = aiSeg.cy;
      handDrawnCircle(layerFg, cx, cy, (aiSeg.x1 - aiSeg.x0) / 2 + 12, 28);
      const noteY = barTop + barHeight + 32;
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
  const startY = 36;
  const rowH = (chartH - startY - 20) / rows.length;

  rows.forEach((row, i) => {
    const y = startY + i * rowH + 48;
    svg
      .append("text")
      .attr("x", 0)
      .attr("y", y)
      .attr("font-size", 44)
      .attr("font-weight", 700)
      .attr("fill", NAVY)
      .text(row.brand);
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

/** Symmetric tank: half-width hw, total height h (closed path). */
function symmetricJerseyPath(cx, y0, hw, h) {
  const strapOut = hw * 0.74;
  const strapTop = strapOut + hw * 0.12;
  const sideX = hw * 0.96;
  const armY = h * 0.3;
  const hem = y0 + h;
  const neck = y0 + h * 0.08;
  return [
    `M ${cx} ${neck}`,
    `C ${cx + hw * 0.18} ${y0 + 2} ${cx + hw * 0.32} ${y0 + 6} ${cx + strapOut} ${y0 + h * 0.1}`,
    `L ${cx + strapTop} ${y0 + h * 0.09}`,
    `L ${cx + sideX} ${y0 + armY}`,
    `L ${cx + sideX} ${hem - 10}`,
    `L ${cx} ${hem}`,
    `L ${cx - sideX} ${hem - 10}`,
    `L ${cx - sideX} ${y0 + armY}`,
    `L ${cx - strapTop} ${y0 + h * 0.09}`,
    `L ${cx - strapOut} ${y0 + h * 0.1}`,
    `C ${cx - hw * 0.32} ${y0 + 6} ${cx - hw * 0.18} ${y0 + 2} ${cx} ${neck}`,
    "Z",
  ].join(" ");
}

function coralStrapTick(svg, x, y) {
  svg
    .append("path")
    .attr("d", `M ${x - 8} ${y + 2} L ${x + 10} ${y - 5} M ${x - 8} ${y + 2} L ${x + 4} ${y + 10}`)
    .attr("fill", "none")
    .attr("stroke", DRAW)
    .attr("stroke-width", 2.6)
    .attr("stroke-linecap", "round");
}

function jerseyListsFromData() {
  let frontN = 0;
  const frontTeams = new Set();
  const shoulderTeams = new Set();
  const frontH = [];
  const shoulderF = [];
  wnbaDeals.forEach((d) => {
    const s = jerseySlot(d.place);
    if (s === "front") {
      frontN += 1;
      frontTeams.add(d.team);
      if (d.ind === "H") frontH.push(`${d.brand}, ${d.team}`);
    }
    if (s === "shoulder") {
      shoulderTeams.add(d.team);
      if (d.ind === "F") shoulderF.push(`${d.brand}, ${d.team}`);
    }
  });
  return { frontN, shoulderTeamCount: shoulderTeams.size, frontH, shoulderF };
}

function renderJersey(card) {
  const { chartW } = chartBox();
  const { frontN, shoulderTeamCount, frontH, shoulderF } = jerseyListsFromData();

  const J_TOP = 40;
  const J_W = 380;
  const J_H = 460;
  const cx = chartW / 2;
  const hw = J_W / 2;
  const jerseyBBox = { x: cx - hw, y: J_TOP, w: J_W, h: J_H };

  const lineH = 20;
  const titleLines = 2;
  const cardH = 32 + titleLines * 22 + frontH.length * lineH + 12;
  const cardH2 = 32 + titleLines * 22 + shoulderF.length * lineH + 12;
  const cardsH = Math.max(cardH, cardH2);
  const cardsY = J_TOP + J_H + 24;
  const cardGap = 16;
  const cardW = (chartW - cardGap) / 2;
  const leftCard = { x: 0, y: cardsY, w: cardW, h: cardsH };
  const rightCard = { x: cardW + cardGap, y: cardsY, w: cardW, h: cardsH };

  if (bboxIntersect(jerseyBBox, leftCard) || bboxIntersect(jerseyBBox, rightCard)) {
    throw new Error("Jersey layout: callout card intersects jersey bounding box");
  }
  if (bboxIntersect(leftCard, rightCard)) {
    throw new Error("Jersey layout: callout cards overlap each other");
  }

  const svgH = cardsY + cardsH + 8;
  const svg = card.append("svg").attr("width", chartW).attr("height", svgH);

  const clipId = "jersey-clip";
  svg.append("defs").append("clipPath").attr("id", clipId).append("path").attr("d", symmetricJerseyPath(cx, J_TOP, hw, J_H));

  const gJersey = svg.append("g");
  gJersey
    .append("path")
    .attr("d", symmetricJerseyPath(cx, J_TOP, hw, J_H))
    .attr("fill", WHITE)
    .attr("stroke", NAVY)
    .attr("stroke-width", 4)
    .attr("stroke-linejoin", "round");

  const tint = svg.append("g").attr("clip-path", `url(#${clipId})`);
  tint
    .append("ellipse")
    .attr("cx", cx)
    .attr("cy", J_TOP + J_H * 0.52)
    .attr("rx", hw * 0.42)
    .attr("ry", J_H * 0.14)
    .attr("fill", MIX_COL.H)
    .attr("opacity", 0.22);
  tint
    .append("rect")
    .attr("x", cx - hw * 0.78)
    .attr("y", J_TOP + J_H * 0.07)
    .attr("width", hw * 0.22)
    .attr("height", J_H * 0.09)
    .attr("rx", 6)
    .attr("fill", MIX_COL.F)
    .attr("opacity", 0.28);

  const chest = { x: cx, y: J_TOP + J_H * 0.52 };
  const leftStrap = { x: cx - hw * 0.68, y: J_TOP + J_H * 0.11 };
  handDrawnCircle(svg, chest.x, chest.y, hw * 0.36, J_H * 0.1);
  coralStrapTick(svg, leftStrap.x, leftStrap.y);

  function drawCallout(box, titles, items, color, from) {
    svg
      .append("rect")
      .attr("x", box.x)
      .attr("y", box.y)
      .attr("width", box.w)
      .attr("height", box.h)
      .attr("rx", 12)
      .attr("fill", BG)
      .attr("stroke", color)
      .attr("stroke-width", 2);
    const tit = svg.append("text").attr("x", box.x + 12).attr("font-weight", 700).attr("fill", NAVY);
    titles.forEach((ln, i) => {
      tit
        .append("tspan")
        .attr("x", box.x + 12)
        .attr("y", box.y + 26 + i * 22)
        .attr("font-size", 24)
        .text(ln);
    });
    const listY = box.y + 30 + titles.length * 22;
    items.forEach((ln, i) => {
      svg
        .append("text")
        .attr("x", box.x + 12)
        .attr("y", listY + i * lineH)
        .attr("font-size", 17)
        .attr("fill", NAVY)
        .text(ln);
    });
    const topMid = { x: box.x + box.w / 2, y: box.y };
    svg
      .append("line")
      .attr("x1", from.x)
      .attr("y1", from.y + (from === chest ? J_H * 0.08 : 8))
      .attr("x2", topMid.x)
      .attr("y2", topMid.y)
      .attr("stroke", color)
      .attr("stroke-width", 2);
  }

  drawCallout(
    leftCard,
    ["Front: healthcare", `(${frontH.length} of ${frontN} jersey fronts)`],
    frontH,
    MIX_COL.H,
    chest
  );
  drawCallout(
    rightCard,
    ["Shoulder: finance", `(${shoulderF.length} of ${shoulderTeamCount} shoulder patches)`],
    shoulderF,
    MIX_COL.F,
    leftStrap
  );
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
  const transBlock = 56;
  const gridGap = 28;
  const cw = (chartW - gridGap) / 2;
  const ch = (chartH - gridGap - transBlock) / 2;
  cells.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col * (cw + 28);
    const y = row * (ch + gridGap);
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
      .attr("y", y + ch / 2 + 38)
      .attr("text-anchor", "middle")
      .attr("font-size", LABEL + 2)
      .attr("font-weight", 700)
      .text(c.l);
    appendWrappedText(svg, {
      x: x + cw / 2,
      y: y + ch / 2 + 68,
      text: c.d,
      maxChars: 24,
      fontSize: MONO - 2,
      fill: MUTED,
      anchor: "middle",
      mono: true,
    });
  });
  const gridBottom = 2 * ch + gridGap;
  const transY = gridBottom + 28;
  const t = svg
    .append("text")
    .attr("x", 32)
    .attr("y", transY)
    .attr("text-anchor", "start")
    .attr("font-size", MONO + 2)
    .attr("font-weight", 600)
    .attr("fill", NAVY);
  t.append("tspan").text("translation: a ");
  t.append("tspan").attr("fill", DRAW).text("handful");
  const { total, once, majorityOnce } = sponsorPropertyStats();
  document.body.dataset.sponsorStats = JSON.stringify({ total, once, majorityOnce });
  const tail = majorityOnce ? ", most show up once." : ".";
  t.append("tspan").text(` of brands show up everywhere${tail}`);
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

  const cta = wrap
    .append("p")
    .style("font-size", "52px")
    .style("font-weight", 800)
    .style("margin", "0")
    .style("line-height", 1.15);
  cta.append("span").text("Tell me what I ");
  const missedWrap = cta
    .append("span")
    .style("display", "inline-block")
    .style("position", "relative")
    .style("padding-bottom", "10px");
  missedWrap.append("span").text("missed");
  const uline = missedWrap
    .append("svg")
    .attr("width", 118)
    .attr("height", 14)
    .style("position", "absolute")
    .style("left", "0")
    .style("bottom", "0")
    .style("overflow", "visible");
  handDrawnUnderline(uline, 2, 8, 112);

  wrap
    .append("p")
    .style("font-size", "32px")
    .style("font-weight", 600)
    .style("margin", "0")
    .style("color", NAVY)
    .text("@beatrizdotpage");
}

const FOOT_MIX =
  "Source: Who Funds open source tracker, eight WNBA teams, team deals checked Dec 19, 2026. Includes two broadcast partners.";
const FOOT_CONN =
  "Source: Who Funds network links across leagues. Partnerships with public sources, not dollars. Checked Dec 19, 2026.";
const FOOT_REPEAT =
  "Source: Who Funds team deals on Atlanta Dream, Dallas Wings, Lynx, Valkyries, and Liberty. Sparks via sourced network link.";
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
    headline: "5 of the Valkyries' 11 sponsors are AI and tech. No other team has more than 2.",
    foot: FOOT_MIX,
    draw: renderIndustryMix,
  },
  "repeat-buyers": {
    headlineHtml: `<span style="text-decoration:underline;text-decoration-color:${DRAW};text-underline-offset:8px;text-decoration-thickness:3px">Three</span> brands buy more than one team in this starter set.`,
    foot: FOOT_REPEAT,
    draw: renderRepeatBuyers,
  },
  "by-the-numbers": {
    headline: "By the numbers.",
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
  const copy = { ...spec };
  if (slide === "connectors") copy.headlinePx = frame().square ? 40 : 46;
  slideShell(copy);
}

requestAnimationFrame(() => {
  document.body.dataset.ready = "1";
});