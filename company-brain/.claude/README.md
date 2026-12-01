# .claude/

The Claude Code setup of the brain. This folder starts with a dot, so Finder hides it
(press Cmd+Shift+. to show it).

| Folder / file | What |
|---|---|
| `settings.json` | What Claude may do without asking. Deleting files is blocked |
| `skills/<name>/SKILL.md` | One skill per folder, available as `/<name>` |
| `agents/brain-curator.md` | Routes tasks and guards the rules |
| `agents/brain-reader.md` | Gives context to other agents and workflows, read only |
| `rules/brain-rules.md` | Frontmatter, fixed values, writing rules. They apply everywhere |

Add your own skill: make a new folder under `skills/` with a `SKILL.md` that has `name` and
`description` in its frontmatter. Let it write through `proposals/`, never straight into the memory.
