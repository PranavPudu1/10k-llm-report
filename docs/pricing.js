// Pricing data for all candidate models.
// All prices are USD per 1M tokens, standard tier (not batch, not flex).
// Sources fetched 2026-05-04. Click sourceUrl to verify before quoting.
//
// Fields:
//   provider:      "Anthropic" | "OpenAI" | "Google" | "xAI"
//   id:            API model identifier
//   name:          Display name
//   tier:          "frontier" | "mid" | "small" | "reasoning"
//   contextK:      Context window in thousands of tokens
//   priceIn:       Standard input price per 1M tokens, USD
//   priceCachedIn: Cached input price per 1M tokens, USD (null if not supported)
//   priceOut:      Standard output price per 1M tokens, USD
//   priceInLong:   Input price for >200k token requests (some Gemini/OpenAI models tier this); null = same as priceIn
//   priceOutLong:  Output price for >200k token requests; null = same as priceOut
//   batchDiscount: Multiplier applied to both in/out for Batch API (e.g. 0.5 = 50% off); null = no batch
//   notes:         One-line caveat / strength
//   sourceUrl:     Verifiable pricing page

window.MODELS = [
  // ─── Anthropic ────────────────────────────────────────────────────────────
  {
    provider: "Anthropic", id: "claude-opus-4-7", name: "Claude Opus 4.7", tier: "frontier",
    contextK: 1000, priceIn: 5.00, priceCachedIn: 0.50, priceOut: 25.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Frontier reasoning. New tokenizer may use ~35% more tokens for the same text.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "Anthropic", id: "claude-opus-4-6", name: "Claude Opus 4.6", tier: "frontier",
    contextK: 1000, priceIn: 5.00, priceCachedIn: 0.50, priceOut: 25.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Frontier reasoning, prior generation. Supports Fast Mode (6× standard pricing).",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "Anthropic", id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6", tier: "mid",
    contextK: 1000, priceIn: 3.00, priceCachedIn: 0.30, priceOut: 15.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Best Claude price/performance. 1M context at standard pricing.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "Anthropic", id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5", tier: "mid",
    contextK: 200, priceIn: 3.00, priceCachedIn: 0.30, priceOut: 15.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Prior Sonnet generation, identical pricing.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "Anthropic", id: "claude-haiku-4-5", name: "Claude Haiku 4.5", tier: "small",
    contextK: 200, priceIn: 1.00, priceCachedIn: 0.10, priceOut: 5.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Fast and cheap. Good fit for filter/rerank stages.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "Anthropic", id: "claude-haiku-3-5", name: "Claude Haiku 3.5", tier: "small",
    contextK: 200, priceIn: 0.80, priceCachedIn: 0.08, priceOut: 4.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheaper than Haiku 4.5 but older capabilities.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  // ─── OpenAI ───────────────────────────────────────────────────────────────
  {
    provider: "OpenAI", id: "gpt-5.5", name: "GPT-5.5", tier: "frontier",
    contextK: 400, priceIn: 5.00, priceCachedIn: 0.50, priceOut: 30.00,
    priceInLong: 10.00, priceOutLong: 45.00, batchDiscount: 0.5,
    notes: "Latest flagship. Long-context (>X tokens) doubles input price.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5.4", name: "GPT-5.4", tier: "frontier",
    contextK: 400, priceIn: 2.50, priceCachedIn: 0.25, priceOut: 15.00,
    priceInLong: 5.00, priceOutLong: 22.50, batchDiscount: 0.5,
    notes: "Strong frontier model at half the GPT-5.5 price.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5.4-mini", name: "GPT-5.4 mini", tier: "mid",
    contextK: 400, priceIn: 0.75, priceCachedIn: 0.075, priceOut: 4.50,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Newest mid-tier. Strong successor to GPT-4.1-mini.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5.4-nano", name: "GPT-5.4 nano", tier: "small",
    contextK: 400, priceIn: 0.20, priceCachedIn: 0.02, priceOut: 1.25,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheapest GPT-5.4 family. Filter/rerank candidate.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5", name: "GPT-5", tier: "frontier",
    contextK: 400, priceIn: 1.25, priceCachedIn: 0.125, priceOut: 10.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Original GPT-5 release. Cheaper than GPT-5.4/5.5; the PDF named this as a candidate.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5-mini", name: "GPT-5 mini", tier: "mid",
    contextK: 400, priceIn: 0.25, priceCachedIn: 0.025, priceOut: 2.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Excellent price/performance. Often the right default.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-5-nano", name: "GPT-5 nano", tier: "small",
    contextK: 400, priceIn: 0.05, priceCachedIn: 0.005, priceOut: 0.40,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheapest OpenAI listed. Filter stage; possibly classifier on simple spans.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-4.1", name: "GPT-4.1", tier: "mid",
    contextK: 1000, priceIn: 2.00, priceCachedIn: 0.50, priceOut: 8.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Long-context (1M) flagship of 4.x family. Good for whole-doc passes.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-4.1-mini", name: "GPT-4.1 mini", tier: "mid",
    contextK: 1000, priceIn: 0.40, priceCachedIn: 0.10, priceOut: 1.60,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Researchers' baseline candidate per the PDF. 1M context at this price is striking.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-4.1-nano", name: "GPT-4.1 nano", tier: "small",
    contextK: 1000, priceIn: 0.10, priceCachedIn: 0.025, priceOut: 0.40,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheap with 1M context. Strong filter-stage candidate.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-4o", name: "GPT-4o", tier: "mid",
    contextK: 128, priceIn: 2.50, priceCachedIn: 1.25, priceOut: 10.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "128k context — too small for long-context whole-10-K (~67–93k tokens leaves no codebook headroom).",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "gpt-4o-mini", name: "GPT-4o mini", tier: "small",
    contextK: 128, priceIn: 0.15, priceCachedIn: 0.075, priceOut: 0.60,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Very cheap, but 128k context limits long-context approach.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "o3", name: "o3", tier: "reasoning",
    contextK: 200, priceIn: 2.00, priceCachedIn: 0.50, priceOut: 8.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Reasoning model — overkill for classification, but useful for the strength score.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "OpenAI", id: "o4-mini", name: "o4-mini", tier: "reasoning",
    contextK: 200, priceIn: 1.10, priceCachedIn: 0.275, priceOut: 4.40,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheap reasoning. Could replace strong classifier with explanations.",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
  },

  // ─── Google ───────────────────────────────────────────────────────────────
  {
    provider: "Google", id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro (preview)", tier: "frontier",
    contextK: 1000, priceIn: 2.00, priceCachedIn: 0.20, priceOut: 12.00,
    priceInLong: 4.00, priceOutLong: 18.00, batchDiscount: 0.5,
    notes: "Latest Gemini. Tiered pricing above 200k input tokens.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    provider: "Google", id: "gemini-3.1-flash-lite-preview", name: "Gemini 3.1 Flash-Lite (preview)", tier: "small",
    contextK: 1000, priceIn: 0.25, priceCachedIn: 0.025, priceOut: 1.50,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Newer cheap tier. Good for filter stage.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    provider: "Google", id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", tier: "frontier",
    contextK: 1000, priceIn: 1.25, priceCachedIn: 0.125, priceOut: 10.00,
    priceInLong: 2.50, priceOutLong: 15.00, batchDiscount: 0.5,
    notes: "1M context at $1.25/M input is a sweet spot for whole-10-K passes.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    provider: "Google", id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", tier: "mid",
    contextK: 1000, priceIn: 0.30, priceCachedIn: 0.03, priceOut: 2.50,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheap with 1M context. Strong long-context candidate.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    provider: "Google", id: "gemini-2.5-flash-lite", name: "Gemini 2.5 Flash-Lite", tier: "small",
    contextK: 1000, priceIn: 0.10, priceCachedIn: 0.01, priceOut: 0.40,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheapest Gemini. Filter stage / first-pass labeling.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // ─── xAI ──────────────────────────────────────────────────────────────────
  {
    provider: "xAI", id: "grok-4.3", name: "Grok 4.3", tier: "frontier",
    contextK: 1000, priceIn: 1.25, priceCachedIn: null, priceOut: 2.50,
    priceInLong: 2.50, priceOutLong: 5.00, batchDiscount: 0.5,
    notes: "Aggressive output pricing ($2.50/M out). Tiered above 200k tokens.",
    sourceUrl: "https://docs.x.ai/developers/models",
  },
  {
    provider: "xAI", id: "grok-4", name: "Grok 4", tier: "frontier",
    contextK: 256, priceIn: 3.00, priceCachedIn: null, priceOut: 15.00,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Older flagship. More expensive than Grok 4.3 — only pick if benchmarks demand it.",
    sourceUrl: "https://docs.x.ai/developers/models",
  },
  {
    provider: "xAI", id: "grok-4.1-fast", name: "Grok 4.1 Fast", tier: "small",
    contextK: 256, priceIn: 0.20, priceCachedIn: null, priceOut: 0.50,
    priceInLong: null, priceOutLong: null, batchDiscount: 0.5,
    notes: "Cheapest xAI option. Filter stage candidate.",
    sourceUrl: "https://docs.x.ai/developers/models",
  },
];

window.PRICING_LAST_UPDATED = "2026-05-04";
