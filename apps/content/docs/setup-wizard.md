# The setup

The first time you open Content OS, a short setup walks you through five steps. You can change every answer
later in **Settings**, and run the setup again from there (your posts stay).

| Step | What you set | Why |
|---|---|---|
| Welcome | Nothing | What Content OS does and does not do |
| Your account | Your name or account name | Claude writes for this account |
| Pillars | Three to five themes, each with a target share | New items get the pillar that is furthest below its target. See [pillar-mix.md](pillar-mix.md) |
| Channels and posting days | Where you post, and on which weekdays | New items land on your posting days |
| Connect Claude | Claude Code or your own API key, then **Check connection** | Ideas, hooks, captions and slide text. See [SETUP.md](../SETUP.md), step 5 |

## Check connection

The button saves your choice and asks Claude for one word. You see "Connected", with how long Claude took to answer, or
the reason it did not work. Claude Code can take a few seconds to start.

## Skipping Claude

You can finish the setup without Claude. Everything else works: the Upload Bay, the calendar, the mix, approval.
Where Claude would write, you see an empty field with a short explanation, and you type your own text. Content
OS never fills a field with made-up text.

## Where your answers go

`data/config.local.json` (account, pillars, channels, days) and `data/settings.local.json` (AI choice and key).
The defaults stay in `config/content-os.config.json`.
