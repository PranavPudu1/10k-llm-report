// app.js — tab routing, model table, approach cards, cost calculator.
// All data comes from pricing.js (window.MODELS) and approaches.js (window.APPROACHES, DEFAULT_SCENARIO).

// ─── Provider logos (inline SVG, recognizable but minimal) ──────────────────
const PROVIDER_LOGOS = {
  Anthropic: `<svg viewBox="0 0 100 100" aria-label="Anthropic"><rect width="100" height="100" rx="22" fill="#cc785c"/><path d="M30 72 L46 28 H54 L70 72 H62 L58.5 62 H41.5 L38 72 Z M44 55 H56 L50 38 Z" fill="#fff"/></svg>`,
  OpenAI:    `<svg viewBox="0 0 100 100" aria-label="OpenAI"><rect width="100" height="100" rx="22" fill="#000"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M50 28 L50 50 L69 61"/><path d="M50 50 L31 61"/><path d="M50 50 L50 72"/></g><circle cx="50" cy="50" r="22" stroke="#fff" stroke-width="3" fill="none"/></svg>`,
  Google:    `<svg viewBox="0 0 100 100" aria-label="Google"><rect width="100" height="100" rx="22" fill="#fff" stroke="#e0e0e0"/><path d="M70 50 a20 20 0 1 1 -6.5 -14.6 l-7 6.6 a11 11 0 1 0 4 12 H50 v-9 H70 a20 20 0 0 1 0 5z" fill="#4285f4"/><path d="M30 65 a20 20 0 0 1 0 -30" stroke="#34a853" stroke-width="6" fill="none"/><path d="M30 35 a20 20 0 0 1 17 -8" stroke="#fbbc05" stroke-width="6" fill="none"/><path d="M47 73 a20 20 0 0 1 -17 -8" stroke="#ea4335" stroke-width="6" fill="none"/></svg>`,
  xAI:       `<svg viewBox="0 0 100 100" aria-label="xAI"><rect width="100" height="100" rx="22" fill="#000"/><path d="M28 28 L72 72 M72 28 L28 72" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>`,
};

function renderLogoChip(provider) {
  return `<span class="logo-chip">${PROVIDER_LOGOS[provider] || ""}</span>`;
}

// ─── Tab routing ────────────────────────────────────────────────────────────
function initTabs() {
  // Single-page layout — no tabs. Make all panels visible.
  document.querySelectorAll(".panel").forEach(p => p.hidden = false);
}

// (Models table removed — model details surface inline in approach cards & calculator)

// ─── Approach cards ─────────────────────────────────────────────────────────
function renderApproachCards() {
  const grid = document.getElementById("approach-cards");
  grid.innerHTML = window.APPROACHES.map((a, i) => `
    <div class="approach-card">
      <div class="approach-card-header">
        <span class="approach-num">${i + 1}</span>
        <h3>${a.name}</h3>
      </div>
      <p class="approach-short">${a.short}</p>
      <p>${a.description}</p>
      <div class="approach-pros-cons">
        <div class="approach-pros">
          <h4>Strengths</h4>
          <ul>${a.pros.map(p => `<li>${p}</li>`).join("")}</ul>
        </div>
        <div class="approach-cons">
          <h4>Tradeoffs</h4>
          <ul>${a.cons.map(c => `<li>${c}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="approach-best"><strong>Best for:</strong> ${a.bestFor}</div>
    </div>
  `).join("");
}

// ─── Cost calculation ──────────────────────────────────────────────────────
function findModel(id) { return window.MODELS.find(m => m.id === id); }

function priceForStage(stage, scenario) {
  if (stage.flatCost != null) {
    return stage.flatCost; // per-doc
  }
  const m = findModel(stage.modelId);
  if (!m) return 0;
  const docTokens = scenario.wordsPer10K * window.WORDS_TO_TOKENS;
  // Apply long-context tier if input exceeds 200k tokens AND model has tiered pricing
  const useLongTier = stage.inputTokens > 200000 && m.priceInLong != null;
  const inRate = useLongTier ? m.priceInLong : m.priceIn;
  const outRate = useLongTier ? m.priceOutLong : m.priceOut;
  const cachedRate = m.priceCachedIn != null ? m.priceCachedIn : inRate * 0.1;
  let cost = (stage.inputTokens * inRate + stage.outputTokens * outRate) / 1e6;
  if (stage.cachedInputTokens) {
    cost += (stage.cachedInputTokens * cachedRate) / 1e6;
  }
  if (scenario.useBatch && m.batchDiscount) {
    cost *= m.batchDiscount;
  }
  return cost;
}

function modelCanRun(approach, model, scenario) {
  const docTokens = (scenario || window.DEFAULT_SCENARIO).wordsPer10K * window.WORDS_TO_TOKENS;
  if (approach.id === "long-context") {
    return model.contextK * 1000 >= docTokens + 8000; // doc + codebook + output headroom
  }
  return model.contextK * 1000 >= (approach.requiresContextK || 8) * 1000;
}

function computeApproachCost(approach, scenario, models) {
  const stages = approach.computeStages(scenario, models);
  const stageCosts = stages.map(s => ({
    name: s.name,
    modelId: s.modelId,
    cost: priceForStage(s, scenario),
    inputTokens: s.inputTokens || 0,
    cachedInputTokens: s.cachedInputTokens || 0,
    outputTokens: s.outputTokens || 0,
    calls: s.calls,
  }));
  const perDoc = stageCosts.reduce((sum, s) => sum + s.cost, 0);
  return { stages: stageCosts, perDoc, total: perDoc * scenario.numDocs };
}

// ─── Calculator UI ──────────────────────────────────────────────────────────
function initCalculator() {
  const approachSel = document.getElementById("approach-select");
  const primarySel = document.getElementById("primary-model-select");
  const filterSel = document.getElementById("filter-model-select");
  const filterCtl = document.getElementById("filter-model-control");
  const numDocs = document.getElementById("num-docs");
  const numDocsDisplay = document.getElementById("num-docs-display");
  const numDocsContext = document.getElementById("num-docs-context");
  const wordsRange = document.getElementById("words-per-doc");
  const wordsDisplay = document.getElementById("words-per-doc-display");
  const tokensDisplay = document.getElementById("tokens-per-doc-display");
  const spansRange = document.getElementById("spans-per-doc");
  const spansDisplay = document.getElementById("spans-per-doc-display");
  const useCaching = document.getElementById("use-caching");
  const useBatch = document.getElementById("use-batch");
  const summary = document.getElementById("cost-summary");

  // Populate dropdowns
  approachSel.innerHTML = window.APPROACHES
    .map(a => `<option value="${a.id}">${a.name}</option>`).join("");
  const modelOptions = window.MODELS
    .map(m => `<option value="${m.id}">${m.provider} — ${m.name} ($${m.priceIn.toFixed(2)} in / $${m.priceOut.toFixed(2)} out)</option>`)
    .join("");
  primarySel.innerHTML = modelOptions;
  filterSel.innerHTML = modelOptions;

  // Sensible defaults: batched-span + Sonnet 4.6, filter = Haiku 4.5
  approachSel.value = "batched-span";
  primarySel.value = "claude-sonnet-4-6";
  filterSel.value = "claude-haiku-4-5";

  function nf(n, d = 0) { return n.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }); }
  function money(n) {
    if (n >= 100) return "$" + nf(n, 0);
    if (n >= 1) return "$" + nf(n, 2);
    if (n >= 0.01) return "$" + nf(n, 3);
    return "$" + nf(n, 5);
  }

  function getScenario() {
    return {
      ...window.DEFAULT_SCENARIO,
      wordsPer10K: parseInt(wordsRange.value),
      spansPerDoc: parseInt(spansRange.value),
      numDocs: parseInt(numDocs.value),
      useCaching: useCaching.checked,
      useBatch: useBatch.checked,
    };
  }

  function update() {
    const scenario = getScenario();
    const approach = window.APPROACHES.find(a => a.id === approachSel.value);
    const primary = findModel(primarySel.value);

    // Show/hide filter dropdown based on approach
    const needsFilter = approach.requiresModels.includes("filter");
    filterCtl.style.display = needsFilter ? "" : "none";

    // Update display labels
    numDocsDisplay.textContent = scenario.numDocs.toLocaleString();
    numDocsContext.textContent =
      scenario.numDocs <= 60 ? "pilot scale" :
      scenario.numDocs <= 200 ? "expanded pilot" :
      scenario.numDocs <= 600 ? "production scale" : "large-scale";
    wordsDisplay.textContent = scenario.wordsPer10K.toLocaleString();
    tokensDisplay.textContent = Math.round(scenario.wordsPer10K * window.WORDS_TO_TOKENS).toLocaleString();
    spansDisplay.textContent = scenario.spansPerDoc.toLocaleString();
    document.getElementById("approach-blurb").textContent = approach.short;
    document.getElementById("primary-model-context").textContent =
      primary ? `Context: ${primary.contextK >= 1000 ? (primary.contextK/1000) + "M" : primary.contextK + "k"} tokens` : "";
    document.getElementById("combo-num-docs").textContent = scenario.numDocs.toLocaleString();

    // Check context fits
    const docTokens = scenario.wordsPer10K * window.WORDS_TO_TOKENS;
    let warning = "";
    if (approach.id === "long-context" && primary && primary.contextK * 1000 < docTokens + scenario.codebookTokens + 5000) {
      warning = `<div class="warning">⚠ ${primary.name}'s ${primary.contextK}k context is too small for a ${Math.round(docTokens).toLocaleString()}-token document plus codebook. Pick a model with ≥200k context, or use a different approach.</div>`;
    }

    // Compute cost
    const models = { primary: primarySel.value, filter: filterSel.value };
    const result = computeApproachCost(approach, scenario, models);

    summary.innerHTML = `
      <h3>${approach.name}${scenario.useBatch ? " · Batch API (50% off)" : ""}</h3>
      <div class="total">${money(result.total)}</div>
      <div class="per-doc">${money(result.perDoc)} per document × ${scenario.numDocs.toLocaleString()} docs</div>
      <div class="stages">
        ${result.stages.map(s => `
          <div class="stage-row">
            <span class="stage-name">${s.name}${s.modelId ? ` <span class="muted">— ${s.modelId}</span>` : ""} <span class="muted">(${s.calls.toLocaleString()} calls/doc)</span></span>
            <span class="stage-cost">${money(s.cost)}/doc</span>
          </div>
        `).join("")}
      </div>
      ${warning}
    `;

    renderComboTable(scenario, models);
  }

  function renderComboTable(scenario, models) {
    const tbody = document.querySelector("#combo-table tbody");
    const rows = [];
    for (const approach of window.APPROACHES) {
      for (const m of window.MODELS) {
        const fits = modelCanRun(approach, m, scenario);
        const result = computeApproachCost(approach, scenario, { primary: m.id, filter: models.filter });
        const totalIn = result.stages.reduce((s, x) => s + x.inputTokens, 0);
        const totalCachedIn = result.stages.reduce((s, x) => s + x.cachedInputTokens, 0);
        const totalOut = result.stages.reduce((s, x) => s + x.outputTokens, 0);
        rows.push({ approach, model: m, fits, total: result.total, perDoc: result.perDoc, totalIn, totalCachedIn, totalOut });
      }
    }
    rows.sort((a, b) => {
      if (a.fits !== b.fits) return a.fits ? -1 : 1;
      return a.total - b.total;
    });
    tbody.innerHTML = rows.map(r => `
      <tr class="${r.fits ? "" : "greyed"}">
        <td>${r.approach.name}</td>
        <td><span class="cell-provider">${renderLogoChip(r.model.provider)}${r.model.name}</span></td>
        <td class="right">${money(r.perDoc)}</td>
        <td class="right"><strong>${money(r.total)}</strong>${r.fits ? "" : " <span class=\"muted small\">— context too small</span>"}</td>
      </tr>
    `).join("");
  }

  // Wire up reactive listeners
  [approachSel, primarySel, filterSel].forEach(el => el.addEventListener("change", update));
  [numDocs, wordsRange, spansRange].forEach(el => el.addEventListener("input", update));
  [useCaching, useBatch].forEach(el => el.addEventListener("change", update));

  update();
}

// ─── Footer date ────────────────────────────────────────────────────────────
function initDates() {
  const date = window.PRICING_LAST_UPDATED || new Date().toISOString().slice(0, 10);
  ["pricing-date", "footer-pricing-date", "report-pricing-date"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = date;
  });
}

// ─── Bootstrap ──────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initDates();
  renderApproachCards();
  initCalculator();
});
