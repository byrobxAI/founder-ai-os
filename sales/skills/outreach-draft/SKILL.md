---
name: outreach-draft
description: Basic outreach skill of Founder AI OS. Writes or tailors a short first message for one lead as a draft in sales/drafts/, for the founder's approval. Never sends. An agent pack can replace this skill with a fuller version.
---

# outreach-draft (basic)

## Input

A lead (company, or the path of a draft the app made in `sales/drafts/`).

## Steps

1. Read the lead in `sales/leads.json`, and `company-brain/knowledge/brand-core/` for voice, offer and audience.
2. Write one message: a greeting with the first name, one line on why this company in particular (from the lead's
   notes, sector or source; no made-up facts), one line on what you offer that fits, and one easy question.
   At most 90 words. Plain words, no hype. Use the `plain-writing` skill.
3. Write it to the existing draft file, or a new one: `sales/drafts/<YYYY-MM-DD>-<company>-<lead id>.md` with front
   matter `type: outreach-draft`, `status: draft`, `date`, `lead`, `company`, `channel`. Sections `## To`,
   `## Message`, `## Approval` (empty).
4. Add one activity line to the lead: `Outreach draft ready for Approve (not sent)`.
5. Report the path. The founder approves it in Approve and sends it personally.

## Never

Send, schedule or queue the message anywhere. Change the status to approved yourself.
