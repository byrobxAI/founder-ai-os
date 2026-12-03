---
name: start
description: Sets up the company brain for a business. A guided interview in five phases (company and brand core, domains and owners, sources and source authority, access, first sources), with a yes from the user after each phase. Fills knowledge/COMPANY.md, knowledge/brand-core/, governance/, the domain folders and the placeholders in CLAUDE.md. Trigger on '/start', 'set up the brain', 'setup', 'let's begin', 'continue the setup', or when CLAUDE.md still has placeholders.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /start

Set it up once, so every skill after this knows which company it works for, who decides and which
source wins. Work phase by phase. After each phase: one status line ("Phase 2 of 5 done: domains
and owners are set") and an explicit question if you may go on. Never move on without asking.

**Team of one?** Then you own everything. Keep phases 2 to 4 short: one line per question is enough.
Write it down anyway, so a future hire or agent can read it.

## 0. Check the current state

Read `CLAUDE.md`, `knowledge/COMPANY.md`, `knowledge/brand-core/` and `governance/`. No placeholders
left? Then ask: update (only the empty parts) or start over? A phase half done? Continue there.

Tell the user in two lines what will happen: five phases, about 30 to 45 minutes in total, they can
stop after any phase and run `/start` again later to continue.

## Phase 1. The company and the brand core

### 1a. The company

Ask the questions one at a time. Ask again if an answer is too vague to work with.

1. Name of the company, and in one sentence what it does.
2. For whom? As concrete as possible. Business customers: sector, size and the role of the buyer.
   Consumers: who they are and what situation they are in.
3. How many people, and which teams or roles (sales, delivery, operations, finance, ...)?
4. Language of the brain.
5. What must Claude never do in this brain?

Write `knowledge/COMPANY.md` (preview first) and fill in `CLAUDE.md`: `{{COMPANY_NAME}}`,
`{{ONE_PARAGRAPH_ABOUT_THE_COMPANY}}`, `{{LANGUAGE}}`. Fill `{{TONE_SHORT}}` after 1b. Every time
you fill a placeholder in `CLAUDE.md`, fill the same one in `AGENTS.md` (it is a copy for other
agent tools).

`COMPANY.md` is the short map of the business (team, domains, systems). The brand core in 1b is what
every writing and selling employee reads. Some facts appear in both. That is fine: `COMPANY.md`
links to the brand core and does not repeat the details.

### 1b. The brand core

Fill `knowledge/brand-core/` (the base that every employee and project reads). One file at a time.
Keep it short, about 20 minutes in total. Use the user's own words.

| File | Ask for |
|---|---|
| `company.md` | Since when, team, location and market, why the company exists (a few sentences) |
| `offer.md` | Each product or service: what it delivers, for whom, the price **with the date** of that price. What makes it different. What you do not do |
| `audience.md` | Who the ideal customer is, where they spend time, their pain **in their own words** (real phrases they say), their objections and your answer |
| `voice.md` | How you talk, written as **rules**, not adjectives: sentence length, words you always use, words you never use. Then one example sentence in your voice |
| `visual-identity.md` | Colours (hex), fonts you have a licence for, where the logo files are. Skip if the user has none yet |
| `market.md` | Two or three competitors or alternatives, and how you are different |
| `proof/` | Real cases, reviews and results, each with a source and permission to use it |

Rules for 1b:

- **Voice as rules, not adjectives.** "Friendly, professional, warm" tells an employee nothing. If
  the user gives adjectives, ask: "What does that look like in a sentence? What would you never say?"
- **Never invent proof.** No numbers, quotes or results the user did not give you with a source. No
  proof yet? Leave `proof/` empty and say that an empty page is honest.
- **Prices always with a date.** No price yet: write "not set" and the date.
- **Unknown stays empty.** A field the user cannot answer stays empty. Do not fill it with a guess.
- Already have brand files from another tool or project? Use `/migrate` instead of asking again.

For each file: show a preview, then write it. Set the frontmatter: `status: current` (or `draft`
when it is still mostly empty), `owner`, `sources: ["/start interview <date>"]`, `verified` and
`updated` (today), `review-by` (today + 90 days). Then fill `{{TONE_SHORT}}` in `CLAUDE.md` with
three to six words taken from `voice.md`.

## Phase 2. Domains and owners

1. Suggest domains based on the teams from phase 1. Use the company's own words ("Accounts" if they
   say that, not "Clients"). Keep it shallow: a domain is a folder, not a tree. A small business may
   need only one or two domains next to `brand-core`.
2. For each domain: who is the owner, who is the backup, and how often must the knowledge be
   reviewed (default 90 days, policy 180)?
3. Who is the admin of the structure?

For each domain, create `knowledge/<domain>/CLAUDE.md` from `knowledge/_example-domain/CLAUDE.md`.
Fill `governance/owners.md` and the `{{DOMAINS_TABLE}}` in `CLAUDE.md`. Make a person page in
`wiki/People/` for each owner (template `person.md`, only role and domain).

Clients, Projects or other wiki folders that do not fit (for example no external clients): leave
them in place but do not mention them in `CLAUDE.md`. Delete nothing.

## Phase 3. Sources and source authority

1. Where does the knowledge live now? Drive, SharePoint, Notion, email, Slack or Teams, CRM,
   project tool, meeting recorder, people's heads.
2. Which of these have a connection (MCP) in Claude Code? Check what is available. Whatever has no
   connection gets pasted or exported.
3. Go through `governance/source-authority.md`: for each kind of fact, which system or document
   wins? Replace the placeholders with the real systems. Kinds of fact that do not apply: remove.

## Phase 4. Access

1. What is confidential in this company? Give examples if the user is unsure (salaries, HR, contract
   amounts, personal data).
2. Which roles may see it?
3. How does the team share the folder: Obsidian Sync, git, Drive/SharePoint/Dropbox, or not yet?

Fill `governance/access.md`. If there is confidential content, advise a separate vault and explain
why (`access:` is an agreement, not a lock).

## Phase 5. First sources

Start small: one client, one project or one process people often ask about. Not the whole archive.

1. Ask for three to five sources about that one topic.
2. Run `/capture` for each source.
3. Run `/process` on the topic. That gives proposals.
4. Let the owner run `/approve`. Now the first page is in the memory.
5. Ask a question with `/ask` to show that it works.

## Wrap up

Sum up: what is in the brain, who owns what, where the folder lives, how the team shares it. Give
the maintenance rhythm:

- New source in: `/capture`
- Had a meeting: `/notes`
- Decided something: `/decision`
- Every week: `/check`, then `/approve` on what is open

## Never

- Fill in owners, systems, domains, prices or proof the user did not mention.
- Go to the next phase without a yes.
- Pull in the whole archive at once.
