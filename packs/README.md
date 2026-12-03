# packs/

Agent packs go here, one folder per pack: `packs/<pack-id>/`. A pack adds skills, rules and checker agents for one
discipline. The operator (the main session, see `CLAUDE.md`) uses them and still does the work itself: no hand-off. Founder AIOS works fully without any pack.

## What a pack folder holds

```
packs/<pack-id>/
  pack.json        what the pack is and which work it takes over (format below)
  README.md
  skills/          skills the apps pick up before their own base skills (same name wins)
  <team>/          the team folder: CLAUDE.md, .claude/ (settings.json, agents, skills, commands, rules)
```

## pack.json

| Field | Meaning |
|---|---|
| `schema` | format version, now `1` |
| `id` | equal to the folder name |
| `name` | shown in the app, for example "Founder AIOS Agent Pack: Content" |
| `version` | semver |
| `modules` | the parts of `modules.json` the pack serves (for example `["content"]`); a module that does not exist yet is allowed |
| `worker` | the team folder inside the pack |
| `lead` | the agent whose instructions hold the team's way of working; `install.py` turns them into rules for the operator, it is not copied as an agent |
| `agents` | every agent: `role` lead or subagent; a subagent has a `reason` (parallel-input, read-heavy, independent-check) and never the Agent tool |
| `routes` | per module: `worker`, `lead` and `match` words; `/task` uses the `match` words to pick the pack's skills |
| `takesOver` | `tasks` (plain words) and `appSkills` (the skills in `skills/` that replace the app's base skills) |
| `license` | type and file of the pack's license |
| `gates` | what the pack never does by itself |

Only `schema`, `id`, `name`, `version`, `modules`, `worker`, `lead` and `routes` are required for installing.

## Skill packs

A pack with `"type": "skills"` only adds skills in `skills/`: no team folder, no routes, no menu label. It needs
`schema`, `id`, `name` and `version`. `install.py` checks it and leaves the `agent` of every part as it is. The reel
edit pack that comes with Reel Studio is one (`packs/reel-edit/`).

## Install and remove

1. Put the pack folder in `packs/`.
2. Run `python3 install.py`. It checks every `pack.json`, sets the `agent` field of the modules the pack serves to
   the pack id (the menu shows it as a label) and copies:
   - `skills/` and `<team>/.claude/skills/` to `.claude/skills/`;
   - the agents in `<team>/.claude/agents/`, except the lead, to `.claude/agents/` (use them to check or to read a lot);
   - `<team>/CLAUDE.md` plus the lead's instructions to `.claude/rules/pack-<id>.md`, with `paths:` set to the
     folders of its modules, so Claude Code loads them only there.
   A file that already exists and is not the pack's own copy is skipped and reported. Every copy is listed in
   `.claude/packs.json`.
3. `/task` now uses the pack's skills and rules for that part. The operator stays the main session.

Remove: `python3 install.py --remove-pack <id>` removes the copies listed in `.claude/packs.json` and sets those
parts back to `basic`; then move the folder out of `packs/`. A folder whose name starts with `_` is ignored (use it
for drafts). `examples/pack-template/` shows a minimal pack.

## Lookup order in the apps

The Content and Ads apps look for a skill first in `packs/*/skills/<name>/` (only packs whose `modules` include
that app, or packs without `modules`), then in their own `skills/`. The label of a skill in the app is the pack id,
or `basic`.
