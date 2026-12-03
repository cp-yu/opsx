---
{}
---
# Apply Repeated Failure

- If your own check or a Review finds the same guarantee broken after a correction, first build a counterexample against the relevant prior reviewed version, or against the preceding implementation and self-check evidence if that guarantee has not yet been reviewed. Show how the wrong outcome escaped the earlier verification and state what it actually proved and which judgment it left untested. Reconstruct the prior check from available evidence if needed; identify any evidence you cannot recover rather than claiming a replay or seeking a Review just to create a baseline. If the previous implementation or verification method would keep producing such misses, name their common cause and choose a correction that covers the whole class. Then redo its complete case list and reconsider the approach, such as one shared check for all entry points, before editing again.

  Also judge whether the guarantee's coverage is bounded and whether further correction is proportionate to its value. Stop correcting if coverage is open-ended, a class-wide correction still cannot be shown to cover it, or further correction is clearly disproportionate to its value. In the handoff to the user, address all three options — narrow the guarantee, change the approach, and continue investing — and recommend one. If an option is not viable, explain why rather than silently dropping it. For open-ended coverage, every option ends in an explicit bound recorded in the Contract or a design decision before corrections resume.

  After the correction, recheck with the same counterexample and one neighboring case not used to design it. When existing evidence verifies only the wording of generated instructions, say so. The number of failures alone is not a reason to ask the user; ask only when resolving the issue requires a decision about intent or scope, including the decision above.
