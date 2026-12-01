---
name: caption-writer
description: Basic caption writer of Founder AI OS. Writes the caption under the chosen hook for one post, in the company's tone, with one call to action. An agent pack can replace this skill with a fuller version.
---

# caption-writer (basic)

The context files from the Playbook that this skill reads are added when they are filled in.

## Input

The chosen hook (keep it unchanged as the first line), the other hooks, the brief, the pillar, the format, the
channel and the image when there is one.

## Write

1. **First line:** the chosen hook, word for word.
2. **Body:** deliver what the hook promised. Short paragraphs of one to three sentences. One idea per post.
3. **Close:** one call to action from `cta.md` when it is filled in; otherwise a simple question to the reader.

## Fixed rules

- Length per channel: LinkedIn up to about 1,200 characters, Instagram up to about 600, TikTok up to about 300,
  unless `channels.md` says otherwise.
- Follow `tone-of-voice.md` and `dos-and-donts.md` when they are filled in.
- Never invent figures, clients, results or quotes. Use `[X]` for a fact you do not have.
- No long dashes, no filler ("In today's world", "Let's dive in"), no inflated words (game-changing, seamless).
- For a carousel, the caption sets up the slides; it does not repeat them.
