---
{}
---
# Debug Diagnosis

Read this reference when diagnosing a defect or unexpected failure. It is shared by Apply and Reviewer; the role that reads it retains its existing permissions. Reviewer diagnoses and reports evidence but does not modify the implementation.

## Diagnose before editing

Read the full error and relevant output. Preserve the failing input and the environment or event conditions needed to understand the failure. Reproduce it when practical. If it is intermittent, a successful retry only establishes that this attempt did not reproduce the failure; it does not establish that the defect is fixed. Preserve the failing input, environment, and timing evidence where available. If evidence is insufficient, state what is missing. Do not impose a fixed retry count.

Before editing, choose a check that distinguishes plausible causes. Trace the actual failing value or event along its path and compare each responsibility with the applicable Contract. Locate the first evidenced point where behavior violates the Contract; the place that reports or exposes the symptom is not automatically the responsible owner.

When a proposed repair adds a guard, fallback, or special case at a caller, check whether the caller's Contract requires it to handle that condition. If it does, a caller-side repair may be correct. If an upstream producer violates its Contract, repair the producer rather than masking its invalid output at the caller. A passing caller test proves only the behavior that test observes; it does not by itself establish that the repair is at the correct owner. Validate the original failure and the neighboring behavior the Contract requires to remain valid.

For Review, use implementation and test evidence from the assigned committed state. Distinguish an observed cause from an unverified hypothesis; report evidence gaps rather than inferring a root cause. Do not edit or repair the project.
