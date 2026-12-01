---
type: governance
date: {{DATE}}
tags: [governance, access]
---

# Access

Who may see what, and what Claude may do with it. Filled by `/start`.

## Three levels

| Level | Who reads | What Claude may do with it |
|---|---|---|
| `public` | everyone, also outside the company | Use it in anything, also public content |
| `internal` | everyone in the company | Use it in answers and internal documents. Not in public content |
| `confidential` | only the roles below | Only when someone with that role asks directly. Never pass it to another agent or put it in shared output |

The default is `internal`. Confidential is for example: salaries, HR files, contract amounts,
personal data of clients, legal matters.

## Roles

| Role | Reads | Writes (through /approve) |
|---|---|---|
| Everyone | `public`, `internal` | submit proposals |
| Domain owner | everything in their domain | their domain |
| {{ROLE_WITH_CONFIDENTIAL_ACCESS}} | also `confidential` | {{DOMAIN}} |
| Admin | everything | structure, governance |

Read access wider than write access: many people look things up in the brain, a few people keep it
up to date.

## Honest about the limit of this folder

`access:` in the frontmatter is an agreement, not a lock. Anyone who can open the folder can read
every file. Real protection:

- A **separate vault** for confidential content (`<company>-brain-confidential`), in its own folder
  or repo that only the right roles can reach.
- If the team shares through Google Drive, SharePoint or Dropbox: folder permissions on that
  separate vault.
- If the team shares through git: a separate private repo.
- An agent or workflow only gets access to the vault(s) it needs.

## Personal data (GDPR)

- Record about people only what the work needs: role, responsibilities, business contact. No
  private matters, no performance reviews in `wiki/People/`.
- Client contacts: name, role and business contact. The rest stays in the CRM.
- Someone asks for their data to be deleted: that is the only case where a file may really go. The
  admin does it by hand and logs it in `governance/changelog.md` without naming the content.
