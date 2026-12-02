# Supported Tools

Xirang works with many AI coding assistants. When you run `xirang setup`, Xirang configures selected tools with the fixed managed workflow surface.

## How It Works

For each selected tool, Xirang installs managed skills under the tool's `skills/` directory. Setup and update do not generate workflow command files. Updates can retire explicitly listed legacy files with evidence of Xirang ownership; user files are preserved.

## Tool Directory Reference

| Tool (ID) | Skills path pattern |
|-----------|---------------------|
| Amazon Q Developer (`amazon-q`) | `.amazonq/skills/xirang-*/SKILL.md` |
| Antigravity (`antigravity`) | `.agent/skills/xirang-*/SKILL.md` |
| Auggie (`auggie`) | `.augment/skills/xirang-*/SKILL.md` |
| Claude Code (`claude`) | `.claude/skills/xirang-*/SKILL.md` |
| Cline (`cline`) | `.cline/skills/xirang-*/SKILL.md` |
| CodeBuddy (`codebuddy`) | `.codebuddy/skills/xirang-*/SKILL.md` |
| Codex (`codex`) | `.codex/skills/xirang-*/SKILL.md` |
| Continue (`continue`) | `.continue/skills/xirang-*/SKILL.md` |
| CoStrict (`costrict`) | `.cospec/skills/xirang-*/SKILL.md` |
| Crush (`crush`) | `.crush/skills/xirang-*/SKILL.md` |
| Cursor (`cursor`) | `.cursor/skills/xirang-*/SKILL.md` |
| Factory Droid (`factory`) | `.factory/skills/xirang-*/SKILL.md` |
| Gemini CLI (`gemini`) | `.gemini/skills/xirang-*/SKILL.md` |
| GitHub Copilot (`github-copilot`) | `.github/skills/xirang-*/SKILL.md` |
| iFlow (`iflow`) | `.iflow/skills/xirang-*/SKILL.md` |
| Kilo Code (`kilocode`) | `.kilocode/skills/xirang-*/SKILL.md` |
| Kiro (`kiro`) | `.kiro/skills/xirang-*/SKILL.md` |
| OpenCode (`opencode`) | `.opencode/skills/xirang-*/SKILL.md` |
| Pi (`pi`) | `.pi/skills/xirang-*/SKILL.md` |
| Qoder (`qoder`) | `.qoder/skills/xirang-*/SKILL.md` |
| Qwen Code (`qwen`) | `.qwen/skills/xirang-*/SKILL.md` |
| RooCode (`roocode`) | `.roo/skills/xirang-*/SKILL.md` |
| Trae (`trae`) | `.trae/skills/xirang-*/SKILL.md` |
| Windsurf (`windsurf`) | `.windsurf/skills/xirang-*/SKILL.md` |

Claude Code, OpenCode, and Pi also receive Markdown role files under their tool's `agents/` directory. Codex receives TOML role files in `.codex/agents/`. Shared references are installed in `.xirang/references/`.

## Non-Interactive Setup

For CI/CD or scripted setup, use `--tools`:

```bash
# Configure specific tools
xirang setup --tools claude,cursor

# Configure all supported tools
xirang setup --tools all

# Skip tool configuration
xirang setup --tools none

```

**Available tool IDs (`--tools`):** `amazon-q`, `antigravity`, `auggie`, `claude`, `cline`, `codex`, `codebuddy`, `continue`, `costrict`, `crush`, `cursor`, `factory`, `gemini`, `github-copilot`, `iflow`, `kilocode`, `kiro`, `opencode`, `pi`, `qoder`, `qwen`, `roocode`, `trae`, `windsurf`

## Managed Workflow Skills

Xirang installs the fixed managed workflow skills:
- `xirang-propose`
- `xirang-explore`
- `xirang-apply-change`
- `xirang-archive-change`
- `xirang-build`
- `xirang-snack`

## Invoking a Skill

You can request a stage in natural language, for example, “Use `xirang-archive-change` to deliver my change.” If you prefer the native shortcut, use `$xirang-archive-change` in Codex, `/xirang-archive-change` in Claude Code, or `/skill:xirang-archive-change` in Pi. These shortcuts address installed skills, not separate command files. In OpenCode or other tools without a documented shortcut, use the skill name in your request.

See [Workflow Skills](commands.md) for workflow behavior and [CLI](cli.md) for `setup`/`update` options.

## Related

- [CLI Reference](cli.md) — Terminal commands
- [Workflow Skills](commands.md) — Managed Agent workflows
- [Getting Started](getting-started.md) — First-time setup
