---
name: capture
description: Turns one source into one raw note in raw/ (capture). Works with documents (Word, PDF, slides, spreadsheets), URLs, emails, CRM records, chat messages, pasted text, and with MCP connections when they are available (Google Drive, SharePoint, Gmail, Outlook, Notion, Slack, HubSpot, Fireflies). Trigger on '/capture', 'capture this', 'put this in the brain', 'save this document', 'process this email', or when the user shares a file or link to keep.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /capture

One source in, one raw note out. Fast and structured, so `/process` can use it later. Raw is not
the truth yet, so nobody needs to approve this step.

## Input

| Source | How |
|---|---|
| Markdown or plain text | Go straight to step 2 |
| Word, PDF, slides | Read the file. If that fails, ask the user to paste the text |
| Spreadsheet | Not the raw data. A summary of what it is, plus the key numbers with a date |
| URL | WebFetch: "give the full text without navigation" |
| Drive, SharePoint, Notion | Through MCP if available, otherwise export and paste |
| Email (Gmail, Outlook) | Through MCP: the whole thread, not only the last message |
| CRM record | Through MCP: only business fields. Do not copy contact details |
| Chat (Slack, Teams) | Through MCP or paste. The whole thread, with who said what |
| Meeting | Use `/notes` |

Check which MCP connections exist before you ask the user to paste.

## Steps

### 1. Fetch
More than about 15,000 words: work in parts and merge them.

### 2. Decide access
Does it contain salaries, contract amounts, personal data or anything listed as confidential in
`governance/access.md`? Then `access: confidential`, and do not copy the original. Only refer to it.
In doubt: ask.

### 3. Extract
- **Summary**: 2 to 3 sentences, relevant to the business (`knowledge/COMPANY.md`).
- **Facts**: at most 10, concrete, with a date for every number.
- **Decisions or agreements**: only what the source says literally, with who and when.
- **Mentioned**: clients, people, projects, processes as wikilinks. Check `wiki/` for existing names
  and aliases, so the same client does not get two spellings.
- **Quotes**: 1 to 3, word for word, in the language of the source.
- **Domain**: one of the domains in `CLAUDE.md`.

### 4. File name
A statement that carries the point. `acme-wants-monthly-report-from-q3.md`, not `acme-email.md`.
Kebab-case, at most 80 characters. If it already exists: add `-2` and say so.

### 5. Preview and approval
Show the file name, frontmatter, summary and facts. The user may change the title. "Write directly"
skips this step.

### 6. Write
`raw/<name>.md` from `templates/raw-note.md`, with `processed: false`.

### 7. After
- `qmd update` if qmd is installed.
- One line: where it is. If the source contains a decision: suggest `/decision`. If there are now
  three or more unprocessed notes on the same topic: suggest `/process <topic>`.

## Never
- Write to `knowledge/` or `wiki/`.
- Add anything that is not in the source.
- Overwrite an existing raw note.
- Copy confidential originals into the vault.
