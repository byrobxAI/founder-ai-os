# Sales

Your leads, in one local file. The app (Operations, Sales) shows them as a table, a pipeline and a page per lead.
Claude Code reads and changes the same file with the skills in `skills/`. Nothing is ever sent from here.

| Path | What | In git |
|---|---|---|
| `leads.json` | all leads with their timeline | no (your data) |
| `drafts/` | outreach drafts, one markdown file per lead; they show up in Approve | no (your data) |
| `skills/` | base skills `lead-update` and `outreach-draft` | yes |

## In the app

- **Overview:** open leads, who to follow up today, the pipeline per stage.
- **Leads:** a table. Choose columns, sort on any column, group by stage, label, source, sector or batch. Filters
  combine (stage, label, source, channel, service, sector, city, language, batch, score from and to, next action
  overdue, today or this week, no contact for 7, 14 or 30 days, open only). Filters live in the address, so a view
  is a link. Fixed views on top: Follow up today, Hot without a next step, New from lead magnet, To qualify,
  Outreach ready, Quiet 14+ days, Nurture. Save your own view with one click (stored in this browser).
- **Inline edit:** stage, label, next action and its date, right in the row.
- **Bulk:** select leads, then set the stage, the label or the next action at once, or make outreach drafts.
  Every bulk change can be undone.
- **Log contact:** how (email, DM, call, meeting), a short note, and the next action plus its date. Both are
  required: every open lead keeps a next step. Last contact becomes today.
- **Pipeline:** drag a lead to another stage. The move lands in the timeline and can be undone.

## Outreach drafts

The app writes a starting point to `drafts/<date>-<company>-<id>.md` with `status: draft`. Ask Claude Code to
tailor it (skill `outreach-draft`). The draft shows up in Approve. Approve sets `status: approved`: you then send
it yourself, from your own mail or DM. Founder AI OS never sends a message.

## Format of leads.json

```json
{
  "version": 1,
  "leads": [
    {
      "id": "l1a2b3",
      "company": "Company or name",
      "contact": "Full name", "role": "", "email": "", "phone": "", "linkedin": "", "website": "",
      "sector": "", "keywords": "", "size": "", "city": "",
      "stage": "new",
      "label": "hot",
      "score": 70, "value": 2400,
      "source": "Website form", "channel": "Email", "service": "", "language": "EN", "batch": "",
      "nextAction": "Send a short proposal", "nextDate": "2026-12-10",
      "lastContact": "2026-12-02",
      "notes": "",
      "created": "2026-11-20", "updated": "2026-12-02",
      "activity": [ { "date": "2026-12-02", "kind": "call", "note": "Wants a trial first" } ]
    }
  ]
}
```

- `stage`: `new`, `qualifying`, `contacted`, `discovery`, `proposal`, `negotiation`, `won`, `lost`, `nurture`.
  Won, lost and nurture count as closed.
- `label`: `hot`, `warm`, `trigger` (waiting for a trigger), `cold`, `nofit`, or empty (not qualified yet).
- `activity.kind`: `email`, `dm`, `call`, `meeting`, `other`, `note`, `stage`. Newest first.
- `value` is a plain number in the base currency from Settings, without VAT. Dates are `YYYY-MM-DD`.

Change the file while the app is closed, or reload the page after a change.
