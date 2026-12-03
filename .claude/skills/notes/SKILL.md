---
name: notes
description: Turns a meeting transcript (Fireflies, Teams, Zoom, Google Meet, Plaud, Otter or pasted text) into meeting notes in wiki/Meetings/ with decisions, action items and open questions, and suggests recording decisions with /decision. Trigger on '/notes', 'take notes', 'write up this meeting', 'process this meeting', or when the user shares a transcript or meeting link.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /notes

Transcript in, meeting notes out. Meeting notes are a record of what was said, so they go straight
to `wiki/Meetings/` without a proposal. Whatever was decided and changes the truth goes through
`/decision` afterwards.

## Input

| Input | How |
|---|---|
| Fireflies, Teams, Zoom, Meet | Through MCP if available. Otherwise export the transcript and paste it |
| Plaud, Otter, another recorder | Export the text and paste it |
| The tool's own summary | Only as an extra. The transcript wins if they disagree |

## Steps

### 1. Context
Date, participants with their role, client or project (search `wiki/Clients/` and `wiki/Projects/`
by name and aliases), type of meeting. Unknown: ask.

### 2. Extract
- **Goal**: one sentence.
- **Discussed**: 2 to 4 sentences per topic.
- **Decisions**: only what was explicitly decided, with who decided.
- **Action items**: `who: what, when`. No owner named: `[owner?]`.
- **Open questions**.
- **Quotes**: 1 to 3, word for word.

### 3. Access
Is it about salaries, contracts, HR or anything else listed as confidential in
`governance/access.md`? Then `access: confidential`, and ask if these notes belong in this vault.

### 4. Preview
Show decisions and action items first; mistakes there hurt most. Wait for a yes.

### 5. Write
`wiki/Meetings/YYYY-MM-DD-<client-or-project>-<topic>.md` from `templates/meeting.md`.

### 6. Link
Do not change a client or project page directly. Make one proposal in `proposals/` that adds a
line under `## Meetings` on that page.

### 7. Follow up on decisions
Go through the decisions. Does one change a process, price, agreement or way of working? Suggest
`/decision` for each one. Do not do it automatically.

### 8. Wrap up
Action items as a separate list, ready to copy into a task list.

## Never
- Make up decisions, or write "we are considering" as a decision.
- Include small talk or personal remarks.
- Overwrite existing meeting notes.
