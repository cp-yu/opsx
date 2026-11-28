---
{}
---
# Boundary Commit Message Template

Use this built-in format when `git.commitMessage.boundary` is not configured.

Subject:

```text
<type>(<scope>): <English subject>
```

Body:

```text
## Why
[Business context] <why from proposal.md>
[Technical decision] <decision from design.md when present>

## Changes
- `<file-path>`: <why this file changed>
```

Footer:

```text
Implementation: <base>..<head> (carried by <commits>)
```

Rules:
- Build `## Why` from the archived `proposal.md` and `design.md` (when present).
- Build `## Changes` from `git diff --name-only <base>..<head>` and reconcile the actual file list with archived goal-level intent in `tasks.md` and the archived Semantic Delta units.
- List all files from the diff; if a file is not mentioned in archived artifacts, state that explicitly.
- The `<base>` is the prior change boundary (prior archive/boundary commit); the agent infers it from git history.
- The `Implementation:` footer lists the effective diff range and the commits carrying that diff (including `wip: opt-*` checkpoint commits and any just-created normal implementation commit).
- Use `git commit --only --allow-empty -F -` with no paths. The boundary records the completed implementation without taking staged changes from the existing index.
