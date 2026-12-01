---
type: governance
date: {{DATE}}
tags: [governance, owners]
---

# Owners

Who decides what is true, per domain. The owner approves proposals (`/approve`) and gets
out-of-date pages back from `/check`. Filled by `/start`.

One owner per domain. A backup is allowed, for holidays and sick days. In a team of one, you own
everything. Write it down anyway.

| Domain | Folder(s) | Owner | Backup | Review every |
|---|---|---|---|---|
| Company | `knowledge/COMPANY.md`, `governance/` | {{NAME}} | | 180 days |
| Brand core | `knowledge/brand-core/` | {{NAME}} | | 90 days |
| {{DOMAIN_1}} | `knowledge/{{domain-1}}/` | {{NAME}} | | 90 days |
| Clients | `wiki/Clients/` | {{NAME}} | | 90 days |
| Processes | `wiki/Processes/` | {{NAME}} | | 180 days |
| Decisions | `wiki/Decisions/` | owner of the domain the decision is about | | not applicable |

## Admin

{{ADMIN_NAME}} manages the structure: rules, templates, fixed values. Changes to `.claude/`,
`templates/` and this file go through the admin.

## With git

If you work with a shared git repo, put this table in `.github/CODEOWNERS` too, so the owner is
automatically the reviewer of every pull request that touches their folder:

```
/knowledge/sales/    @name
/wiki/Clients/       @name
```
