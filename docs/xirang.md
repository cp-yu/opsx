# Xirang Workflow

Xirang's managed workflow surface is skills-only.

## Surface

- `xirang-propose`
- `xirang-explore`
- `xirang-apply-change`
- `xirang-archive-change`
- `xirang-build`
- `xirang-snack`

The `xirang-archive-change` skill guides delivery through `xirang archive`, which checks the Quality Seal and applies the Delta when archiving the Change. The CLI also supports quick delivery (explicitly skipping the Seal) or abandonment without applying the Delta.

## Notes

Setup and update do not generate workflow command files. Updates can remove explicitly listed legacy files when they identify them as Xirang-managed; user files are preserved.
