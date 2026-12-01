# AGENTS.md: {{COMPANY_NAME}} Company Brain: master context

> **Generated** from `CLAUDE.md` by `_bouw/scripts/sync-agents.py`. Do not edit by hand: change
> `CLAUDE.md` and run the script. This file is for Codex and other agent tools that read `AGENTS.md`.

## Working outside Claude Code (Codex and others)

- **Skills:** `.agents/skills/<name>/` (Codex loads them there; they point to `.claude/skills/<name>/`).
  Read the `SKILL.md` of the task before you start and follow the steps.
- **Commands:** a `/name` below is a routine in `.claude/commands/<name>.md` or a skill with that name.
  Read that file and run it.
- **Team members:** `.claude/agents/<name>.md` describes a role. Take on that role when the task belongs to it.
- **Rules:** everything in `.claude/rules/` always applies.
- **Tools:** if a skill names a Claude Code tool (WebFetch, WebSearch, AskUserQuestion, Read, Write), use
  your own equivalent tool. Ask the user a question in the chat.
- **Gates:** hooks and `.claude/settings.json` only work in Claude Code. Publishing, sending and uploading
  are also locked in the code itself (flag off by default, plus explicit confirmation). Never turn such a flag
  on yourself and never bypass a lock. Run Codex with approval per command (`--ask-for-approval untrusted`
  or `on-request`) and a sandbox, so every irreversible step goes past a human.

---

> Placeholders between `{{ }}` are filled in by `/start`. If you still see them, run `/start` first.

{{ONE_PARAGRAPH_ABOUT_THE_COMPANY}}

This is the company brain of {{COMPANY_NAME}}: one folder of markdown files. The team reads it in
Obsidian (or any text editor) and Claude Code keeps it up to date. The difference with a normal wiki:
every page has an owner, a source and a date when it must be checked again. Every change to what is
true goes past a human first.

## The loop

```
source (document, meeting, email, CRM, a thought)
   │  /capture, /notes
   ▼
raw/            CAPTURE      raw input, one source per file, never the truth
   │  /process, /decision
   ▼
proposals/      REVIEW       a change waits for the owner to approve it
   │  /approve
   ▼
knowledge/      MEMORY       processed knowledge per domain, the source of truth
wiki/                        clients, people, projects, processes, decisions
   │  /ask                   answers with source, owner and date
   │  /check                 weekly: out of date, contradictions, no owner
   ▼
governance/     GOVERNANCE   owners, source authority, access, changelog
```

## Read first

| If you work on | Read |
|---|---|
| Anything | `knowledge/COMPANY.md` (what we do, for whom, how we talk) |
| Anything you write or sell | `knowledge/brand-core/` (company, offer, audience, voice, proof) |
| Who decides what | `governance/owners.md` |
| Which source wins when two disagree | `governance/source-authority.md` |
| What may be shared | `governance/access.md` |
| One domain | `knowledge/<domain>/CLAUDE.md` |
| Rules for every note | `.claude/rules/brain-rules.md` |

## Folders and who may write

| Folder | Who writes | What |
|---|---|---|
| `raw/` | `/capture`, anyone | Raw input. One source per file |
| `proposals/` | `/process`, `/decision`, `/notes`, `/check`, agents | Changes waiting for approval |
| `knowledge/` | only `/approve` (and `/start`) | Knowledge per domain. The source of truth |
| `wiki/` | `/approve`, `/notes` (only `Meetings/`) | Reference: clients, people, projects, processes, decisions |
| `governance/` | `/start`, `/approve`, `/check` | Owners, authority, access, changelog, check reports |
| `output/` | any skill, on request | Deliverables. Not the truth |
| `templates/` | the admin | Note templates |

## Skills

| Command | What it does |
|---|---|
| `/start` | Setup interview: company, domains, owners, sources, access |
| `/capture` | Source (document, URL, email, CRM, text) → raw note |
| `/notes` | Meeting transcript → meeting notes with decisions and action items |
| `/process` | Raw notes → proposal for a knowledge or wiki page |
| `/decision` | Record a decision with the why, the alternatives and an owner |
| `/approve` | Review proposals, approve or reject them, apply and log |
| `/ask` | Answer from the brain, with source, owner and how current it is |
| `/check` | Weekly check: out of date, contradictions, no owner or source, orphans |
| `/weekly-review` | Chief of staff: stacks the weekly reports of all projects, picks at most 3 priorities |
| `/modules` | Shows which projects read from this brain and if the link works |
| `/migrate` | Merges brand files from other projects into `knowledge/brand-core/` (through proposals) |

### Employees from the library

Other skills in `.claude/skills/` (for example `hook-writer`, `caption-writer`, `post-reviewer` from the
starter kit) are employees that do one task. They read `knowledge/brand-core/` and never write to it. Use
them when the request matches their description. Their output goes to `posts/` or `output/`, never to
`knowledge/`.

Agents: `brain-curator` (routes tasks and guards the structure) and `brain-reader` (read only, for
other agents and workflows that need context).

## Domains

`brand-core` is always there: the shared base that every project and employee reads (see
`knowledge/brand-core/CLAUDE.md`). `/start` fills it first.

{{DOMAINS_TABLE}}

## Hard rules

- **Never present something as true if it is only in `raw/`.** True = `knowledge/` or `wiki/`
  with `status: current`.
- **Never write directly in `knowledge/` or `wiki/`** (except `wiki/Meetings/`). Always through a
  proposal in `proposals/` and `/approve`.
- **Never make things up.** No numbers, names, decisions or quotes that are not in a source. If
  something is missing: say so and ask for it.
- **When sources disagree, the source in `governance/source-authority.md` wins.** If it is not
  listed there: name both sources and take it to the owner.
- **Respect access.** Never quote notes with `access: confidential` in output that will be shared,
  and never pass them to another agent unless someone explicitly asks.
- **Never delete.** Replaced knowledge gets `status: superseded`. Old raw notes move to
  `raw/Archive/`.

## Conventions

- Language: {{LANGUAGE}}. Quotes stay in the language of the source.
- Tone: {{TONE_SHORT}}. Full version in `knowledge/brand-core/voice.md`.
- No em dashes. Use a comma, a colon or a new sentence.
- File names in kebab-case. Raw notes get a statement as their title.
- Frontmatter and fields: `.claude/rules/brain-rules.md`.
