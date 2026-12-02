# Changelog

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
