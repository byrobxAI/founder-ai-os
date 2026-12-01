# Image models: three routes

Every ad in Ads OS is a photo without text, with the words as layers on top. The photo can come from three routes.
None is the default: you choose in the setup, and you can switch per round (Briefs), per ad (the brief) and per
format (the editor).

| Route | What you need | Cost | Best for |
|---|---|---|---|
| **OpenAI gpt-image** (the image model behind ChatGPT) | an OpenAI API key | billed per image by OpenAI | clean product scenes, following a structured prompt closely |
| **Google Nano Banana** (Gemini image) | a Gemini API key | billed per image by Google | natural scenes, editing with a reference photo |
| **Import** | nothing extra | your own ChatGPT or Gemini plan, or your own photos | working in the ChatGPT or Gemini app you already use, real product photography |

## The rule for every route: no text in the photo

Image models are bad at text, and text in the photo cannot be edited. So:

- every prompt Ads OS writes asks for no text, letters, numbers, logos, signs or watermarks;
- the prompt says where the empty area is, so the headline and button have room;
- the photo goes in the bottom layer; headline, subtext, button, badge and logo are separate layers you can change.

If a model still draws words, make the photo again. The check **Ask Claude to look** flags it.

## Route 1 and 2: generate with your own key

1. Add the key in **Settings → Images**. It is saved only on this computer, in `data/settings.local.json`.
   You can also set `OPENAI_API_KEY` or `GEMINI_API_KEY` in the environment.
2. Write the prompt: in the brief, press **Write image prompt**. Claude writes one prompt per model, each in the form
   that model handles best (labelled lines for gpt-image, full sentences for Nano Banana).
3. In the editor, with no layer selected, choose the route and press **Generate photo**. Ads OS asks before it sends
   anything, because the provider bills you.
4. The photo lands in `images/` (with the prompt next to it as a `.prompt.txt` file) and becomes the photo of that
   format.

From Claude Code you can do the same with `node tools/generate-image.mjs` (see `skills/make-ad`).

Models used (change them in `config/ads-os.config.json` under `imageModels`): `gpt-image-1` for OpenAI and
`gemini-2.5-flash-image` for Google. The output size is the closest portrait or square size the model offers;
Ads OS crops it to the format with the photo's focus point.

## Route 3: import

1. In the brief or the editor, press **Copy image prompt**. The prompt comes with the no-text line.
2. Paste it in the ChatGPT or Gemini app, attach a product photo if you like, and make the image.
3. Bring it in, one of three ways:
   - drop the image on the canvas in the editor;
   - press **Upload** under the photo layer;
   - save it in `ads/<round>/<concept>/inbox/`. A name with `4x5`, `9x16` or `1x1` goes to that format.

Your own product photos work the same way.

## What has been tested

The import route and the editor are tested. The two key routes are written against the public API documentation of
OpenAI and Google and have not been run in testing: no paid requests were made. If a request fails, the error from
the provider is shown as it comes back.
