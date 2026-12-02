# Setting up Content OS

This guide is for people who do not program. It takes about 15 minutes the first time. You install one
free program (Node.js), unzip Content OS, start it, and connect Claude.

You will type a few commands. Copy them exactly as shown, paste them, and press Enter.

## Before you start

You need:

1. **A Mac or a Windows PC.** Version 1.0 is tested on macOS. Windows 10 or 11 should work with the start file
   for Windows, but has not been tested yet. If something does not work on Windows, email support.
2. **A Claude subscription.** Content OS uses Claude to write hooks and captions. There are two ways to
   connect it (step 5). The easiest is Claude Code, which comes with a paid Claude plan (Pro or Max). Max
   gives you the most usage, which helps when you write captions for a whole month in one go.
   The other way is your own Anthropic API key, which is billed per use by Anthropic.
3. **About 200 MB of free disk space**, plus room for the photos and videos you add. Content OS keeps a
   copy of every file you drop in.
4. **Chrome, Edge, Safari or Firefox.**

## Step 1. Install Node.js

Node.js is the free program that runs Content OS on your computer.

1. Go to **nodejs.org** and download the version marked **LTS**.
2. Open the downloaded file and click through the installer with the default choices.
3. Check that it worked:
   - **Mac:** open **Terminal** (press Cmd + Space, type `Terminal`, press Enter).
   - **Windows:** open **PowerShell** (press the Windows key, type `PowerShell`, press Enter).
   - Type this and press Enter:

     ```
     node -v
     ```

   You should see a version number such as `v22.11.0`. The first number must be **20 or higher**.
   If you see "command not found" or "not recognized", close the window, open a new one and try again.
   Still not working: restart your computer once.

## Step 2. Unzip Content OS

1. Find the file `content-os-v1.3.1.zip` in your Downloads.
2. **Mac:** double-click it. **Windows:** right-click, choose **Extract All**, then **Extract**.
3. Move the folder `content-os` to a place you will remember, for example your Documents folder.
   Do not leave it in Downloads: your plan and uploads are saved inside this folder.

## Step 3. Start Content OS

### The easy way: double-click

- **Mac:** open the `content-os` folder and double-click **`Start Content OS.command`**.
  The first time, macOS may say it cannot open the file because it comes from the internet. Then:
  right-click the file, choose **Open**, and click **Open** again. You only do this once.
  If macOS still refuses: open **System Settings**, **Privacy & Security**, scroll down and click
  **Open Anyway** next to the message about the file.
- **Windows:** open the `content-os` folder and double-click **`Start Content OS.bat`**.
  If Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.

A window with text opens. The first time it installs one small part from the internet (about a minute).
Then it says:

```
Content OS is running at http://localhost:4790
```

and your browser opens Content OS. **Leave that text window open** while you use Content OS. Closing it
stops the app.

### The manual way: commands

If double-clicking does not work, use Terminal (Mac) or PowerShell (Windows):

1. Type `cd ` (with a space after it), then drag the `content-os` folder onto the window, and press Enter.
2. Type these two commands, one at a time:

   ```
   npm install
   npm start
   ```

3. Open your browser and go to **http://localhost:4790**

## Step 4. The setup

On the first start, Content OS opens a short setup in five steps:

1. **Welcome.**
2. **Your account**: your name or account name. Claude writes for it.
3. **Pillars**: the themes your content is about, with the share you aim for. The start values (Teach, Proof,
   Behind the scenes, Personal) are neutral. Rename them, add or remove.
4. **Channels and posting days.**
5. **Connect Claude**, with a **Check connection** button. See step 5 below. You can skip this and connect later.

Then you see the **Plan** screen: the Upload Bay on the left, this month's calendar on the right. In the left
sidebar: Plan, Write, Approve, Mix and Settings. A switch at the bottom of the sidebar changes between light and
dark.

You can change everything later in **Settings**, or run the setup again from there. More in
[docs/setup-wizard.md](docs/setup-wizard.md) and [docs/settings.md](docs/settings.md).

## Step 5. Connect Claude

In the setup (step 5) or in **Settings**, under AI, choose one of these. Then press **Check connection**: Content
OS asks Claude for one word and shows whether it answered, and how fast.

### Option A: Claude Code (uses your Claude subscription)

1. Install Claude Code by following the official guide at **docs.claude.com** (search for
   "Claude Code quickstart"). It installs with one command.
2. Start it once in Terminal or PowerShell by typing `claude` and pressing Enter, and log in with your
   Claude account. Then close that window.
3. Stop Content OS (close its text window) and start it again (step 3), so it finds Claude Code.
4. In Settings, choose **Claude Code on this computer**. If it says "Claude Code not found on this
   computer", see Troubleshooting below.

Content OS starts Claude Code in the background for each request, so writing hooks or a caption can take
up to a minute. Content OS gives up after 4 minutes.

### Option B: your own Anthropic API key

1. Create a key in the Anthropic Console (**console.anthropic.com**, under API keys). Usage is billed by
   Anthropic to your account.
2. In Settings, choose **Claude API (your key)**, paste the key and save.

The key is stored only on your computer, in `data/settings.local.json`.

**Automatic** (the default) uses the API key if one is set, and otherwise Claude Code if it is found.

## Step 6. Your first run

1. Go to **Plan**. Drag a few photos or videos onto the Upload Bay, or click **Add photos and videos**.
2. Watch them gather in the orb and fly to days in the calendar. Exact duplicates go to the Duplicates tray.
3. No photos yet? Click **Ideas for open days**: Claude proposes one idea per open posting day. They land in the
   calendar as proposals.
4. Click a post in the calendar. A panel opens on the right. Type a one-line **brief**: what is this post about?
5. Click **Write hooks**. You get five options; the one Claude would choose has a star. Pick one.
6. Click **Write caption**. It only works after you picked a hook. Edit the text if you like.
7. For a carousel: set the format to Carousel and click **Write slide text**. Copy it, or export it as a brief.
8. Click **Ready for approval**. It now waits in **Approve**.

For many posts at once, use the **Write** screen: hooks for the whole month in one go, then captions.

Before you write a month of captions, fill in your Playbook so Claude sounds like you: **Playbook** in the
sidebar, see [docs/playbook.md](docs/playbook.md).

## Stopping and starting again

- Stop: close the text window (or press Ctrl + C in it).
- Start: double-click the start file again. Your plan is still there.

## Backing up

Everything you make is in the `data` folder inside `content-os`. Copy that folder to back it up. To move
to a new computer: install Node.js there, unzip Content OS, and copy your `data` folder into it.

## Troubleshooting

| What you see | What to do |
|---|---|
| `node` is "not found" or "not recognized" | Install Node.js (step 1), then open a new Terminal or PowerShell window |
| `Error: listen EADDRINUSE` | Content OS is already running, or another program uses port 4790. Close the other Content OS window. Or start on another port: Mac `PORT=4795 npm start`, Windows PowerShell `$env:PORT=4795; npm start`, then open http://localhost:4795 |
| The browser says "This site can't be reached" | The text window is closed or shows an error. Start Content OS again |
| "AI: not connected" in the sidebar | Connect Claude in Settings (step 5) |
| "Claude Code not found on this computer" | Check that `claude --version` works in a new Terminal or PowerShell window. Then restart Content OS. On a Mac, if it still is not found, start Content OS from that same Terminal with `npm start` |
| "The Anthropic SDK is not installed" | Run `npm install` in the `content-os` folder (step 3, manual way) |
| "Check connection" says not connected | Read the message under the button. For Claude Code: is `claude` logged in? For the API: is the key right and is there credit? |
| Hooks or caption fail with an API error | Check the key in Settings, and check in the Anthropic Console that your account has credit |
| A photo shows only its file type instead of a thumbnail | Your browser cannot read that format (often HEIC). The file is still saved. Export as JPEG if you want a thumbnail |
| `npm install` fails | Check your internet connection and try again. Content OS still runs without it, only the API key route needs it |

## Support

Open an issue on the Founder AI OS repository on GitHub. Include what you see (a screenshot of the text window helps) and whether you use a Mac or Windows.

## Where things are stored

| What | Where |
|---|---|
| Your photos and videos (copies) | `data/media/` |
| Thumbnails | `data/thumbs/` |
| Your plan, hooks, captions and slide text | `data/state.json` |
| Carousel briefs you exported | `data/briefs/` |
| Your settings | `data/config.local.json` |
| Your API key and AI choice | `data/settings.local.json` |

Nothing leaves your computer, except the request you start yourself when you press a Claude button (ideas,
hooks, caption, slide text, clean up, check). That request (brief, pillar, format, channel, the text of the post
and the thumbnail or image) goes to Claude, through the route you chose.
