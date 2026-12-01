// Ads OS, image generation with the user's own key. Two equal routes, chosen per round, per ad or per format:
//   "openai": OpenAI gpt-image (the image model behind ChatGPT), Images API.
//   "google": Google Gemini image ("Nano Banana"), Gemini API generateContent with an image response.
// A third route needs no key: import an image made elsewhere (drop it on a format, or in the inbox/ folder).
// Every prompt ends with the no-text rule: words on an ad are always layers, never part of the photo.
// Both routes are written against the public API documentation and have not been run in testing.
import fs from 'node:fs';
import path from 'node:path';

export const NO_TEXT = 'Important: no text, letters, numbers, words, logos, labels with writing, signs or watermarks anywhere in the image.';
export const MODELS = {
  openai: { label: 'OpenAI gpt-image (ChatGPT)', model: 'gpt-image-1' },
  google: { label: 'Google Nano Banana (Gemini image)', model: 'gemini-2.5-flash-image' },
};

// closest supported output size per ratio
const OPENAI_SIZE = { '4:5': '1024x1536', '9:16': '1024x1536', '1:1': '1024x1024' };
const GOOGLE_RATIO = { '4:5': '4:5', '9:16': '9:16', '1:1': '1:1' };

export function withRule(prompt) {
  const p = String(prompt || '').trim();
  return /no text, letters/i.test(p) ? p : `${p}\n\n${NO_TEXT}`;
}

async function openai({ key, model, prompt, ratio, timeout }) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST', signal: AbortSignal.timeout(timeout),
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, size: OPENAI_SIZE[ratio] || '1024x1536', n: 1, quality: 'high' }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`OpenAI: ${j.error?.message || res.statusText}`);
  const b64 = j.data?.[0]?.b64_json;
  if (!b64) throw new Error('OpenAI returned no image.');
  return { bytes: Buffer.from(b64, 'base64'), ext: '.png' };
}

async function google({ key, model, prompt, ratio, timeout }) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(timeout),
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: GOOGLE_RATIO[ratio] || '4:5' } },
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Google: ${j.error?.message || res.statusText}`);
  const part = (j.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data || p.inline_data?.data);
  const data = part?.inlineData || part?.inline_data;
  if (!data) throw new Error('Google returned no image (the request may have been blocked).');
  return { bytes: Buffer.from(data.data, 'base64'), ext: /jpeg/.test(data.mimeType || data.mime_type || '') ? '.jpg' : '.png' };
}

/**
 * Generate one photo without text and save it in the concept folder.
 * provider: "openai" | "google". keys: { openai, google }. Returns { file } relative to the concept folder.
 */
export async function generateImage({ provider, keys, models = {}, prompt, ratio, variantId, conceptDir, timeout = 180000 }) {
  if (!MODELS[provider]) throw Object.assign(new Error('Choose an image model: OpenAI gpt-image or Google Nano Banana.'), { status: 400 });
  const key = keys[provider];
  if (!key) throw Object.assign(new Error(`No ${MODELS[provider].label} key yet. Add it in Settings, or import an image instead.`), { status: 409, code: 'NO_KEY' });
  const model = models[provider] || MODELS[provider].model;
  const full = withRule(prompt);
  const out = provider === 'openai' ? await openai({ key, model, prompt: full, ratio, timeout }) : await google({ key, model, prompt: full, ratio, timeout });
  const name = `gen-${provider}-${variantId || 'img'}-${Date.now()}${out.ext}`;
  fs.mkdirSync(path.join(conceptDir, 'images'), { recursive: true });
  fs.writeFileSync(path.join(conceptDir, 'images', name), out.bytes);
  fs.writeFileSync(path.join(conceptDir, 'images', `${name}.prompt.txt`), `${provider} ${model}\n\n${full}\n`);
  return { file: `images/${name}`, provider, model };
}
