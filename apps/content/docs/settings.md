# Settings

Open **Settings** in the sidebar.

| Setting | What it does |
|---|---|
| Appearance | **Light** (default) or **Dark**. Also the row at the bottom of the sidebar, or **Shift + D** (not while typing). Remembered in this browser |
| Account | Your name or account name. Claude writes for it |
| Pillars and targets | The themes of your content, with a target percentage. Add (up to 8), rename or remove. Targets should add up to 100 |
| Channels | Where you post. Tick the channels, or add your own. The first channel is the default for new posts |
| Posting days | The weekdays you post on. New items are only placed on these days |
| Posts per posting day | How many posts a posting day gets before the next day is used |
| AI | Automatic, Claude Code on this computer, or Claude API (your key). **Check connection** tests it. See [SETUP.md](../SETUP.md), step 5 |
| API key | Only for the Claude API route. Stored on your computer in `data/settings.local.json` |
| Setup | **Run setup again**. Your posts stay |

Press **Save settings**. Your settings are saved in `data/config.local.json`; the defaults stay in
`config/content-os.config.json`. To start over with the defaults, close Content OS and delete
`data/config.local.json`.

Removing a pillar does not change existing posts: they keep the pillar id and show "No pillar" until you pick
another one in the post panel.

## Advanced: environment variables

| Variable | What it does |
|---|---|
| `PORT` | Another port than 4790 |
| `ANTHROPIC_API_KEY` | API key from the environment instead of Settings |
| `CLAUDE_BIN` | Full path to the `claude` program, if Content OS does not find it |
| `CONTENT_OS_DATA` | Another folder for your data instead of `data/` |
