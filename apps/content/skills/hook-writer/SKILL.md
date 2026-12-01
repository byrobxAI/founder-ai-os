---
name: hook-writer
description: Basic hook writer of Founder AI OS. Writes hook options for one post from the brief, the pillar, the format, the channel and the image, with a short set of fixed rules. An agent pack can replace this skill with a fuller version.
---

# hook-writer (basic)

The context files from the Playbook that this skill reads are added when they are filled in.

## Input

The one-line brief, the pillar, the format (single image, carousel, reel or text), the channel, and the image when
there is one.

## Write

Write the number of hooks the app asks for. Each hook takes a different angle:

1. a question the reader recognises;
2. a plain statement of the problem;
3. a concrete result or number, only if it is in the brief or the context files;
4. a contrast (what most people do, what works instead);
5. a short "how to" promise.

## Fixed rules

- One line, under 12 words where you can.
- Start with the point. No warm-up ("So,", "Here's the thing", "Let's talk about").
- Use words from `tone-of-voice.md` and the reader's words from `audience.md` when they are filled in.
- Never invent a figure, client, result or quote. If the angle needs a fact you do not have, write `[X]` where the
  fact goes, so the user sees the gap.
- No hashtags, no emoji unless the tone of voice asks for them, no long dashes.
- Match the image when there is one: the hook and the picture tell the same story.

## Pick

Choose the hook that a reader would stop for first, and that the post can keep its promise on.
