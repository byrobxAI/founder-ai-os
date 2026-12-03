---
name: approve-proposals
description: The human gate of the company brain. Shows open proposals in proposals/ per owner, lets the owner approve, change or reject them, applies approved changes in knowledge/ and wiki/, sets verified and review-by, and logs everything in governance/changelog.md. Used by /approve for proposals. Trigger on 'what is open', 'approve', 'review the proposals', 'go through the proposals'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /approve

The only moment the memory changes. A human decides, Claude carries it out and logs it.

## Steps

### 1. Who approves
Ask the user's name, unless you already know it in this session. Check in `governance/owners.md`
which domains this person owns or backs up.

### 2. Show what is open
All proposals in `proposals/` (not in `done/`) with `outcome: open`, grouped: first this owner's,
then the rest. One line per proposal: target, action, trigger, conflict yes or no. Conflicts on top.

Proposals for a domain this user does not own: show them, but do not let the user approve them.
Name who can.

### 3. One proposal at a time
Show "What changes", the change (was and becomes) and, if there is a conflict, both sources. Ask:
**approve**, **change** or **reject**. One proposal at a time, never in bulk, unless the user
explicitly says "approve everything of mine" and there are no conflicts among them.

- **Change**: work the change into the proposal, show it again, ask again.
- **Reject**: ask for the reason in one sentence.

### 4. Apply (when approved)
- `new`: create the page. Set `status: current`, `verified: <today>`,
  `review-by: <today + period from owners.md>`, `updated: <today>`.
- `change`: change only the parts named. Set `verified`, `review-by`, `updated`. Add a line under
  `## Changes` if the page has that section.
- `replace`: old page gets `status: superseded` plus `replaced-by:`, create the new page.
- `archive`: `status: archived`. Delete nothing.
- Also update the linked lines on other pages that the proposal lists.

### 5. Close
- Proposal: `outcome: approved | rejected`, and under `## Owner decision` the name, date and reason
  if any. Move it to `proposals/done/`.
- Add a line to `governance/changelog.md`.
- `qmd update` if qmd is installed.

### 6. With git
If the vault is a git repo: commit each approved proposal with the message
`approve: <target> (<owner>)`. If the team works with pull requests and CODEOWNERS, merging the PR
is the approval; suggest that route instead of committing yourself.

### 7. Wrap up
Summary: number approved, rejected, still open (and for whom).

## Never
- Apply anything without an explicit yes from the owner or backup.
- Delete a proposal. Rejected proposals are kept.
- Change more than the proposal describes.
