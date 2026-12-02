# packs/

Agent packs go here, one folder per pack: `packs/<pack-id>/`. A pack adds a team of agents and skills on top of
the base agent `operator` for one discipline. Founder AI OS works fully without any pack.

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
| `name` | shown in the app, for example "Content team by ..." |
| `version` | semver |
| `modules` | the parts of `modules.json` the pack serves (for example `["content"]`); a module that does not exist yet is allowed |
| `worker` | the team folder inside the pack |
| `lead` | the agent that runs as the main session of the team (also set as `"agent"` in the team's `.claude/settings.json`) |
| `agents` | every agent: `role` lead or subagent; a subagent has a `reason` (parallel-input, read-heavy, independent-check) and never the Agent tool |
| `routes` | per module: `worker`, `lead` and `match` words; `/task` uses these to route work |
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
2. Run `python3 install.py`. It checks every `pack.json` and sets the `agent` field of the modules the pack
   serves to the pack id. The menu then shows the pack id as a label next to that part.
3. `/task` now routes that work to the pack: `dispatch.py --pack <id>` starts the lead as the main session.

Remove: `python3 install.py --remove-pack <id>` sets those parts back to `basic`; then move the folder out of
`packs/`. A folder whose name starts with `_` is ignored (use it for drafts). `examples/pack-template/` shows a
minimal pack.

## Lookup order in the apps

The Content and Ads apps look for a skill first in `packs/*/skills/<name>/` (only packs whose `modules` include
that app, or packs without `modules`), then in their own `skills/`. The label of a skill in the app is the pack id,
or `basic`.
