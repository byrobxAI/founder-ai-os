# Changelog

## 0.13.1 (2026-12-03)

- Content app 1.3.3: larger views. The Upload Bay on Plan is wider, fills the screen height and has a full screen button, and
  the orb grows with it. Mix has a thicker pillar bar and thicker target tracks that line up, with labels of at least
  13 px. Light and dark. On a phone the Upload Bay stays at most one screen wide.

## 0.13.0 (2026-12-02)

- **Six studios in `addons.json`.** Design Studio (Visual), Reel Studio (Video), Photo & Video Studio
  (Photo & Video, new), Avatar Studio (Avatar, new), Website Studio (Website) and Email Studio (Email, new), all in
  the Marketing menu. Each has its `app` block: start command, port, demo port and the env that puts it on its own
  sample data. With Founder AI OS in `--demo`, an installed studio starts on its demo port in demo mode.
- New menu icons for Photo & Video, Avatar and Email.
- **Skill packs.** A pack with `"type": "skills"` only adds skills: `install.py` accepts it without a team folder or
  routes and leaves the agent of every part as it is. The reel edit pack that comes with Reel Studio is listed in
  Settings > Add-ons under "Agent teams and skill packs" and is detected in `packs/reel-edit/`. It never shows as the
  "Add a team" card.
- `tools/test_addons.py` (new, runs in CI): puts every studio from `addons.json` in a temporary copy, as a small
  stand-in app or a real studio folder (`id=path`), and checks detection, the menu, the port and the start in normal
  and demo mode, plus a skill pack.

## 0.12.0 (2026-12-02)

- **Add-ons.** `addons.json` lists the studios (Design Studio, Reel Studio, Website Studio) and the agent teams
  (content, ads, sales, projects, finance): name, short description, place in the menu, link and how the app sees
  that it is installed (`apps/<id>/package.json` for a studio, `packs/<id>/pack.json` for a team).
- Marketing menu: Visual, Video and Website show as lighter items with a small lock until their studio is installed.
  Each opens a quiet page: room for a preview, three lines on what it does and one link to byrobxai.com. An
  installed studio becomes a real part of the menu.
- Settings > Add-ons (new): every studio and team, installed or not, how to install it, and the switch
  **Show add-on hints** (on by default). Off: locked items, hints and the "Add a team" card are gone.
- Home > Agents (new): your agents and installed packs, plus one dashed "Add a team" card.
- At most one hint per screen: a line in the playbook of a part ("More skills for Content are part of the Content
  team"), one line in Playbook > Skills and agents, "by byrobxAI" in the sidebar footer as a link. In the Content
  app a task without its skill names the Content team, with one link in the post drawer while hints are on; the Ads
  app names the Ads team.
- The operator still does every task itself with the base skill, and mentions a specialist team at most once per
  session in one sentence (not when hints are off).
- Links only carry `?ref=founder-ai-os`. No prices, banners, pop-ups, notifications, e-mail forms or telemetry.

## 0.11.1 (2026-12-02)

- English only: language check in CI (`scripts/check-language.mjs`), last Dutch comment in the UI kit translated.
- Content app 1.3.2 and Ads app 1.2.2.

## 0.11.0 (2026-12-02)

- **Agent packs with `pack.json`.** A pack in `packs/<id>/` now describes itself: id, name, version, the modules
  it serves, its team folder and lead, and `routes` for `/task`. Format in `packs/README.md`, a minimal example in
  `examples/pack-template/`.
- `install.py` checks every `pack.json` and sets the `agent` field of the modules a pack serves, so the menu shows
  the pack as a label. `--remove-pack <id>` sets those parts back to `basic`. A part named in `modules` that does
  not exist yet is reported, not an error.
- `/task`: `dispatch.py --pack <id> [--module <m>]` takes the team folder and lead from `pack.json` and starts the
  lead with `--agent`, so the lead is the main session and may start its own subagents. A pack worker gets the
  root folder as an extra directory.
- The app shows pack skills and pack agents with the pack as label (Playbook), and Mission Control lists the
  installed packs.
- Content and Ads apps: a pack only counts for an app when its `pack.json` names that app under `modules` (or has
  no `modules`). Folders starting with `_` or `.` in `packs/` are skipped.
- Company Brain: the `brain-curator` agent is gone; the Chief of Staff routes and `brain-reader` stays for reading.
- CI installs the example pack in a clean copy and checks the label and the lookup order.

## 0.10.0 (2026-12-02)

- **Sales** (Operations > Sales, data in `sales/leads.json`): Overview, Leads, Pipeline and a page per lead with its
  timeline.
  - Leads as a table: choose and hide columns, sort on any column, group by stage, label, source, sector or batch.
  - Filters that combine: stage, label, source, channel, service, sector, city, language, batch, score from and to,
    next action overdue, today or within 7 days, no next step, no contact for 7, 14 or 30 days, open only. Filters
    live in the address, so a view is a link.
  - Fixed views (Follow up today, Hot without a next step, New from lead magnet, To qualify, Outreach ready, Quiet
    14+ days, Nurture) plus your own saved views.
  - Log contact: channel, note, next action and date (both required). Last contact becomes today.
  - Edit stage, label, next action and date right in the row. Bulk: stage, label, next action, outreach drafts.
    Undo after every bulk change and stage change.
  - Pipeline: drag a lead to another stage, with Undo.
  - Outreach drafts are files in `sales/drafts/` and wait in Approve. Approve marks them approved; you send them
    yourself. Nothing is ever sent.
  - Fields: language, batch, company size and sector keywords next to the usual ones.
- **Projects** (Operations > Projects, data in `projects/projects.json`): Overview, Table, Board and a page per
  project.
  - Change the status anywhere: in the table row, by dragging on the board, on the project page, or with Mark
    delivered. With Undo.
  - Table with type, next step and progress (share of done tasks). Filters: status, type, client, deadline,
    progress, show delivered. Fixed views: Active, Waiting for client, Due this week, Overdue, Ready for delivery,
    Delivered, plus your own.
  - Two statuses added: Kickoff planned and Ready for delivery.
- Base skills `lead-update`, `outreach-draft` (Sales) and `project-update` (Projects) for Claude Code.
- Settings > Money: base currency and country with a VAT preset or your own rate, also in the setup wizard. Sales
  shows values in that currency.
- Today shows follow-ups and deadlines; Mission Control counts outreach drafts in the queue.
- Demo company Fernhill Roasters has made-up leads, an outreach draft and projects. In demo mode Sales and Projects
  work on a copy in memory and never write to disk.

## 0.9.0 (2026-12-08), first open release

- The app (`shell/`, `npm start`): your OS as a tree in the sidebar, read from `modules.json`. Home with Today and
  Approve (same queue as `/today` and `/approve`), Brain (knowledge, wiki, proposals, capture), Content and Ads
  started and shown inside the app, Playbook (skills, agents, context, docs), Settings (integrations, parts,
  appearance). Setup wizard on first start. Demo company Fernhill Roasters (`npm run demo`, read-only). Light and
  dark, Shift + D. No database server.
- Company Brain: knowledge, wiki, proposals, decisions, weekly review, with its own skills.
- Chief of Staff in the root folder with the rhythm Today, Week, Month, Approve, Task.
- Mission Control: `tools/mission_control.py` writes a daily page and one approval queue from your files.
- Base agent `operator` with the skills `intake` and `plain-writing`.
- Content module (local app): plan a month of posts, hooks first, approve each post. Base skills `hook-writer` and
  `caption-writer`. Made-up demo company.
- Ads module (local app): board and editor for static ads, every text a layer. Base skills `make-ad-basic` and
  `static-html-overlay`.
- Agent packs: the Content and Ads apps look for skills in their own `packs/`, then in the root `packs/`, then in
  their base skills. A task whose skill comes with a pack stays off until a pack is installed, with one line that
  says why.
- Shared UI kit with light and dark theme.
- `install.py`: checks your machine, fills in your company name, installs the apps.
- Tested on macOS. Windows not tested yet.
