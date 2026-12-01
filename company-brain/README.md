# Company Brain

A ready-made template for the memory of your business: one folder of markdown files that your team
reads in Obsidian (or any text editor) and that Claude Code keeps up to date. It is the Founder
Brain template, in English.

A folder of documents does not know what is true. Two versions of the price list, a decision that
only lives in someone's head, a process description from two years ago. People then ask a colleague.
An AI agent asks nobody and uses the wrong version.

This template answers that with four things:

1. **An owner per topic.** Someone decides what is true.
2. **Source and date on every page.** After the review date, the brain asks if it is still right.
3. **Decisions with the why.** Not only what you do, also why and when you look at it again.
4. **A human between AI and truth.** Claude proposes changes, the owner approves.

## How it works

```
source (document, meeting, email, CRM, chat)
   │  /capture, /notes
   ▼
raw/            everything that comes in, unfiltered
   │  /process, /decision
   ▼
proposals/      a change waits for the owner
   │  /approve
   ▼
knowledge/      what is true, per domain (brand-core/ first)
wiki/           clients, people, projects, processes, decisions, meetings
   │
   ├── /ask       answer with source, owner and how current it is
   └── /check     every week: what is out of date, contradicting or without an owner

governance/     owners · which source wins · who may see what · changelog
```

The brain works for three kinds of users:

- **Colleagues** search and read in Obsidian, or ask Claude with `/ask`.
- **AI agents** get context through the `brain-reader`, so you don't have to brief them again every
  time.
- **Workflows** write back through a proposal. The brain learns from the work, and nothing changes
  without someone seeing it.

## Setup in fifteen minutes

Prefer to read first? The guide at https://byrobxai.com/guides/brain explains the whole
idea: what goes in, the loop, the four rules and how employees read from it.

You need: [Claude Code](https://claude.com/claude-code) (with a paid Claude plan). Optional:
[Obsidian](https://obsidian.md) (free, also for business use).

1. **Copy** this folder. Name it after your business, for example `acme-brain`. Avoid spaces in the
   name.
2. **Open in Obsidian** (optional): *Open folder as vault*.
   - Settings → Core plugins: turn on *Templates*, *Backlinks*, *Graph view* and *Bases*.
   - Settings → Core plugins → Templates: template folder location = `templates`.
   - Settings → Files and links: turn on *Automatically update internal links*.
   - Optional: the community plugin **Dataview** for `wiki/Dashboard.md`.
3. **Open in Claude Code**: in the terminal, go to the folder and start `claude`.
4. **Run `/start`.** Claude takes you through five phases: company and brand core, domains and
   owners, sources and which source wins, access, first sources. After each phase it asks if you
   want to go on.
5. **Start small.** One client, one project or one process people often ask about. Not the whole
   archive.

## Skills

| Command | What it does | Writes to |
|---|---|---|
| `/start` | Setup: company, brand core, domains, owners, sources, access | `knowledge/`, `governance/`, `CLAUDE.md` |
| `/capture` | Document, URL, email, CRM record or text → raw note | `raw/` |
| `/notes` | Meeting transcript → meeting notes with decisions and action items | `wiki/Meetings/` |
| `/process` | Raw notes → proposal for a knowledge or wiki page | `proposals/` |
| `/decision` | Record a decision with the why, the alternatives and an owner | `proposals/` |
| `/approve` | Approve, change or reject proposals, and apply them | `knowledge/`, `wiki/`, `governance/changelog.md` |
| `/ask` | Answer from the brain, with source and how sure it is | nothing |
| `/check` | Weekly check per owner: out of date, conflicts, no source | `governance/checks/`, `proposals/` |
| `/weekly-review` | Stack the weekly reports of your projects, pick three priorities | `output/weekly-reviews/` |
| `/modules` | Show which projects read from the brain, and link a new one | the project's `CLAUDE.md` (on request) |
| `/migrate` | Merge brand files from other projects into the brand core | `proposals/` |

Each skill is a `SKILL.md` in plain language in `.claude/skills/`. Read them and change them.

## Connections

`/capture` and `/notes` use the connections (MCP) you have turned on in Claude Code: Google Drive,
SharePoint, Gmail, Outlook, Notion, Slack, HubSpot, Fireflies and others. Everything also works
without a connection: export or paste the text.

## Let other projects read from it

Each project folder in Claude Code can have a `CLAUDE.md`. Point it at the brain with `@` imports:

```
## Company brain
@../acme-brain/knowledge/brand-core/company.md
@../acme-brain/knowledge/brand-core/offer.md
@../acme-brain/knowledge/brand-core/audience.md
@../acme-brain/knowledge/brand-core/voice.md
```

Run `/modules` in the brain to check or add these lines.

## Share with your team

| Way | Good for | Watch out |
|---|---|---|
| Obsidian Sync | Teams without technical knowledge | Paid, per user |
| Private git repo | Full history, pull requests as approval, owners as reviewers | Someone must know git |
| Drive, SharePoint, Dropbox | The folder sits where your files already are | Do not edit the same page at the same time |

Confidential content (salaries, HR, contract amounts) belongs in a **separate vault** with its own
permissions. The `access:` field is an agreement that Claude respects, but it is not a lock. See
`governance/access.md`.

## Search with qmd (optional)

When the brain works well and grows, install [qmd](https://github.com/tobi/qmd) for local semantic
search: `qmd collection add <path-to-brain>` and `qmd update`. `/ask` uses it automatically when it
is there, and grep when it is not.

## Folders

```
CLAUDE.md          context Claude reads every session
AGENTS.md          the same context for Codex and other agent tools
raw/               sources that came in, unfiltered
proposals/         changes waiting for approval
knowledge/         COMPANY.md + brand-core/ + knowledge per domain
wiki/              Clients, People, Projects, Processes, Decisions, Meetings, Knowledge, Dashboard
governance/        owners, source authority, access, changelog, checks/, brain.base
templates/         one template per kind of page
output/            what Claude makes for you
.claude/           skills, agents, rules, permissions
```

## From second brain to company brain

Do you already use a personal vault with `raw/`, `knowledge/` and `wiki/`? This structure builds on
it. What it adds: owners, proposals, decisions, source authority, access and the weekly check.

---

License: MIT. Use it, change it and share it freely.
