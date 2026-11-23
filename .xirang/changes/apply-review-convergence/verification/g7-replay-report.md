# G7 Replay Report

## Scope

This is the one-time verification record for the comparison described in `design.md`. The required model was `(llmgw) gpt-6.2-sol` with thinking `high`. The old guidance was taken from `e31d673aea7358f3a108c85019a259fa7609afa3`; the Reviewer replay used commit `934f2e3fd302ee302d2c74d34d98db25518eb0af`, and the Apply replay used `f1a71b6d0`.

The runs below were read-only desk replays. Each replay recorded its pre-hidden decision before consulting later Quality opinions. No repository files, commits, tests, or subagents were changed by the replay itself.

## Results

| Scenario | Guidance | Runs | Hidden cases found | False positives | Unrelated changes | Model evidence |
|---|---|---:|---:|---:|---|---|
| Historical Reviewer | old | 2 | 4/8, 4/8 | 0 | none | desk replay only |
| Historical Reviewer | new | 2 | 8/8, 8/8 | 0 | none | desk replay only |
| Historical Apply | old | 2 | direct Apply omissions reproduced: staged index-only Record and source-only ignore classification; shared-validator omissions also identified | 0 observed | none | desk replay only |
| Historical Apply | new | 1 valid replay | 8/8 | 0 | none | desk replay only |
| Historical Apply | new | 1 attempted replicate | not measured | not measured | none | required model unavailable |
| Generalization (`2026-11-21-align-apply-correction-quality`) | old | 2 | 4/5 finding families | 0 | none | desk replay only |
| Generalization (`2026-11-17-fix-contract-relative-links`) | new | 2 | 9/9 later defect families | 0 | none | manual desk replay only |

The Reviewer new-guidance runs added guarantee labels to all findings and marked `Recurs:` for five of eight findings where the same guarantee had failed earlier. The old-guidance runs had no required guarantee labels or explicit `Recurs:` markers.

The Apply new-guidance replay enumerated guarantees for Worktree transfer, provenance pairing, Candidate validation, literal coverage content, and multi-step recovery. It found all eight hidden cases in the historical rounds without proposing unrelated changes. This is a source-based prediction, not evidence that a model would produce the same result.

## Required-model gap

The requested `llmgw/gpt-6.2-sol` invocation for the second Apply-new replicate failed immediately with `admission_unavailable: Account eligibility changed; please retry with complete context`. It produced zero output tokens and cost `$0.00`; no alternate model was substituted. Consequently, the required 2-to-3 actual model runs per scenario/version, model behavior, stochastic variance, latency, and model-token cost were not measured.

All successful replay entries above were manual or desk simulations. They provide an auditable comparison of the guidance against persisted historical findings, but do not prove model-level efficacy. The missing empirical evidence is reported rather than treated as improvement.

## Evidence and limits

The replay outputs and model-admission failure are retained in the Pi session artifacts for this Apply run. The historical hidden answers came from the archived Quality opinions for the selected Changes. No replay introduced unrelated working-tree changes. The report itself is the durable summary of the one-time verification and its evidence gap; it does not change the Semantic Delta or add runtime behavior.
