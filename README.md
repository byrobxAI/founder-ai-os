# Founder AI OS

by byrobxAI · version 0.12 · MIT · [byrobxai.com](https://byrobxai.com)

Founder AI OS is an operating system for running your company with Claude Code. It gives you a company brain that
remembers what is true, a Chief of Staff that plans and routes work, a daily Mission Control, one approval queue,
local apps for content and ads, and Sales and Projects for the work itself. Everything runs on your own computer, in plain files you can read.

![Founder AI OS: Today, Approve, Brain, the Content app and dark mode, with the made-up demo company Fernhill Roasters](docs/images/founder-ai-os-tour.gif)

*Demo company Fernhill Roasters is made up (`npm run demo`). Sample photos: public domain, see `NOTICE.md`.*

## What you get

| Part | What it does |
|---|---|
| **The app** (`shell/`) | One local app with your OS as a tree in the sidebar: Home (Today, Approve, Week and month), Brain, Marketing (Content, Ads), Operations (Sales, Projects), Playbook and Settings. A setup wizard on first start, a demo company, light and dark |
| **Company Brain** (`company-brain/`) | Knowledge, wiki, decisions and proposals. Every page has an owner, a source and a review date. Claude proposes changes, you approve them |
| **Chief of Staff** (root folder) | Knows your company from the brain, turns a request into tasks, routes them and reports back. Does no hands-on work itself |
| **Rhythm** | Five commands: `/today`, `/week`, `/month`, `/approve`, `/task` |
| **Mission Control** (`tools/mission_control.py`) | A daily page and one queue: what waits for you, what was delivered, the state of the brain |
| **Operator** (`operator/`) | The base agent. Takes every task with simple, solid skills until you add a specialist pack |
| **Content** (`apps/content/`) | Plan a month of social posts: drop in photos, write hooks first, then captions, check your pillar mix, approve every post |
| **Ads** (`apps/ads/`) | A board for static ads and an editor where every text is a layer. Export PNG. Bring your own image key or import images |
| **Sales** (`sales/`) | Leads as a table: choose columns, sort, group, combine filters, fixed views plus your own. Edit stage, label and next action in the row, change many leads at once, drag on the pipeline. Log contact keeps a next step on every lead. Outreach drafts go to Approve; nothing is sent |
| **Projects** (`projects/`) | Table with status, type, next step and progress from tasks; filters and views; Mark delivered in one click; drag on the board. Statuses include Kickoff planned and Ready for delivery |
| **UI kit** (`ui-kit/`) | The shared look of the apps and Mission Control, light and dark |

Nothing is posted, sent or paid by Founder AI OS. Everything lands as a file or a proposal and waits for your yes.

## Install in three steps

You need: macOS (Windows is not tested yet), Python 3.8 or newer, Node.js 20 or newer, and
[Claude Code](https://claude.com/claude-code).

```bash
git clone https://github.com/byrobxAI/founder-ai-os.git
cd founder-ai-os
python3 install.py
```

Then start the app:

```bash
npm start          # your own company: http://localhost:4780
npm run demo       # a made-up demo company, read-only: http://localhost:4785
```

The first start opens a short setup wizard (company name, what you do, for whom, your goal, base currency and
country for VAT). Then:

1. Open the folder in Claude Code: run `claude` in the folder.
2. Go into `company-brain/` and run `/start`. It reads your setup answers, asks the rest and writes the brain pages
   for your approval.
3. Back in the root folder, run `/today`. The app shows the same queue under Home > Today and Approve.

Content and Ads are their own apps. Start them from the app (Marketing > Content > Open app) or with `npm start`
inside `apps/content` (http://localhost:4790) or `apps/ads` (http://localhost:4800). The app needs no database
server: everything is a file in this folder. Sales and Projects run inside the app (Operations) and keep their data in
`sales/leads.json` and `projects/projects.json`; the formats are in `sales/README.md` and `projects/README.md`.

## The rhythm

| Command | When | What happens |
|---|---|---|
| `/today` | every morning | Mission Control page plus a five-point briefing |
| `/week plan` | Monday | your goals become at most eight tasks, sent out after your yes |
| `/week review` | Friday | what was delivered, what waits, three priorities for next week |
| `/month review` · `/month plan` | first working day | the month next to your goals, three priorities |
| `/approve` | any time | one queue for task results, brain proposals, posts and outreach drafts |
| `/task <what>` | any time | one piece of work to the right worker, with a log |

## What the operator does

The operator is one generalist that is always installed. It does the simple version of a task well: captures a note
for the brain, drafts a proposal, writes hooks and a caption with the Content app's base skills, makes one ad
concept, turns a request into tasks, or prepares a draft invoice as a file. It never sends, publishes or pays.
App tasks that need a specialist skill from a pack (ideas for open days, slide text, clean up, review, an ad
matrix, image prompts) stay off until a pack adds that skill. The button says so in one line; you can always do the
task by hand. The apps look for skills in `packs/<pack>/skills/` (in the app folder, then in the root `packs/`)
before their own base skills, only in packs whose `pack.json` names that app under `modules`. Put a pack folder
in `packs/` and run `python3 install.py`: the part it serves shows the pack as its label, and `/task` hands that
work to the pack's lead. Format and steps: `packs/README.md`.

## Folder map

```
CLAUDE.md            Chief of Staff (AGENTS.md is the same, for other agents)
shell/               the app (npm start)
examples/demo/       made-up demo company (npm run demo)
modules.json         which parts are installed and on
addons.json          studios and agent teams you can add
company-brain/       the memory of your company
operator/            the base agent's workspace
apps/content/        Content app
apps/ads/            Ads app
sales/               Sales: leads.json, outreach drafts, base skills
projects/            Projects: projects.json, base skill
ui-kit/              shared styles
tools/               Mission Control
packs/               agent packs you add (empty by default)
```

The menu of each app follows these folders, so what you see in the app has the same name on disk.

## Add-ons

Founder AI OS works fully on its own. Two kinds of add-ons build on it, both listed in `addons.json`:

- **Studios** are separate apps that make the work: Design Studio (Visual), Reel Studio (Video), Photo & Video
  Studio (Photo & Video), Avatar Studio (Avatar), Website Studio (Website, with SEO and GEO) and Email Studio
  (Email). Until a studio is installed, its item shows in the Marketing menu, a little lighter, with a small lock and
  a page about what it does. Put the studio folder in `apps/<id>/` and the item becomes a real part of the menu: start
  it from there (each studio has its own port, and a demo mode when Founder AI OS runs with `--demo`).
- **Agent teams** are agent packs for one part: content, ads, sales, projects and finance. Put the pack in
  `packs/<id>/` and run `python3 install.py` (see "Agent packs" above).
- **Skill packs** add skills without a team, such as the reel edit pack that comes with Reel Studio
  (`packs/reel-edit/`). `python3 install.py` checks them; they do not change the agent of a part.

Settings > Add-ons shows what is installed and how to add the rest. Links to byrobxai.com only carry
`?ref=founder-ai-os`. Switch off **Show add-on hints** there and the locked menu items, the hints and the
"Add a team" card are gone.

## Your data

Your raw notes, task results, posts, ads, leads, projects, outreach drafts, keys and logs stay on your computer and are ignored by git (see
`.gitignore`). The brain pages you fill in (`company-brain/knowledge/`, `company-brain/wiki/`) are files in this
folder: keep your copy private and never push it to a public fork. There is no telemetry and no account.

## Money settings

Settings > Money holds your base currency and your country with a VAT preset (Netherlands, Belgium, Germany, France,
United Kingdom, United States without VAT, or your own rate). Sales shows values in that currency, without VAT. The
Finance part will use the same setting.

## Support

Open an issue on GitHub. Security problems: see `SECURITY.md`.

This project is not affiliated with other projects that have a similar name.

Want a full team of specialist agents on top of the operator? Agent packs are on byrobxai.com.
