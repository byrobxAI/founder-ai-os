# Changelog

## 1.3.3 (2026-12-03)

- Larger views. The Upload Bay on Plan is wider, fills the screen height and has a full screen button; the orb grows with it.
  Mix shows a thicker pillar bar and thicker target tracks, all tracks line up, and small labels are at least 13 px.
  On a phone the Upload Bay stays at most one screen wide and the Mix rows wrap.

## 1.3.2 (2026-12-02)

- Language check in CI: the repository is English only.
- One version heading per release in this changelog.

## 1.3.1 (2026-12-02)

- Agent packs: a folder in `packs/` only counts for this app when its `pack.json` names the app under
  `modules` (or has no `modules`). Two packs with a skill of the same name for different apps no longer clash.
  Folders whose name starts with `_` or `.` are skipped.

## 1.3.0 (2026-12-01)

Playbook. Tested on macOS. Windows: not yet tested.

- New in the sidebar: **Playbook**, with **Context**, **Skills** and **Docs** under it. The names match the folders
  `context/`, `skills/` and `docs/`.
- Context: seven files in `context/` (pillars, tone of voice, audience, hooks, calls to action, do's and don'ts,
  channels) as cards, each with a status (current, outdated after 90 days, missing), the date it was last updated,
  and which skills read it. Open, edit and save in the app, or in any text editor.
- **Fill with agent** on a missing file: Claude asks a few questions and drafts the file from your answers, marking
  what it does not know. You check the draft before it is saved.
- **Example** per file: the same file for the demo company in `examples/demo-company/` (based on its public website; example posts
  made up). Demo mode shows its logo and name.
- Skills: every skill with one sentence on what it does, where it is used, which context it reads and when it was
  last used. Labelled basic, or with the name of an agent pack when it comes from `packs/<name>/skills/`.
- Docs: your own docs (content rhythm, example posts) and the guides of this app.
- Claude now gets, per task, only the context files that task reads (listed in `playbook.json`).
- The `brand/` folder is replaced by `context/`. Filled-in brand files from 1.2 are still read when the context
  files are empty.
- New look, light and dark: white cards on warm paper, a large icon and a serif title on every screen, a short lead
  line under the title, soft status pills, new line icons in the sidebar, and small drawings when a list is empty.
  Contrast checked in both themes (text at least 4.5 to 1).
- Agent packs: skills are looked up in `packs/<name>/skills/` first (one folder or a list of folders, set as
  `packsPath`), then in `skills/`. A task whose skill is not installed no longer runs on hidden rules: its button stays
  off and says in one line that the task comes with an agent pack. You can always do the task by hand.

## 1.2.0 (2026-12-01)

Dark theme on every screen, and a few fixes. Tested on macOS (clean install). Windows: not yet tested.

- Dark theme finished on every screen: setup, Plan, Write, Approve, Mix, Settings, the post panel and the empty
  states. Light stays the default.
- Three ways to switch: the **Light / Dark** row at the bottom of the sidebar, **Appearance** in Settings, and the
  shortcut **Shift + D** (not while typing in a field). The choice is remembered in this browser and is applied before
  the page draws, so it never flashes light first. Without a choice the app is light, also when your computer is set
  to dark.
- Contrast checked in both themes: text at least 4.5 to 1, field outlines at least 3 to 1. Scrollbars follow the theme.
- On a phone the top bar keeps only the theme switch; the demo label and the AI status stay in the screens.
- Fixed: the **Back** button showed on the first step of the setup.

## 1.1.0 (2026-11-30)

A new look and the full writing flow. Tested on macOS (clean install, Claude Code route). Windows: not yet tested.

- New look: light by default (warm paper, one green action colour), dark as a switch. Two fonts included
  (Hanken Grotesk and Newsreader italic, SIL Open Font License).
- Setup on first start: account, pillars, channels and posting days, connect Claude with **Check connection**.
  Run it again from Settings.
- Write screen: the month in batches, in one order. Hooks first, then you pick one, then the caption, then the
  slide text for carousels. Batch runs with progress and a stop button.
- Hook gate: the caption waits until you picked a hook. Claude's choice is starred. Hooks with a blank like `[X]`
  need filling in before they can be picked.
- Ideas for open days: one idea per open posting day, with pillar, format, the question it answers, the final
  image and the source it needs. Ideas are proposals.
- Formats per post: Single, Carousel, Reel, Text. Attach your own image, video or carousel file (PDF) to any post.
- Slide text for carousels: written per slide, editable, **Copy slide text**, and **Export brief** as Markdown and
  JSON in `data/briefs/`. Content OS does not render slides.
- Clean up (removes phrases that sound like AI, keeps every claim) and Check post (PASS or FIX per check, never
  rewrites) in the post panel.
- Approve screen: one queue for hooks to pick and posts ready for approval, with **Take every star**, an
  approve stamp, and a note when you send a post back.
- Settings: add and remove pillars, tick channels, appearance.
- Skills: six plain-language skills in `skills/` (month-ideas, hook-writer, caption-writer, carousel-writer,
  cleanup, post-reviewer). Each also works on its own in Claude Code.
- Removed: the Data screen and the empty connector folder. No data source was connected; it returns when one is.
- Your 1.0 data keeps working: photo posts become Single, video posts Reel.

## 1.0.0 (2026-11-30)

First release.

- Upload Bay with the orb, duplicate detection, counters. Calendar with drag and drop. Hooks and captions with
  Claude. Pillar mix. Approval queue. Data screen without a source. Settings. Start files for Mac and Windows.
