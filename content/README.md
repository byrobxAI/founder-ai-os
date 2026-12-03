# content/

The work folder of Content. The Content app (`apps/content/`) keeps its data here, so your posts live next to the
rest of your company and not inside the code.

| What | Where |
|---|---|
| Posts, status and order | `state.json` |
| Briefs the app exports for a writer or designer | `briefs/` |
| Context files (pillars, tone of voice, audience, offer) | `context/`, edited in the app under Playbook |
| Uploaded images and video | `media/`, `thumbs/` |
| Your settings and optional API key | `config.local.json`, `settings.local.json` (never in git) |

Everything here except this README is yours and stays out of git (`.gitignore`). Posts are approved in the app;
nothing is ever posted from here.
