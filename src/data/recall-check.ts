// Measured numbers for the Recall Check page, copied from that project's saved results
// (results/heldback-wikipedia.json, results/fix-practice.json, results/beir-scifact-heldback.json).
// Recall is the share of the right answers found, 0 to 1. Times are median milliseconds per search.

/** Held-back run: 200 questions, top 10, on 100,000 Wikipedia chunks. */
export const heldBack = [
  { filter: 'No filter', before: 0.89, after: 0.9545, setting: 'ef_search 100', ms: 1.2 },
  { filter: '50% of rows', before: 0.861, after: 0.974, setting: 'ef_search 200', ms: 2.4 },
  { filter: '10% of rows', before: 0.399, after: 0.967, setting: 'ef_search 400', ms: 4.6 },
  { filter: '1% of rows', before: 0.04, after: 1, setting: 'ef_search 400', ms: 1.2 },
  { filter: '0.1% of rows', before: 1, after: 1, setting: 'unchanged', ms: 0.3 },
];

/** Practice run, filter keeping 10% of rows: every setting the tool tried. */
export const tried10 = [
  { setting: 'ef_search 40 (default)', recall: 0.3785, ms: 0.83 },
  { setting: 'ef_search 100', recall: 0.7965, ms: 1.54 },
  { setting: 'ef_search 200', recall: 0.9315, ms: 2.77 },
  { setting: 'ef_search 400', recall: 0.9685, ms: 5.41, picked: true },
  { setting: 'relaxed scan, ef 40', recall: 0.907, ms: 2.0 },
  { setting: 'relaxed scan, ef 100', recall: 0.9185, ms: 2.26 },
  { setting: 'strict scan, ef 40', recall: 0.82, ms: 2.06 },
  { setting: 'strict scan, ef 100', recall: 0.8885, ms: 1.78 },
  { setting: 'exact search', recall: 1, ms: 13.52 },
];

/** BEIR SciFact held-back run: 150 questions, right abstracts in the top five. */
export const scifact = [
  { chunking: 'Whole abstracts', chunks: 5183, vector: 0.75, keyword: 0.425, hybrid: 0.705, ms: 14.5 },
  { chunking: 'Fixed, 100 words', chunks: 13016, vector: 0.745, keyword: 0.502, hybrid: 0.75, ms: 34.5 },
  { chunking: 'Recursive, 100 words', chunks: 22860, vector: 0.769, keyword: 0.52, hybrid: 0.765, ms: 60.3 },
  { chunking: 'Small, about 40 words', chunks: 40760, vector: 0.759, keyword: 0.5, hybrid: 0.733, ms: 86.1 },
];

export const pct = (x: number) => `${(x * 100).toFixed(x === 1 ? 0 : 1)}%`;
