---
name: harness-optimization-methodology
description: Evaluate changes to agent prompts, skills, tools or workflows by comparing observable agent behavior, task outcomes and cost against a baseline.
---

# Harness Optimization Methodology

Use this method to improve how a model completes tasks through its surrounding harness: skills, system prompts, tools, context, workflow/orchestration, or their interactions. The goal is better task outcomes and process efficiency, not shorter wording or fewer tokens by themselves. A local experiment may target one component while measuring the full system.

## Applicability and Scope

- First identify the users, tasks, environment, and harness component(s) in scope. Record constraints that must remain true. If tasks cannot be replayed or outcomes observed, state what evidence is unavailable and limit the conclusion accordingly.
- Assess whether the method or resulting guidance belongs at project or user level. Recommend a level with reasons and ask the user to decide before changing placement. This initial skill is project-scoped because its current usage evidence comes from this project; recommend broader placement only after cross-project applicability is supported. Do not silently install it elsewhere.

## Experimental Loop

1. **Define success before editing.** Specify observable task outcomes (correctness, completeness, user acceptance, regressions) and process-efficiency measures (total harness/prompt tokens consumed, model tokens across the run, tool calls, elapsed time, retries, and rework where relevant). For agent behavior, specify which action or artifact should be observable, under what conditions and by when. Score the behavior, not fixed wording. Projected text establishes what the agent was told; running an embedded command establishes its result on those inputs. Neither establishes what the agent actually did.
2. **Reuse comparable baseline evidence.** Ask the user which model to test unless already specified for this evaluation; keep that choice across candidates. If unavailable, report the gap rather than switching models. Reuse prior baseline runs when the harness version, model, scenarios and conditions are comparable and saved outputs or traces support the judgment. Rescore them if only the rubric changed and the observations suffice. Reusing a run does not make it a new sample. Run the baseline only for a decision-relevant gap; state what is missing and rerun only the affected cases.
3. **Form a falsifiable hypothesis and a controlled variant.** Name the mechanism expected to improve outcomes or efficiency, the component(s) changed, and the expected tradeoff. Change one causal factor at a time where practical; if a combination is the hypothesis, define it as the tested variant. If testing whether the evaluation detects a regression, use a control with the relevant instruction removed. Judge its observed behavior; removal alone does not prove degradation.
4. **Compare under stable conditions.** Keep model/version, settings, task inputs, available tools, evaluator, and criteria stable where possible. If changing one is the hypothesis, isolate that change and explicitly attribute its effects. Avoid optimizing against a moving evaluator. Use the same evaluation procedure for baseline and candidate, including access to relevant artifacts.
5. **Select scenarios for this decision.** Before running a candidate, choose cases that distinguish the expected behavioral change or a plausible regression; do not replay the whole historical suite by default. Repeat a scenario when variation could change the decision. Include a case not used to design the change when testing transfer. Expand only for a material uncertainty, and limit claims to the evidence collected.
6. **Inspect what happened.** Examine task outputs, tests or other objective artifacts, tool/action traces, user-facing results, failures, and recovery work. A judge model's preference is supplementary evidence, not a substitute for task results. Compare the full-system outcome and efficiency distributions, including regressions and shifted costs; do not accept token savings that damage task quality. Explain any noise or confounders that limit attribution.
7. **Decide and record.** Iterate on a new hypothesis when evidence identifies a fixable failure; revert when quality regresses or the benefit cannot justify its costs; stop when further trials are unlikely to change the decision given the observed variation and coverage. For every decision, explain why evidence is adequate or what remains uncertain. Retain the baseline, variant, settings, scenarios, outcomes, costs, traces, and reasons for accepting or rejecting each variant so the comparison can be reproduced.

## Completion Checks

- Report the selected harness and its placement, the tested hypothesis, the observed outcome and efficiency differences, regressions/tradeoffs, and whether the result was accepted, revised, or reverted.
- Identify reused runs separately from new trials, report the model and scenarios actually tested, and state what remains untested. When instability or missing evidence prevents a decision, report the comparison as inconclusive.
