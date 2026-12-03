---
type: governance
date: {{DATE}}
tags: [governance, source-authority]
---

# Source authority

Which source wins when two sources say something different. Without this list an AI picks the
newest or the longest source, and that is often the wrong one. Filled by `/start`, after that
updated through a proposal.

## Per kind of fact

| Kind of fact | Wins | Then | Never leading |
|---|---|---|---|
| Prices and rates | {{e.g. knowledge/brand-core/offer.md}} | signed quote | email, chat |
| Agreements with a client | signed contract or quote | meeting notes with a decision | a single email |
| Deal value and stage | {{CRM}} | | notes, email |
| Planning and deadlines | {{project tool}} | meeting notes | chat |
| Policy (HR, security, privacy) | approved policy document | | anything else |
| How we do something (process) | `wiki/Processes/` with `status: current` | meeting notes with a decision | what someone remembers |
| Why we do something this way | `wiki/Decisions/` | meeting notes | |
| Contact details | {{CRM}} | | email signature |

## General rules

1. A decision in `wiki/Decisions/` with `status: current` beats every other document on the same
   topic. If it is no longer right: a new decision that replaces it.
2. Newer only beats older when both are on the same level.
3. A system (CRM, accounting, project tool) beats a document about the same value.
4. What someone says in a meeting is only a fact once it is in the meeting notes under
   `## Decisions`.
5. No rule applies: name both sources, mark it as a conflict and take it to the owner. Never choose
   yourself.
