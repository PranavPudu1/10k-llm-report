// Approach definitions. Each approach has a computeStages(scenario, models) function
// that returns an array of stages. Each stage is:
//   { name, modelId, calls, inputTokens, cachedInputTokens, outputTokens }
// for ONE 10-K document. The app multiplies by numDocs and sums to get total cost.
//
// Scenario fields (set in the Cost Analysis tab):
//   wordsPer10K       50000–70000  (50k–70k word range from the user / validated by research)
//   spansPerDoc       ~150         (sentences passing the AI-keyword filter)
//   spanTokens        ~200         (avg sentence + small window in tokens)
//   codebookTokens    ~3000        (4×6 taxonomy + few-shot examples in the prompt)
//   outputPerSpan     ~80          (category + subcategory + strength + brief rationale)
//   useCaching        boolean      (enables prompt caching for repeated codebook)
//   batchedSpansPerCall 20         (only for the batched-span approach)
//   filterPassRate    0.33         (fraction surviving stage 1 in two-stage approach)

window.WORDS_TO_TOKENS = 1.33;

window.APPROACHES = [
  // ─── 1. PDF span-level pipeline ──────────────────────────────────────────
  {
    id: "pdf-span",
    name: "Span-level classification (PDF pipeline)",
    short: "BM25 keyword filter → classify each surviving span individually",
    description:
      "The researchers' planned pipeline. AI-keyword filter (BM25) selects candidate sentences, " +
      "then the LLM classifies each one against the 4×6 taxonomy. Each call sends one span + the " +
      "codebook and gets back one structured label.",
    pros: [
      "Cheapest input volume — only AI-relevant text reaches the LLM",
      "Easy to debug; each label is traceable to one prompt",
      "Works with small-context models (gpt-4o-mini, Haiku 3.5)",
      "Supports prompt caching of the codebook across the 150 calls per doc",
    ],
    cons: [
      "Many small API calls (~150 per 10-K) — high latency and rate-limit pressure",
      "Output volume is 150× per doc, not 1×",
      "Each span loses cross-sentence context (the PDF asks if 20-sentence window is enough)",
    ],
    bestFor: "Rigorous, debuggable labeling at small-to-medium scale; works with any model.",
    requiresContextK: 8,
    requiresModels: ["primary"],
    computeStages(s, models) {
      const N = s.spansPerDoc;
      const perCallInput = s.spanTokens + s.codebookTokens;
      if (s.useCaching) {
        return [{
          name: "Classify each span",
          modelId: models.primary,
          calls: N,
          inputTokens: N * s.spanTokens + s.codebookTokens, // codebook paid once
          cachedInputTokens: (N - 1) * s.codebookTokens,    // cached on N-1 subsequent calls
          outputTokens: N * s.outputPerSpan,
        }];
      }
      return [{
        name: "Classify each span",
        modelId: models.primary,
        calls: N,
        inputTokens: N * perCallInput,
        cachedInputTokens: 0,
        outputTokens: N * s.outputPerSpan,
      }];
    },
  },

  // ─── 2. Long-context single-shot ─────────────────────────────────────────
  {
    id: "long-context",
    name: "Long-context single-shot",
    short: "Feed the entire 10-K + codebook in one call, get back a JSON list",
    description:
      "Send the full 10-K (~67–93k tokens at 50–70k words) plus the codebook to a long-context " +
      "model. The model extracts spans AND classifies them in one structured-output call. The PDF " +
      "lists this as an option but flags lower control / debuggability.",
    pros: [
      "One call per doc — minimal latency, no rate-limit thrash",
      "Model has the entire document context (no span boundary issues)",
      "Cheapest output volume (~4k tokens per doc instead of 150 × 80)",
    ],
    cons: [
      "Massive input per call (67–93k tokens)",
      "Requires 200k+ context model — eliminates GPT-4o, GPT-4o mini",
      "Harder to debug — model decides which spans to surface",
      "Some models charge tiered prices above 200k tokens",
    ],
    bestFor: "Fast turnaround with a strong long-context model (Sonnet 4.6, GPT-4.1, Gemini 2.5 Pro).",
    requiresContextK: 128,
    requiresModels: ["primary"],
    computeStages(s, models) {
      const docTokens = Math.round(s.wordsPer10K * window.WORDS_TO_TOKENS);
      return [{
        name: "Whole-doc extract + classify",
        modelId: models.primary,
        calls: 1,
        inputTokens: docTokens + s.codebookTokens,
        cachedInputTokens: 0, // each doc's body is unique, codebook reuse across docs is the gain (modeled at scale)
        outputTokens: 4000, // structured JSON list of all found spans
        codebookCacheableAcrossDocs: true,
      }];
    },
  },

  // ─── 3. Two-stage cheap-then-strong ──────────────────────────────────────
  {
    id: "two-stage",
    name: "Two-stage cheap → strong",
    short: "Cheap model filters AI-relevance, strong model classifies survivors",
    description:
      "Stage 1: a cheap model (Haiku 4.5, GPT-5-nano, Gemini Flash-Lite) does a yes/no AI-relevance " +
      "check on every keyword-hit span. Stage 2: only the ~33% that pass go to the strong model for " +
      "full taxonomy classification. Often 5–10× cheaper than running the strong model on everything.",
    pros: [
      "Strong model only sees ~50 spans per doc instead of 150",
      "Two cheap models can disagree on edge cases — useful signal",
      "Stage 1 is parallelizable and fast",
    ],
    cons: [
      "Two pipelines to build, debug, and prompt-engineer",
      "Stage 1 false-negatives are silently lost (no retry)",
      "Quality depends on stage-1 cheap model's recall",
    ],
    bestFor: "Production scale where strong-model spend dominates.",
    requiresContextK: 8,
    requiresModels: ["filter", "primary"],
    computeStages(s, models) {
      const N = s.spansPerDoc;
      const survivors = Math.round(N * s.filterPassRate);
      const filterCodebook = 1000; // tiny "is this about AI risk/mitigation? yes/no" prompt
      const classifyCodebook = s.codebookTokens;
      return [
        {
          name: "Stage 1: relevance filter (cheap)",
          modelId: models.filter,
          calls: N,
          inputTokens: s.useCaching ? N * s.spanTokens + filterCodebook : N * (s.spanTokens + filterCodebook),
          cachedInputTokens: s.useCaching ? (N - 1) * filterCodebook : 0,
          outputTokens: N * 5, // "yes" / "no"
        },
        {
          name: "Stage 2: classify survivors (strong)",
          modelId: models.primary,
          calls: survivors,
          inputTokens: s.useCaching ? survivors * s.spanTokens + classifyCodebook : survivors * (s.spanTokens + classifyCodebook),
          cachedInputTokens: s.useCaching ? Math.max(0, (survivors - 1)) * classifyCodebook : 0,
          outputTokens: survivors * s.outputPerSpan,
        },
      ];
    },
  },

  // ─── 4. Batched-span (multiple spans per call) ────────────────────────────
  {
    id: "batched-span",
    name: "Batched-span classification",
    short: "Pack 20 spans into one prompt, classify all at once",
    description:
      "Same as the PDF pipeline, but each call carries ~20 spans + the codebook (paid once). " +
      "Reduces calls from ~150 per doc to ~8, and amortizes codebook cost dramatically.",
    pros: [
      "8 calls per doc instead of 150 — much faster wall-clock",
      "Codebook tokens charged ~8 times instead of 150 (or once with caching)",
      "Output is still per-span structured — same debuggability as PDF pipeline",
    ],
    cons: [
      "Strong models occasionally misalign span ↔ label in batched output",
      "Requires careful structured-output prompting (JSON array)",
      "Truncation risk if 20 spans + codebook + output exceeds context",
    ],
    bestFor: "The right default for the pilot. Best $/quality for span-level work.",
    requiresContextK: 16,
    requiresModels: ["primary"],
    computeStages(s, models) {
      const callsPerDoc = Math.ceil(s.spansPerDoc / s.batchedSpansPerCall);
      const spansLastCall = s.spansPerDoc - (callsPerDoc - 1) * s.batchedSpansPerCall;
      const fullCallSpans = (callsPerDoc - 1) * s.batchedSpansPerCall;
      const inputPerCall = s.batchedSpansPerCall * s.spanTokens + s.codebookTokens;
      if (s.useCaching) {
        return [{
          name: "Batched span classify",
          modelId: models.primary,
          calls: callsPerDoc,
          inputTokens: s.spansPerDoc * s.spanTokens + s.codebookTokens,
          cachedInputTokens: (callsPerDoc - 1) * s.codebookTokens,
          outputTokens: s.spansPerDoc * s.outputPerSpan,
        }];
      }
      return [{
        name: "Batched span classify",
        modelId: models.primary,
        calls: callsPerDoc,
        inputTokens: callsPerDoc * inputPerCall - (s.batchedSpansPerCall - spansLastCall) * s.spanTokens,
        cachedInputTokens: 0,
        outputTokens: s.spansPerDoc * s.outputPerSpan,
      }];
    },
  },

  // ─── 5. Embedding retrieval + classify ────────────────────────────────────
  {
    id: "embedding-retrieve",
    name: "Embedding retrieval + classify",
    short: "Semantic search beats BM25 on recall; classify the top-K spans",
    description:
      "Replace BM25 with an embedding-based retriever (e.g., text-embedding-3-small at $0.02/M). " +
      "Embed every sentence, embed each taxonomy category as a query, take top-K most-similar " +
      "spans per category, then classify. Better recall on unusual phrasings; tiny added cost.",
    pros: [
      "Catches AI-relevant spans that don't contain explicit keywords",
      "Embedding is cheap: ~$0.0017 per 10-K at $0.02/M with 80k input tokens",
      "Same downstream classification as PDF pipeline",
    ],
    cons: [
      "Adds an embedding service dependency (OpenAI / Voyage / Cohere)",
      "Top-K threshold needs tuning per category",
      "Doesn't help if BM25 was already catching everything (PDF claims 3–5% sentence hit rate)",
    ],
    bestFor: "When you suspect BM25 is missing AI-relevant content (e.g., sociotechnical risks worded indirectly).",
    requiresContextK: 8,
    requiresModels: ["primary"],
    computeStages(s, models) {
      const docTokens = Math.round(s.wordsPer10K * window.WORDS_TO_TOKENS);
      const embeddingCostPerDoc = (docTokens * 0.02) / 1e6; // text-embedding-3-small
      const N = s.spansPerDoc; // assume same surviving span count after retrieval
      return [
        {
          name: "Embed all sentences",
          modelId: "embedding-3-small",
          calls: 1,
          inputTokens: docTokens,
          cachedInputTokens: 0,
          outputTokens: 0,
          flatCost: embeddingCostPerDoc, // override; not from MODELS table
        },
        {
          name: "Classify top-K spans",
          modelId: models.primary,
          calls: N,
          inputTokens: s.useCaching ? N * s.spanTokens + s.codebookTokens : N * (s.spanTokens + s.codebookTokens),
          cachedInputTokens: s.useCaching ? (N - 1) * s.codebookTokens : 0,
          outputTokens: N * s.outputPerSpan,
        },
      ];
    },
  },

  // ─── 6. Fine-tuned classifier ─────────────────────────────────────────────
  {
    id: "fine-tuned",
    name: "Fine-tuned classifier (DistilBERT/RoBERTa)",
    short: "Train a small open-source model on the manual annotations; near-zero inference cost",
    description:
      "Train a DistilBERT or RoBERTa multi-label classifier on the team's manual annotations from " +
      "Prodigy. Inference runs on a $0.50/hr GPU (or free locally). One-time training cost (~$10–50 " +
      "in GPU time + engineering time), then near-zero per-document cost.",
    pros: [
      "Cheapest at scale by 2+ orders of magnitude — pennies for the entire dataset",
      "Reproducible, deterministic, fast (~1ms per span on GPU)",
      "Outputs calibrated probabilities, useful for confidence thresholding",
    ],
    cons: [
      "Requires labeled training data — the team's manual annotations must be complete first",
      "No free-text rationale — just labels and probabilities",
      "Won't generalize to taxonomy changes without retraining",
      "Engineering time to set up training + serving pipeline (~1–2 days)",
    ],
    bestFor: "Long-term production scale once manual annotations are stable. Bad fit for the pilot.",
    requiresContextK: 0,
    requiresModels: [],
    computeStages(s, models) {
      // Per-doc cost is essentially zero in compute. Modelled as $0.001 per doc on inference infra.
      return [{
        name: "Inference (DistilBERT on GPU)",
        modelId: "fine-tuned-bert",
        calls: s.spansPerDoc,
        inputTokens: 0,
        cachedInputTokens: 0,
        outputTokens: 0,
        flatCost: 0.001, // $0.001 per doc, pessimistic
      }];
    },
    oneTimeCost: 50, // training compute + setup
  },

  // ─── 7. LLM-as-judge ensemble ────────────────────────────────────────────
  {
    id: "ensemble-judge",
    name: "Cheap+strong ensemble with disagreement flagging",
    short: "Run cheap and strong models in parallel; flag disagreements for human review",
    description:
      "Classify every span with both a cheap and a strong model. Where they agree (~80%), accept " +
      "the label. Where they disagree (~20%), surface for the human annotator. Costs ~1.2× a single " +
      "strong-model run but yields a quality-controlled output and a labeled disagreement set.",
    pros: [
      "Built-in quality signal — disagreements pinpoint hard cases",
      "Generates labeled training data for the fine-tuned classifier (approach 6)",
      "Reduces the manual annotation burden — only review disagreements",
    ],
    cons: [
      "More expensive than any single approach (~1.2–1.5× strong model)",
      "Disagreement rate may be higher than 20% on a new taxonomy → more human review",
      "Two prompts to maintain",
    ],
    bestFor: "The pilot itself — gives you a quality measure AND prep data for production.",
    requiresContextK: 16,
    requiresModels: ["filter", "primary"],
    computeStages(s, models) {
      // Batched: 20 spans per call, like batched-span approach
      const callsPerDoc = Math.ceil(s.spansPerDoc / s.batchedSpansPerCall);
      const inputTotal = s.spansPerDoc * s.spanTokens + s.codebookTokens;
      const cachedTotal = s.useCaching ? (callsPerDoc - 1) * s.codebookTokens : 0;
      const outputTotal = s.spansPerDoc * s.outputPerSpan;
      return [
        {
          name: "Cheap model classifies all spans (batched)",
          modelId: models.filter,
          calls: callsPerDoc,
          inputTokens: inputTotal,
          cachedInputTokens: cachedTotal,
          outputTokens: outputTotal,
        },
        {
          name: "Strong model classifies all spans (batched)",
          modelId: models.primary,
          calls: callsPerDoc,
          inputTokens: inputTotal,
          cachedInputTokens: cachedTotal,
          outputTokens: outputTotal,
        },
      ];
    },
  },
];

// Default scenario assumptions used by the cost calculator.
window.DEFAULT_SCENARIO = {
  wordsPer10K: 60000,         // midpoint of 50k-70k user range
  spansPerDoc: 150,           // ~3-5% of sentences in a 50-70k word doc
  spanTokens: 200,            // avg sentence + small window
  codebookTokens: 3000,       // 4×6 taxonomy + few-shot examples
  outputPerSpan: 80,          // label + brief rationale
  useCaching: true,           // assume prompt caching enabled
  batchedSpansPerCall: 20,
  filterPassRate: 0.33,
  numDocs: 50,                // pilot: 10 companies × 5 years
};
