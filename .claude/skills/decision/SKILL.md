---
name: decision
description: Records a decision in wiki/Decisions/ with what, why, the alternatives considered, the consequences, the owner and when to reconsider; can replace an earlier decision. Goes through a proposal to /approve. Trigger on '/decision', 'we decided', 'record this decision', 'why do we do X this way', 'this replaces the old decision'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /decision

The biggest difference between a folder of documents and a company brain: you write down **why**
something is the way it is. A decision without a reason becomes a rule nobody dares to change.

## Steps

### 1. Get the decision
From meeting notes, a raw note, an email or the conversation. The decision must actually have been
made, by a named person. "We are thinking about it" is not a decision. Unclear: ask.

### 2. Ask for what is missing
A decision is only useful with all five:
1. **Decision**: concrete enough that someone can act on it tomorrow.
2. **Why**: in the words of the person who decided.
3. **Alternatives**: what else was considered, and why not.
4. **Consequences**: which processes, pages and people it affects.
5. **Reconsider when**: under which condition it is no longer right.

If something is not in the source, ask the user. Never fill it in with an assumption.

### 3. Look for earlier decisions
Search `wiki/Decisions/` for the same topic. Found one that contradicts it? Then the new decision
replaces the old one (`replaces:`), and in the same proposal the old one gets `status: superseded`
and `replaced-by:`.

### 4. Number
The next free `D-NNNN` in `wiki/Decisions/`.

### 5. Proposal
One proposal in `proposals/` with:
- the new page `wiki/Decisions/D-NNNN-<topic>.md` (template `decision.md`)
- if needed, the change to the replaced decision
- for each page listed under "Consequences", a line that links to the decision

Owner: the owner of the domain the decision is about (`governance/owners.md`).

### 6. Wrap up
Show the proposal and name who must `/approve` it.

## Never
- Make up a reason.
- Change or delete an old decision. Only replace it.
- Record a decision without the name of who decided.
