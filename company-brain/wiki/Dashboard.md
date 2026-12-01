---
type: dashboard
tags: [dashboard]
---

# Dashboard

Start page of the brain. The tables fill themselves with the Obsidian plugin **Dataview**. Without
Dataview: open `governance/brain.base` (Obsidian Bases, built in since Obsidian 1.9) for the same
overviews.

## What should I check?

```dataview
TABLE WITHOUT ID file.link AS "Page", owner AS "Owner", review-by AS "Review by"
FROM "knowledge" OR "wiki"
WHERE status = "current" AND review-by AND date(review-by) < date(today)
SORT review-by ASC
```

## Open proposals

```dataview
TABLE WITHOUT ID file.link AS "Proposal", target AS "Target", owner AS "Owner", conflict AS "Conflict"
FROM "proposals"
WHERE type = "proposal" AND outcome = "open"
SORT date ASC
```

## Latest decisions

```dataview
TABLE WITHOUT ID id AS "ID", file.link AS "Decision", decided-on AS "Date", status AS "Status"
FROM "wiki/Decisions"
WHERE type = "decision"
SORT decided-on DESC
LIMIT 10
```

## Clients

```dataview
TABLE WITHOUT ID file.link AS "Client", client-status AS "Status", owner AS "Owner"
FROM "wiki/Clients"
WHERE type = "client"
SORT file.name ASC
```

## Recent meetings

```dataview
TABLE WITHOUT ID file.link AS "Meeting", client AS "Client", date AS "Date"
FROM "wiki/Meetings"
SORT date DESC
LIMIT 10
```

## Latest check

```dataview
LIST FROM "governance/checks" SORT file.name DESC LIMIT 1
```
