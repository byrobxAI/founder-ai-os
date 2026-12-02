---
name: lead-update
description: Basic sales skill of Founder AI OS. Adds leads to sales/leads.json or changes them (stage, label, next action, a logged contact), from a note, a call summary or a list. An agent pack can replace this skill with a fuller version.
---

# lead-update (basic)

## Input

A note, a call summary, a list of leads (pasted, or a CSV path), or a request such as "move Larkspur to proposal".

## Steps

1. Read `sales/README.md` for the format. Read `sales/leads.json` (it may not exist yet: then start with
   `{ "version": 1, "leads": [] }`).
2. Find the lead by company or email. Two leads that look the same: ask the founder which one, do not merge.
3. For a new lead: a short unique `id` (letter `l` plus a few characters), `stage: "new"`, `created` and `updated`
   today, and one activity line `Lead added` with the source.
4. For a contact: add an activity line (newest first), set `lastContact` to the date of the contact, and set
   `nextAction` plus `nextDate`. No next step in the input: ask for it. Every open lead keeps a next step.
5. A stage change gets its own activity line: `Stage: <old> to <new>`.
6. Only fill fields you know. Never invent a value, a score, a name or an email.
7. Write the file back as valid JSON with two spaces. Report what changed, lead by lead.

## Never

Send a message, delete a lead, or change leads the request does not name.
