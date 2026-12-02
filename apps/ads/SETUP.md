# Setting up Ads OS

This guide is for people who do not program. It takes about 15 minutes the first time. You install one free
program (Node.js), unzip Ads OS, start it, connect Claude, and choose how you make photos.

You will type a few commands. Copy them exactly as shown, paste them, and press Enter.

## Before you start

You need:

1. **A Mac or a Windows PC.** Version 1.0 is tested on macOS. Windows 10 or 11 should work with the start file for
   Windows, but has not been tested yet. If something does not work on Windows, email support.
2. **A Claude subscription.** Ads OS uses Claude to read your brand, write briefs, hooks and image prompts, choose a
   layout and check an ad. The easiest way is Claude Code, which comes with a paid Claude plan (Pro or Max). The
   other way is your own Anthropic API key, billed per use by Anthropic.
3. **A way to make photos**, one of three (step 6):
   - your own OpenAI API key (gpt-image, the image model behind ChatGPT), billed per image by OpenAI;
   - your own Google Gemini API key (Nano Banana), billed per image by Google;
   - no key: you make the image in the ChatGPT or Gemini app, or use your own product photos, and drop it in.
4. **About 200 MB of free disk space**, plus room for your images.
5. **Chrome, Edge, Safari or Firefox.**

## Step 1. Install Node.js

Node.js is the free program that runs Ads OS on your computer.

1. Go to **nodejs.org** and download the version marked **LTS**.
2. Open the downloaded file and click through the installer with the default choices.
3. Check that it worked:
   - **Mac:** open **Terminal** (press Cmd + Space, type `Terminal`, press Enter).
   - **Windows:** open **PowerShell** (press the Windows key, type `PowerShell`, press Enter).
   - Type this and press Enter:

     ```
     node -v
     ```

   You should see a version number such as `v22.11.0`. The first number must be **20 or higher**. If you see
   "command not found" or "not recognized", close the window, open a new one and try again. Still not working:
   restart your computer once.

## Step 2. Unzip Ads OS

1. Find the file `ads-os-v1.2.2.zip` in your Downloads.
2. **Mac:** double-click it. **Windows:** right-click, choose **Extract All**, then **Extract**.
3. Move the folder `ads-os` to a place you will remember, for example your Documents folder. Do not leave it in
   Downloads: your ads and brand are saved inside this folder.

## Step 3. Start Ads OS

### The easy way: double-click

- **Mac:** open the `ads-os` folder and double-click **`Start Ads OS.command`**. The first time, macOS may say it
  cannot open the file because it comes from the internet. Then right-click the file, choose **Open**, and click
  **Open** again. You only do this once. If macOS still refuses: open **System Settings**, **Privacy & Security**,
  scroll down and click **Open Anyway** next to the message about the file.
- **Windows:** open the `ads-os` folder and double-click **`Start Ads OS.bat`**. If Windows shows "Windows protected
  your PC", click **More info**, then **Run anyway**.

A window with text opens. The first time it installs one small part from the internet (about a minute). Then it
says:

```
Ads OS is running at http://localhost:4800
```

and your browser opens Ads OS. **Leave that text window open** while you use Ads OS. Closing it stops the app.

### The manual way: commands

1. Type `cd ` (with a space after it), then drag the `ads-os` folder onto the Terminal or PowerShell window, and
   press Enter.
2. Type these two commands, one at a time:

   ```
   npm install
   npm start
   ```

3. Open your browser and go to **http://localhost:4800**

## Step 4. The setup

On the first start, Ads OS opens a short setup in three steps:

1. **Welcome**, with a line that says whether Claude was found.
2. **Which image route?** OpenAI gpt-image, Google Nano Banana, or Import only. There is no default: pick the one
   you use. You can switch per ad and per format later.
3. **Your brand.** Press **Start** and you land on the Brand screen.

More in [docs/setup-wizard.md](docs/setup-wizard.md).

## Step 5. Connect Claude

Go to **Settings**, under Claude, and choose one of these. Then press **Check connection**.

### Option A: Claude Code (uses your Claude subscription)

1. Install Claude Code by following the official guide at **docs.claude.com** (search for "Claude Code
   quickstart").
2. Start it once in Terminal or PowerShell by typing `claude` and pressing Enter, and log in with your Claude
   account. Then close that window.
3. Stop Ads OS (close its text window) and start it again (step 3), so it finds Claude Code.
4. In Settings, choose **Claude Code on this computer**.

Ads OS starts Claude Code in the background for each request, so reading a brand or writing briefs can take up to
a minute.

### Option B: your own Anthropic API key

1. Create a key in the Anthropic Console (**console.anthropic.com**, under API keys). Usage is billed by Anthropic.
2. In Settings, choose **Claude API with my key**, paste the key and save.

**Automatic (Claude Code first)** is the default: it uses Claude Code if it is found, and otherwise the API key.

## Step 6. Photos: choose your route

Every ad is a photo without text. Details for each route: [docs/image-models.md](docs/image-models.md).

- **OpenAI gpt-image:** create a key at **platform.openai.com** (API keys). In **Settings**, under Images, paste it
  as the OpenAI API key and save.
- **Google Nano Banana:** create a key in **Google AI Studio** (aistudio.google.com, Get API key). In **Settings**,
  under Images, paste it as the Google Gemini API key and save.
- **Import:** nothing to set up. Press **Copy image prompt** on a brief, make the image in the ChatGPT or Gemini
  app, and drop it on the ad in the editor, or save it in the ad's `inbox` folder.

Keys are stored only on your computer, in `data/settings.local.json`. Ads OS asks before every generated photo,
because the provider bills you for it.

## Step 7. Your first ad

1. **Brand:** type your web address and press **Read site**. Check the colours, fonts, logos and product images,
   and the voice and offer Claude wrote. Change anything, then **Save brand**.
2. **Briefs:** add one or more avatars (who the ads are for) and pick angles. Press **Write briefs**. Each brief
   has a hypothesis and a hook. Open a brief to change it, ask for **Hook options**, or **Write image prompt**.
3. **Photo:** generate it in the editor, or press **Copy image prompt**, make it in your app, and drop it in.
4. **Build ad:** on the Board, press **Build ad** on the brief. Ads OS lays out the 4:5 and 9:16 versions.
5. **Edit:** double-click a text to change it, drag layers, pick brand colours. Press **Check**.
6. **Export:** **Export PNG** for one format, **Export all (zip)** for every format.
7. **Tests:** set the status as the ad moves: approved, live, winner, stopped.

### Working from Claude Code

Open the `ads-os` folder in Claude Code and ask for ads, for example: "Make three ads for our new product, round
two, for busy parents". Claude Code follows `skills/make-ad`, writes the brief, the copy, the image prompt and the
layers into `ads/`, and the ads appear on the Board within a few seconds. See [docs/skills.md](docs/skills.md).

## Stopping and starting again

- Stop: close the text window (or press Ctrl + C in it).
- Start: double-click the start file again. Your ads are still there.

## Backing up

Your work is in three folders inside `ads-os`: `ads` (every ad), `intelligence` (your brand) and `data` (settings
and keys). Copy them to back up. To move to a new computer: install Node.js, unzip Ads OS, and copy the three
folders into it.

## Troubleshooting

| What you see | What to do |
|---|---|
| `node` is "not found" or "not recognized" | Install Node.js (step 1), then open a new Terminal or PowerShell window |
| `Error: listen EADDRINUSE` | Ads OS is already running, or another program uses port 4800. Close the other window. Or start on another port: Mac `PORT=4801 npm start`, Windows PowerShell `$env:PORT=4801; npm start`, then open http://localhost:4801 |
| The browser says "This site can't be reached" | The text window is closed or shows an error. Start Ads OS again |
| "No AI connected" in the sidebar | Connect Claude in Settings (step 5) |
| "Claude Code not found" | Check that `claude --version` works in a new Terminal or PowerShell window. Then restart Ads OS. On a Mac, if it still is not found, start Ads OS from that same Terminal with `npm start` |
| "The Anthropic SDK is not installed" | Run `npm install` in the `ads-os` folder (step 3, manual way) |
| Generate photo fails | Read the message: it comes from OpenAI or Google. Check the key in Settings and the credit on your account there. Or use the import route |
| A dropped image does not appear | Use PNG, JPG or WEBP. Images in `inbox/` are picked up when the Board refreshes (a few seconds) |
| An ad you wrote from Claude Code does not appear | Run `node tools/check-ad.mjs ads/<round>/<ad>` and fix what it reports. The folder names must be lowercase, digits and dashes |
| "Changed on disk" when saving | Another program (often Claude Code) saved the same ad. Reload the ad and make your change again |
| Read site finds few colours or no logo | Some sites load everything with scripts. Add colours, fonts and logos yourself on the Brand screen |

## Support

Open an issue on the Founder AI OS repository on GitHub. Include what you see (a screenshot of the text window helps) and whether you use a Mac or Windows.

## Where things are stored

| What | Where |
|---|---|
| Your ads: briefs, layers, photos, exports, versions | `ads/<round>/<ad>/` |
| Your brand: brand file, voice, offer, logos, product images, fonts | `intelligence/` |
| Your settings | `data/config.local.json` |
| Your keys and Claude choice | `data/settings.local.json` |

Nothing leaves your computer, except the requests you start yourself: a Claude button (the brand, briefs, hooks,
clean up, image prompt, layout, check) sends the brief, the brand files and for a layout or check the rendered ad to
Claude through the route you chose. **Read site** fetches your website. **Generate photo** sends the image prompt to
OpenAI or Google.
