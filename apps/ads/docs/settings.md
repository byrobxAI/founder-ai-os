# Settings

| Section | What |
|---|---|
| Appearance | **Light** (default) or **Dark**. Also the row at the bottom of the sidebar, or **Shift + D**. Exports never change with the theme |
| Claude | **Automatic (Claude Code first)**, **Claude Code on this computer**, or **Claude API with my key** with the Anthropic API key. **Check connection** shows whether Claude answers |
| Images | the default image route (OpenAI gpt-image, Google Nano Banana, Import only, or Ask per ad), and the OpenAI and Google Gemini API keys |
| Formats and safe zones | the canvas sizes and the safe zone per format (top, right, bottom, left, in pixels) |

Keys are saved only on this computer, in `data/settings.local.json`. They can also come from the environment:
`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`.

Other settings are saved in `data/config.local.json`. The defaults are in `config/ads-os.config.json`; in that file
you can also change the image models (`imageModels`) and the check limits (`qc`).

The theme is remembered in this browser (local storage), not in a file.
