const NAVY = "#002882";
const BG = "#E8EEFA";
const LINE = "#C9D5EE";
const MUTED = "#5B6B8C";
const DRAW = "#D9603A";

const IND = {
  F: { name: "Finance & Insurance", color: "#002882" },
  H: { name: "Healthcare & Pharma", color: "#4FA3D1" },
  C: { name: "Consumer, Beauty & Retail", color: "#F08A66" },
  A: { name: "AI & Enterprise Tech", color: "#C9941A" },
  O: { name: "Auto, Energy, Media & Other", color: "#64748B" },
};
const INDS = ["F", "H", "C", "A", "O"];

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

const { network, layouts, wnbaDeals } = WF_DATA;

const propsGlobal = new Map();
network.edges.forEach((e) => {
  if (!propsGlobal.has(e.sponsor)) propsGlobal.set(e.sponsor, new Set());
  propsGlobal.get(e.sponsor).add(e.property);
});

const WNBA_TEAMS = new Set(TEAM_ORDER);

function legendHTML() {
  return `<div class="wf-legend">${INDS.map(
    (k) =>
      `<span><span class="wf-swatch" style="background:${IND[k].color}"></span>${IND[k].name}</span>`
  ).join("")}</div>`;
}

function controlsHTML(id, groups) {
  return `<div class="wf-controls wf-controls-${id}">
    <div class="wf-field"><label for="${id}-league">League</label>
      <select id="${id}-league"><option value="all">All leagues</option>
      ${groups.map((g) => `<option value="${g}">${g}</option>`).join("")}
      </select></div>
    <div class="wf-field"><label for="${id}-ind">Industry</label>
      <select id="${id}-ind"><option value="all">All industries</option>
      ${INDS.map((k) => `<option value="${k}">${IND[k].name}</option>`).join("")}
      </select></div>
    <div class="wf-field wf-scope-wrap"><label>Scope</label>
      <div class="wf-scope" role="group">
        <button type="button" data-scope="multi" aria-pressed="true">Sponsors on 2+ properties</button>
        <button type="button" data-scope="all" aria-pressed="false">All sponsors</button>
      </div></div>
  </div>`;
}

function measureText(text, size, bold = false) {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${bold ? 600 : 400} ${size}px Inter, system-ui, sans-serif`;
  return ctx.measureText(text).width;
}

function wrapLabel(label, maxWidth, size, bold = false) {
  if (measureText(label, size, bold) <= maxWidth) return [label];
  const words = label.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measureText(next, size, bold) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  return [lines[0], lines.slice(1).join(" ").slice(0, 20) + "…"];
}

function nlRadius(id, compact) {
  const name = id.slice(2);
  if (id.startsWith("p:")) {
    if (WNBA_TEAMS.has(name)) return compact ? 13 : 19;
    if (name === "WNBA league") return compact ? 20 : 30;
    return compact ? 17 : 26;
  }
  const count = propsGlobal.get(name)?.size ?? 1;
  return compact ? 4 + Math.sqrt(count) * 2.3 : 5 + Math.sqrt(count) * 3.2;
}

function filterEdges(edges, league, ind, scope) {
  let base = edges.filter(
    (e) => (league === "all" || e.property_group === league) && (ind === "all" || e.industry === ind)
  );
  if (scope === "multi") {
    base = base.filter((e) => (propsGlobal.get(e.sponsor)?.size ?? 0) >= 2);
  }
  return base;
}

function initNetwork() {
  const root = d3.select("#network-root");
  root.html(
    controlsHTML("net", network.property_groups) +
      legendHTML() +
      '<div class="wf-meta">Larger sponsor circles back more properties. Dashed lines are practice facility naming.</div>' +
      '<div class="wf-graph-panel"><div id="net-chart"></div><div id="net-detail"></div></div>' +
      '<div class="wf-meta" id="net-count"></div>'
  );

  const urlScope = new URLSearchParams(location.search).get("scope");
  const state = {
    league: "all",
    ind: "all",
    scope: urlScope === "all" ? "all" : "multi",
    picked: null,
    hover: null,
  };
  root.selectAll(".wf-scope button").attr("aria-pressed", (d, i, n) => n[i].dataset.scope === state.scope);

  function render() {
    const panel = d3.select("#net-chart");
    panel.html("");
    const edges = filterEdges(network.edges, state.league, state.ind, state.scope);
    const sponsors = [...new Set(edges.map((e) => e.sponsor))];
    const props = network.prop_order.filter((p) => edges.some((e) => e.property === p));
    const ids = [...props.map((p) => `p:${p}`), ...sponsors.map((s) => `s:${s}`)];
    if (!edges.length) {
      panel.append("p").attr("class", "wf-meta").text("No sourced link matches these filters.");
      d3.select("#net-count").text("");
      d3.select("#net-detail").html("");
      return;
    }

    const wrap = panel.node();
    const width = Math.min(1100, Math.max(280, wrap.clientWidth || 320));
    const compact = width < 720;
    const layoutKey = (compact ? "mobile" : "desktop") + (state.scope === "all" ? "All" : "Multi");
    const layout = layouts.layouts[layoutKey];
    const displayWidth = compact ? Math.min(width, 480) : width;
    const scale = displayWidth / layout.w;
    const height = layout.h * scale;
    const labelSize = compact ? 11 : 13;
    const lineHeight = compact ? 13 : 16;
    const labelData = layouts.labels;

    const svg = panel
      .append("svg")
      .attr("viewBox", `0 0 ${displayWidth} ${height}`)
      .attr("width", "100%")
      .style("max-width", `${displayWidth}px`)
      .style("display", "block")
      .style("margin", "0 auto")
      .attr("role", "img")
      .attr("aria-label", "Sponsor network");

    const xy = (id) => {
      const p = layout.pos[id];
      return [p[0] * scale, p[1] * scale];
    };

    const active = state.picked || state.hover;
    const connected = new Set();
    if (active) {
      connected.add(active);
      edges.forEach((e) => {
        if (`s:${e.sponsor}` === active || `p:${e.property}` === active) {
          connected.add(`s:${e.sponsor}`);
          connected.add(`p:${e.property}`);
        }
      });
    }

    const isPermanent = (id) => id.startsWith("p:") || (propsGlobal.get(id.slice(2))?.size ?? 0) >= 2;

    svg
      .append("rect")
      .attr("width", displayWidth)
      .attr("height", height)
      .attr("fill", "#fff")
      .on("click", () => {
        state.picked = null;
        state.hover = null;
        render();
      });

    const edgeG = svg.append("g");
    edges.forEach((e, i) => {
      const a = `s:${e.sponsor}`;
      const b = `p:${e.property}`;
      if (!layout.pos[a] || !layout.pos[b]) return;
      const p = xy(a);
      const q = xy(b);
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const len = Math.hypot(dx, dy) || 1;
      const ra = nlRadius(a, compact) * (compact ? 1 : Math.min(1.15, Math.max(0.78, scale)));
      const rb = nlRadius(b, compact) * (compact ? 1 : Math.min(1.15, Math.max(0.78, scale)));
      const highlighted =
        active && (a === active || b === active);
      edgeG
        .append("line")
        .attr("x1", p[0] + (dx / len) * ra)
        .attr("y1", p[1] + (dy / len) * ra)
        .attr("x2", q[0] - (dx / len) * rb)
        .attr("y2", q[1] - (dy / len) * rb)
        .attr("stroke", highlighted ? NAVY : IND[e.industry].color)
        .attr("stroke-width", highlighted ? 2.8 : state.scope === "all" && (propsGlobal.get(e.sponsor)?.size ?? 0) < 2 ? 1 : 1.5)
        .attr("stroke-dasharray", e.link_kind === "facility" ? "5 4" : null)
        .attr("opacity", active ? (highlighted ? 1 : 0.1) : state.scope === "all" && (propsGlobal.get(e.sponsor)?.size ?? 0) < 2 ? 0.35 : 0.55);
    });

    if (ids.includes("p:WNBA league")) {
      const hub = xy("p:WNBA league");
      const r = nlRadius("p:WNBA league", compact);
      const labKey = (compact ? "m:" : "d:") + "WNBA league";
      const ls = labelData[labKey] || ["WNBA league"];
      const fs = labelSize;
      const yLabel = hub[1] + r + fs + 2;
      const half = Math.max(...ls.map((l) => measureText(l, fs, true))) / 2;
      const cx = hub[0];
      const cy = (hub[1] - r + yLabel + (ls.length - 1) * lineHeight) / 2;
      const rx = Math.max(r + 10, half * 1.35);
      const ry = (yLabel + (ls.length - 1) * lineHeight - (hub[1] - r)) * 0.66 + 4;
      svg
        .append("path")
        .attr(
          "d",
          `M ${cx - rx * 0.15} ${cy - ry} C ${cx + rx * 1.25} ${cy - ry * 1.12}, ${cx + rx * 1.2} ${cy + ry * 1.05}, ${cx + rx * 0.05} ${cy + ry} C ${cx - rx * 1.2} ${cy + ry * 1.08}, ${cx - rx * 1.2} ${cy - ry * 0.95}, ${cx + rx * 0.2} ${cy - ry * 0.96}`
        )
        .attr("fill", "none")
        .attr("stroke", DRAW)
        .attr("stroke-width", 2)
        .attr("stroke-linecap", "round");
    }

    const nodeG = svg.append("g");
    ids.forEach((id) => {
      if (!layout.pos[id]) return;
      const p = xy(id);
      const property = id.startsWith("p:");
      const r =
        nlRadius(id, compact) * (compact ? Math.min(1.3, scale) : Math.min(1.15, Math.max(0.78, scale)));
      const industry = property ? null : edges.find((e) => e.sponsor === id.slice(2))?.industry || "O";
      const g = nodeG
        .append("g")
        .attr("data-node", id)
        .style("cursor", "pointer")
        .attr("opacity", !active || connected.has(id) ? 1 : 0.28)
        .on("click", (ev) => {
          ev.stopPropagation();
          state.picked = state.picked === id ? null : id;
          state.hover = null;
          render();
        })
        .on("pointerenter", () => {
          state.hover = id;
          render();
        })
        .on("pointerleave", () => {
          state.hover = null;
          render();
        });

      g.append("circle").attr("cx", p[0]).attr("cy", p[1]).attr("r", Math.max(r + 3, compact ? 10 : 12)).attr("fill", "transparent");
      if (state.picked === id) {
        g.append("circle").attr("cx", p[0]).attr("cy", p[1]).attr("r", r + 4).attr("fill", "none").attr("stroke", NAVY).attr("stroke-width", 1.5);
      }
      g.append("circle")
        .attr("cx", p[0])
        .attr("cy", p[1])
        .attr("r", r)
        .attr("fill", property ? (WNBA_TEAMS.has(id.slice(2)) ? "#fff" : BG) : IND[industry].color)
        .attr("stroke", property ? NAVY : "#fff")
        .attr("stroke-width", property ? 2.2 : 1.5);

      if (isPermanent(id)) {
        const labKey = (compact ? "m:" : "d:") + id.slice(2);
        const ls = labelData[labKey] || [id.slice(2)];
        const fs = labelSize;
        const half = Math.max(...ls.map((l) => measureText(l, fs, property))) / 2;
        const x = Math.max(half + 2, Math.min(displayWidth - half - 2, p[0]));
        const y = p[1] + r + fs + 2;
        const text = g
          .append("text")
          .attr("x", x)
          .attr("y", y)
          .attr("text-anchor", "middle")
          .attr("font-size", fs)
          .attr("font-weight", property ? 600 : 500)
          .attr("fill", NAVY)
          .attr("stroke", "#fff")
          .attr("stroke-width", 3.5)
          .attr("paint-order", "stroke")
          .attr("opacity", !active || connected.has(id) ? 1 : 0.4);
        ls.forEach((line, i) => text.append("tspan").attr("x", x).attr("y", y + i * lineHeight).text(line));
      } else if (active === id) {
        const name = id.slice(2);
        const ls = wrapLabel(name, Math.max(120, displayWidth - 40), 12, true);
        const tw = Math.min(displayWidth - 8, Math.max(...ls.map((l) => measureText(l, 12, true))) + 24);
        const th = ls.length * 16 + 12;
        const tipX = Math.max(4, Math.min(displayWidth - tw - 4, p[0] - tw / 2));
        const tipY = p[1] < height / 2 ? height - th - 4 : 4;
        const tip = svg.append("g").attr("pointer-events", "none");
        tip.append("rect").attr("x", tipX).attr("y", tipY).attr("width", tw).attr("height", th).attr("rx", 7).attr("fill", "#fff").attr("stroke", NAVY);
        const t = tip.append("text").attr("x", tipX + tw / 2).attr("y", tipY + 18).attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 600).attr("fill", NAVY);
        ls.forEach((line, i) => t.append("tspan").attr("x", tipX + tw / 2).attr("y", tipY + 18 + i * 16).text(line));
      }
    });

    d3.select("#net-count").text(
      `${ids.length} nodes (${sponsors.length} sponsors, ${props.length} leagues and teams) and ${edges.length} links in this view.`
    );

    const detail = d3.select("#net-detail");
    if (!state.picked) {
      detail.html("");
      return;
    }
    const name = state.picked.slice(2);
    const related = edges.filter(
      (e) => `s:${e.sponsor}` === state.picked || `p:${e.property}` === state.picked
    );
    const industry =
      state.picked.startsWith("s:")
        ? IND[related[0]?.industry || "O"].name
        : [...new Set(related.map((e) => IND[e.industry].name))].join(", ");
    detail.html(`<div class="wf-detail"><h3>${name}</h3>
      <div>${state.picked.startsWith("s:") ? "Industry: " : "Sponsor industries: "}${industry}</div>
      <div class="wf-detail-grid">${related
        .map(
          (e) => `<div class="wf-detail-row"><strong>${state.picked.startsWith("s:") ? e.property : e.sponsor}</strong>
          <div>${e.role}${e.link_kind === "facility" ? ". Practice facility naming." : "."}</div>
          <div class="wf-meta">Source: <a href="${e.source_url}" target="_blank" rel="noopener">${e.source_name}</a>. As of ${e.as_of}.</div></div>`
        )
        .join("")}</div></div>`);
  }

  root.selectAll(".wf-scope button").on("click", function () {
    state.scope = this.dataset.scope;
    root.selectAll(".wf-scope button").attr("aria-pressed", (d, i, n) => n[i] === this);
    state.picked = null;
    render();
  });
  root.select("#net-league").on("change", function () {
    state.league = this.value;
    state.picked = null;
    render();
  });
  root.select("#net-ind").on("change", function () {
    state.ind = this.value;
    state.picked = null;
    render();
  });

  const ro = new ResizeObserver(() => render());
  ro.observe(root.node());
  render();
}

function initMix() {
  const root = d3.select("#mix-root");
  root.html(legendHTML() + '<div id="mix-chart" class="wf-graph-panel"></div>');
  const max = d3.max(TEAM_ORDER, (t) => wnbaDeals.filter((d) => d.team === t).length) || 1;

  function render() {
    const panel = d3.select("#mix-chart");
    panel.html("");
    const width = Math.max(280, panel.node().clientWidth || 320);
    const rowH = 32;
    const margin = { top: 8, right: 36, bottom: 8, left: Math.min(180, width * 0.42) };
    const barW = width - margin.left - margin.right;
    const height = margin.top + margin.bottom + TEAM_ORDER.length * rowH;

    const svg = panel.append("svg").attr("width", width).attr("height", height);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    TEAM_ORDER.forEach((team, i) => {
      const deals = wnbaDeals.filter((d) => d.team === team);
      const y = i * rowH + 4;
      g.append("text")
        .attr("x", -8)
        .attr("y", y + 16)
        .attr("text-anchor", "end")
        .attr("font-size", width < 400 ? 11 : 13)
        .attr("font-weight", 600)
        .text(team.replace("Golden State ", "G.S. ").replace("Las Vegas ", "L.V. "));

      const x = d3.scaleLinear().domain([0, max]).range([0, barW]);
      let x0 = 0;
      INDS.forEach((k) => {
        const n = deals.filter((d) => d.ind === k).length;
        if (!n) return;
        const w = x(n);
        g.append("rect")
          .attr("x", x0)
          .attr("y", y)
          .attr("width", w)
          .attr("height", 22)
          .attr("fill", IND[k].color)
          .append("title")
          .text(`${IND[k].name}: ${n}`);
        if (w > 16) {
          g.append("text")
            .attr("x", x0 + w / 2)
            .attr("y", y + 15)
            .attr("text-anchor", "middle")
            .attr("fill", "#fff")
            .attr("font-size", 11)
            .attr("font-weight", 600)
            .text(n);
        }
        x0 += w;
      });
      g.append("text")
        .attr("x", barW + 6)
        .attr("y", y + 15)
        .attr("font-family", "IBM Plex Mono, monospace")
        .attr("font-size", 11)
        .text(deals.length);
    });
  }

  new ResizeObserver(render).observe(root.node());
  render();
}

function initMatrix() {
  const root = d3.select("#matrix-root");
  root.html(legendHTML() + '<div id="matrix-chart" class="wf-graph-panel"></div>');
  const codes = TEAM_ORDER.map((t) => wnbaDeals.find((d) => d.team === t)?.code || t.slice(0, 3).toUpperCase());
  const brands = [...new Set(wnbaDeals.map((d) => d.brand))].sort(
    (a, b) => wnbaDeals.filter((d) => d.brand === b).length - wnbaDeals.filter((d) => d.brand === a).length || a.localeCompare(b)
  );

  function render() {
    const panel = d3.select("#matrix-chart");
    panel.html("");
    const width = Math.max(320, panel.node().clientWidth || 360);
    const cell = width < 480 ? 28 : 34;
    const margin = { top: 28, left: Math.min(200, width * 0.38) };
    const height = margin.top + brands.length * cell + 8;
    const svg = panel
      .append("svg")
      .attr("width", Math.max(width, margin.left + codes.length * cell + 20))
      .attr("height", height);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    codes.forEach((c, i) => {
      g.append("text")
        .attr("x", i * cell + cell / 2)
        .attr("y", -8)
        .attr("text-anchor", "middle")
        .attr("font-family", "IBM Plex Mono, monospace")
        .attr("font-size", 11)
        .text(c);
    });

    brands.forEach((brand, ri) => {
      const multi = wnbaDeals.filter((d) => d.brand === brand).length > 1;
      g.append("text")
        .attr("x", -8)
        .attr("y", ri * cell + cell / 2 + 4)
        .attr("text-anchor", "end")
        .attr("font-size", 12)
        .attr("font-weight", multi ? 700 : 400)
        .text(brand.length > 22 ? brand.slice(0, 20) + "…" : brand);
      TEAM_ORDER.forEach((team, ci) => {
        const d = wnbaDeals.find((x) => x.brand === brand && x.team === team);
        g.append("rect")
          .attr("x", ci * cell)
          .attr("y", ri * cell)
          .attr("width", cell - 4)
          .attr("height", cell - 4)
          .attr("rx", 6)
          .attr("fill", d ? IND[d.ind].color : BG)
          .append("title")
          .text(d ? `${brand}, ${team}: ${d.place}` : "");
      });
    });
  }

  new ResizeObserver(render).observe(root.node());
  render();
}

const EXPORT_COPY = {
  network: {
    head: "Most brands stick with one corner of women's sports. A few connect the leagues.",
    so: "Only a short list spans WNBA, Unrivaled, NWSL, and more. Lines are reported partnerships, not dollars.",
    foot: "Sources: Who Funds deals.csv and data/network_links.csv. Reported links with public URLs.",
  },
  mix: {
    head: "Each WNBA team sells sponsorships to a different industry mix.",
    so: "Finance and healthcare show up often, but no single industry owns every roster in this set.",
    foot: "Sources: Who Funds deals.csv (eight WNBA teams, checked Dec 19, 2026). Deal counts.",
  },
  matrix: {
    head: "Who sponsors which team in the Who Funds starter set.",
    so: "Most cells are one team only. Repeat names stand out fast.",
    foot: "Sources: Who Funds deals.csv rows WF-019 to WF-077. Hover the interactive matrix for placements.",
  },
};

function buildExportFrame(view, format) {
  const frame = document.getElementById("export-frame");
  frame.hidden = false;
  frame.classList.toggle("square", format === "1080x1080");
  const copy = EXPORT_COPY[view];
  frame.innerHTML = `<div class="wf-exp-label">WHO FUNDS</div>
    <div class="wf-exp-head">${copy.head}</div>
    <div class="wf-exp-so">${copy.so}</div>
    <div class="wf-exp-chart" id="export-chart-mount"></div>
    <div class="wf-exp-foot">${copy.foot}<span class="wf-exp-handle">@beatrizdotpage</span></div>`;
  return frame;
}

function runExportPreview() {
  const params = new URLSearchParams(location.search);
  const view = params.get("export");
  const format = params.get("format") || "1080x1350";
  if (!view || !EXPORT_COPY[view]) return;
  document.body.classList.add("wf-export-only");
  const section = document.getElementById(view === "network" ? "network" : view === "mix" ? "mix" : "matrix");
  section.classList.add("wf-export-target");
  buildExportFrame(view, format);
  const mount = document.getElementById("export-chart-mount");
  const src = section.querySelector("svg");
  if (src && mount) {
    mount.appendChild(src.cloneNode(true));
  }
  document.getElementById("export-frame").hidden = false;
}

initNetwork();
initMix();
initMatrix();
if (new URLSearchParams(location.search).get("export")) {
  requestAnimationFrame(() => setTimeout(runExportPreview, 400));
}