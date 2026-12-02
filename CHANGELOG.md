# Changelog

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
