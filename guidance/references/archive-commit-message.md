---
{}
---
# Archive Commit Message Template

Use this built-in format when `git.commitMessage.archive` is not configured.

Subject:

```text
docs(<change-name>): Archive change artifacts
```

Body:

```text
## Why
[Business context] <why this archive commit is needed>

## Changes
- `<file-path>`: <why this archived/synced path must be committed>
```

Rules:
- Include only archive/synced paths and the confirmed tracked active Record deletions from this delivery, including earlier removals of paths bound to this Change.
- Keep non-archive dirty changes out of the commit.
- Pass the message through `git commit -F -`.
