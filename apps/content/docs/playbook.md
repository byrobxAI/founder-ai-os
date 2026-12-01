# Playbook

The Playbook shows what Claude knows about you (context) and what it can do (skills). Open it from the sidebar:
**Playbook**, with the sections **Context**, **Skills** and **Docs** under it. The names match the folders:
`context/`, `skills/` and `docs/`. The app and Claude Code read the same files.

## Context

Seven short files in the `context/` folder. Claude reads them on every request, each skill only the ones it needs.

| File | What you fill in |
|---|---|
| `context/pillars.md` | What you post about, and what each pillar is for |
| `context/tone-of-voice.md` | How you sound: language, words you use and avoid, lines that sound like you |
| `context/audience.md` | Who you write for, their problem in their own words, objections. Claude uses it to choose words and never names your audience in a post |
| `context/hooks.md` | Rules for the first line, patterns that work for you and patterns you avoid |
| `context/cta.md` | What a post asks the reader to do, and the free resources you point to |
| `context/dos-and-donts.md` | Hard rules for every post, and the claims you can and cannot make |
| `context/channels.md` | Where you post, which formats work there, how a post differs per channel |

Each card shows a status:

- **Current:** filled in and updated in the last 90 days.
- **Outdated:** filled in, but not updated for more than 90 days. Read it again and save it, even without changes.
- **Missing:** the file is not there, or still has a `[FILL IN ...]` left.

### Filling in a file

- **Fill with agent:** Claude asks a few questions, drafts the file from your answers and marks what it does not
  know with `[FILL IN ...]`. You read the draft and press **Save to file**. Nothing is saved before that.
- **Fill in yourself** or **Edit:** the file opens in the app. It is plain Markdown. Replace every `[FILL IN ...]`
  with your own words. Short is fine.
- **In any text editor:** the files are plain text in `context/`. Remove the `_status: skeleton` line when you are
  done. The next request uses your changes, no restart needed.
- **Example:** shows the same file for the demo company (see `examples/demo-company/README.md`), as a model. It is based
  on that company's public website; the example posts in it are made up.

A file only counts as filled in once no `[FILL IN` is left, so Claude never gets placeholder text as if it were
yours. Until then Claude keeps the voice plain and direct.

## Skills

The instructions Claude follows for each task, read from the skill folders, so the list always matches what runs.
Per skill: what it does in one sentence, where it is used in the app, which context files it reads, and when it
was last used. The label says where it comes from: **basic** (in `skills/`) or the name of an agent pack (in
`packs/<name>/skills/`). A pack skill you do not have shows greyed out.

Press **Read** to see a skill. Edit a skill in its `SKILL.md`: the next request uses it.

## Docs

- **Your docs** in `context/docs/`: your content rhythm and example posts that did well. For you, not read by
  Claude.
- **Guides:** how Content OS works (this folder). Read only.

## With Claude Code

Open the `content-os` folder in Claude Code and ask it to interview you and fill in the files in `context/`. It
reads `playbook.json` to see which skill reads which file.
