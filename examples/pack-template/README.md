# Pack template

A minimal agent pack, used by the tests and as a starting point. Copy `example-team/` to `packs/example-team/`
and run `python3 install.py`. The installer:

- copies `skills/hook-writer` to `.claude/skills/hook-writer`, so the operator can use it;
- turns `example-team/CLAUDE.md` and the lead `example-lead` into the rules file `.claude/rules/pack-example-team.md`,
  which Claude Code loads when it works in the Content part;
- copies other agents of the team to `.claude/agents/` (this template has none: the lead is not copied, the operator
  is the main session);
- lists every copy in `.claude/packs.json` and sets the Content label to `example-team`.

Remove it with `python3 install.py --remove-pack example-team`: the copies go, your own files stay. Then move the
folder out of `packs/`.
