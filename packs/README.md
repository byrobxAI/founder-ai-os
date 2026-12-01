# packs/

Agent packs go here, one folder per pack: `packs/<pack-id>/`. A pack adds a team of agents and skills on top of
the base agent `operator` for one discipline. Founder AI OS works fully without any pack.

A pack folder holds:

- `pack.json`: id, version, which modules it serves, and `routes` (which team folder takes which kind of work);
- one or more team folders, each with its own `CLAUDE.md`, agents and skills;
- `skills/` with skills that the apps pick up before their own base skills (same name wins).

When a pack is installed, `modules.json` names the pack in the `agent` field of the modules it serves, and
`/task` routes that work to the pack's team.
