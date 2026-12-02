# Projects

Your projects, in one local file. The app (Operations, Projects) shows them as a table, a board and a page per
project. Claude Code reads and changes the same file with the skill in `skills/`.

| Path | What | In git |
|---|---|---|
| `projects.json` | all projects with their tasks | no (your data) |
| `skills/` | base skill `project-update` | yes |

## In the app

- **Overview:** active projects, overdue, due this week, ready for delivery.
- **Table:** name, client, status, type, next step, progress and deadline. Change the status, the next step or the
  deadline in the row; Mark delivered with one click. Filters combine: status, type, client, deadline (overdue,
  due this week, none), progress (not started, under way, all tasks done) and Show delivered. Fixed views: Active,
  Waiting for client, Due this week, Overdue, Ready for delivery, Delivered. Save your own view (in this browser).
- **Board:** drag a project to another status. Delivered and Stopped stay folded until you show them.
- **Project page:** status, Mark delivered, next step, dates, notes and tasks. Progress is the share of done tasks.

Every status change can be undone from the message that appears.

## Format of projects.json

```json
{
  "version": 1,
  "projects": [
    {
      "id": "p1a2b3",
      "name": "Project name",
      "client": "Client or internal",
      "type": "Client project",
      "status": "in_progress",
      "nextStep": "Send for feedback",
      "start": "2026-11-20", "deadline": "2026-12-12", "delivered": "",
      "notes": "",
      "created": "2026-11-20", "updated": "2026-12-02",
      "tasks": [ { "id": "t1", "title": "First version", "done": true, "due": "" } ]
    }
  ]
}
```

- `status`: `planned`, `kickoff` (kickoff planned), `in_progress`, `waiting` (waiting for input), `review`,
  `ready` (ready for delivery), `delivered`, `on_hold`, `stopped`. Delivered and stopped count as closed.
- `type` is free text; the filter lists the types you use.
- `nextStep` is free text; the app suggests: Send proposal, Schedule kickoff, Wait for input, Do the work,
  Internal review, Send for feedback, Process revisions, Prepare delivery, Hand over, Send invoice, Archive.
