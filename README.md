# Founder AIOS

by byrobxAI · version 0.14 · MIT · [byrobxai.com](https://byrobxai.com)

Founder AIOS is an operating system for running your company with Claude Code. It gives you a company brain that
remembers what is true, an operator that plans the work and does it itself, a work graph where every task has done
checks, hooks that stop anything from going out without your yes, a daily Mission Control, one approval queue,
local apps for content and ads, and Sales and Projects for the work itself. Everything runs on your own computer, in plain files you can read.

![Founder AIOS: Today, Approve, Brain, the Content app and dark mode, with the made-up demo company Fernhill Roasters](docs/images/founder-ai-os-tour.gif)

*Demo company Fernhill Roasters is made up (`npm run demo`). Sample photos: public domain, see `NOTICE.md`.*

## What you get

| Part | What it does |
|---|---|
| **Operator** (`CLAUDE.md`) | Claude Code in the root folder. Knows your company from the brain, turns a request into a task and does the work in the folder it belongs to, with the skills of that part. No hand-off to other agents |
| **Work graph** (`work/`) | Every task with a kind, a goal and done checks (`work/done.json`). `work/task.py` is the only way to change it. One log per task |
| **Hooks** (`.claude/hooks/`) | `gate.py` blocks what is dangerous and asks before anything goes out (push, deploy, publish, pay, send). `done.py` keeps Claude working until every done check has proof. `log.py` writes the steps |
| **Brain** (`brain/`) | Knowledge, wiki, decisions and proposals. Every page has an owner, a source and a review date. Claude proposes changes, you approve them |
| **Rhythm** | Five commands: `/today`, `/week`, `/month`, `/approve`, `/task`. Plus `/workloop` for tasks you marked as auto |
| **Mission Control** (`apps/mission-control/`) | One local app with your OS as a tree in the sidebar: Home (Today, Approve, Week and month), Brain, Marketing (Content, Ads), Operations (Sales, Projects), Playbook and Settings. A setup wizard on first start, a demo company, light and dark |
| **Content** (`apps/content/`) | Plan a month of social posts: drop in photos, write hooks first, then captions, check your pillar mix, approve every post |
| **Ads** (`apps/ads/`) | A board for static ads and an editor where every text is a layer. Export PNG. Bring your own image key or import images |
| **Sales** (`sales/`) | Leads as a table: choose columns, sort, group, combine filters, fixed views plus your own. Edit stage, label and next action in the row, change many leads at once, drag on the pipeline. Log contact keeps a next step on every lead. Outreach drafts go to Approve; nothing is sent |
| **Projects** (`projects/`) | Table with status, type, next step and progress from tasks; filters and views; Mark delivered in one click; drag on the board. Statuses include Kickoff planned and Ready for delivery |
| **UI kit** (`apps/ui-kit/`) | The shared look of the apps and Mission Control, light and dark |

Nothing is posted, sent or paid by Founder AIOS. Everything lands as a file or a proposal and waits for your yes.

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
2. Run `/start`. It reads your setup answers, asks the rest and writes the brain pages for your approval.
3. Run `/today`. The app shows the same queue under Home > Today and Approve.

Content and Ads are their own apps. Start them from the app (Marketing > Content > Open app) or with `npm start`
inside `apps/content` (http://localhost:4790) or `apps/ads` (http://localhost:4800). Their data lives in the work
folders `content/` and `ads/`, not next to the code. The app needs no database
server: everything is a file in this folder. Sales and Projects run inside the app (Operations) and keep their data in
`sales/leads.json` and `projects/projects.json`; the formats are in `sales/README.md` and `projects/README.md`.

## The rhythm

| Command | When | What happens |
|---|---|---|
| `/today` | every morning | Mission Control page plus a five-point briefing |
| `/week plan` | Monday | your goals become at most eight tasks, sent out after your yes |
| `/week review` | Friday | what was delivered, what waits, three priorities for next week |
| `/month review` · `/month plan` | first working day | the month next to your goals, three priorities |
| `/approve` | any time | one queue for tasks waiting for approval or stuck on a question, brain proposals, posts and outreach drafts |
| `/task <what>` | any time | one piece of work: a task with done checks, done by the operator, with a log |
| `/workloop` | any time | finishes tasks marked `--auto`, one by one, up to three, never anything external |

## How a task runs

1. **Task.** `/task make a post about the winter blend` becomes a task in `work/tasks.json`, with the done checks of
   its kind from `work/done.json`.
2. **Work.** The operator reads the brand core and the skills of the part, and does the work in its folder.
3. **Done checks.** Each check gets proof (a path or an output). The Stop hook keeps Claude working until all are
   green; after three tries the task goes to stuck with one question for you.
4. **Your yes.** Internal work is done. Anything that goes out (a post, an email, a deploy) ends as
   "waiting for approval" in `/approve` and in the app. You decide, you do the external step.

The operator does the simple version of every task well with the base skills: brain notes and proposals, hooks and
captions, one ad concept, a lead with a next step, an outreach draft, a project plan, a draft invoice. App tasks
that need a specialist skill (ideas for open days, slide text, an ad matrix, image prompts) stay off until a pack
adds it; the button says so in one line, and you can always do the task by hand.

## Agent packs

A pack adds skills, rules and checker agents for one part. Put it in `packs/<id>/` and run `python3 install.py`:
its skills go to `.claude/skills/`, its way of working to `.claude/rules/pack-<id>.md` (Claude Code loads it only in
that part), and the part shows the pack as its label. The operator stays the one doing the work. Remove it with
`python3 install.py --remove-pack <id>`. Format and steps: `packs/README.md`.

## Folder map

```
CLAUDE.md              the operator (AGENTS.md is the same, for other agents)
.claude/               skills, agents (checker, research), hooks, rules, settings
brain/                 the memory of your company
work/                  the work graph: task.py, tasks.json, done.json, log/
content/               posts, briefs and context for the Content app
ads/                   ads, brand research and inbox for the Ads app
sales/                 leads.json, outreach drafts, base skills
projects/              projects.json, base skill
finance/               draft invoices and expenses, base skill
media/                 your images and video (not in git)
apps/mission-control/  the app (npm start) and Mission Control
apps/content/          Content app (code)
apps/ads/              Ads app (code)
apps/ui-kit/           shared styles
packs/                 agent packs you add (empty by default)
examples/demo/         made-up demo company (npm run demo)
modules.json           which parts are installed and on
addons.json            studios, the Agent Pack and other AIOS products
```

The menu of each app follows these folders, so what you see in the app has the same name on disk.

## Add-ons

Founder AIOS works fully on its own. Two kinds of add-ons build on it, both listed in `addons.json`:

- **Studios** are separate apps that make the work: Design Studio (Visual), Reel Studio (Video), Photo & Video
  Studio (Photo & Video), Avatar Studio (Avatar), Website Studio (Website, with SEO and GEO) and Email Studio
  (Email). Until a studio is installed, its item shows in the Marketing menu, a little lighter, with a small lock and
  a page about what it does. Put the studio folder in `apps/<id>/` and the item becomes a real part of the menu: start
  it from there (each studio has its own port, and a demo mode when Founder AIOS runs with `--demo`).
- **The Founder AIOS Agent Pack** adds everything your agent needs to run every part of your company: skills,
  context files, rules and checks for content, ads, sales, projects and finance. Unzip it in this folder (it fills
  `packs/agent-pack-<part>/`) and run `python3 install.py` (see "Agent packs" above).
- **Skill packs** add skills only, such as the reel edit pack that comes with Reel Studio
  (`packs/reel-edit/`). `python3 install.py` checks them; they do not change the agent of a part.

Settings > Add-ons shows what is installed and how to add the rest. Links to byrobxai.com only carry
`?ref=founder-aios`. Switch off **Show add-on hints** there and the locked menu items, the hints and the
Agent Pack card are gone.

## Your data

Your raw notes, tasks and their logs, posts, ads, leads, projects, outreach drafts, invoices, media, keys and logs
stay on your computer and are ignored by git (see `.gitignore`). The brain pages you fill in (`brain/knowledge/`,
`brain/wiki/`) are files in this folder: keep your copy private and never push it to a public fork. There is no telemetry and no account.

## Money settings

Settings > Money holds your base currency and your country with a VAT preset (Netherlands, Belgium, Germany, France,
United Kingdom, United States without VAT, or your own rate). Sales shows values in that currency, without VAT. The
Finance part will use the same setting.

## Support

Open an issue on GitHub. Security problems: see `SECURITY.md`.

This project is not affiliated with other projects that have a similar name.

Want everything your agent needs for every part of your company? The Founder AIOS Agent Pack is on byrobxai.com.
