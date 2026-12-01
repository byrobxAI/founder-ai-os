# Hooks and captions

Per post, Claude writes five hook options and a full caption. Open a post by clicking it in the calendar, or
work through the month on the **Write** screen ([write.md](write.md)).

## Steps in the post panel

1. **Brief.** Type one line: what is this post about? For example: "the desk setup I use to plan a week". The
   more concrete the brief, the better the result. With an empty brief Claude only works from what it can see
   in the image, and keeps claims out.
2. **1 · Hook.** Click **Write hooks**. You get five options, each a different angle, in italics. The star marks
   the one Claude would choose. Pick one, or type your own.
3. **2 · Caption.** Click **Write caption** (it stays off until a hook is picked). Claude keeps your hook as the
   first line and writes the rest. Edit freely: it is saved with the post.
4. **Clean up.** Takes phrases that sound like AI out of the caption, without changing what it says. You see
   which patterns were changed. Rules: `skills/cleanup/SKILL.md`.
5. **Check.** Checks hook, caption and slide text against the rules and gives PASS or FIX per check, with the
   exact sentence and a proposal. It never rewrites. Rules: `skills/post-reviewer/SKILL.md`.
6. **Ready for approval.** The post moves to the **Approve** screen.

## What Claude receives

Only what belongs to that one post: the brief, pillar, format (single, carousel, reel or text), channel, the
chosen hook, the caption where needed, and the image when the post has one (the thumbnail on the API route, the
file on the Claude Code route). Plus the writing rules and the context files from your Playbook that this skill reads (see the Skills section of the Playbook).

## The rules Claude follows

Every Claude button reads one file in `skills/`, fresh on every request, so your edits apply right away:

| Button | Skill |
|---|---|
| Ideas for open days | `month-ideas` |
| Write hooks | `hook-writer` |
| Write caption | `caption-writer` |
| Write slide text | `carousel-writer` |
| Clean up | `cleanup` |
| Check post | `post-reviewer` |

On top of that, Content OS always adds: write in the first person of the account owner; no em-dashes (any that
slip through are replaced); never invent events, numbers, clients, results or quotes; no walls of hashtags; no
prices.

The skills also work on their own in Claude Code: open the folder and ask, for example, "use the hook-writer
skill for a post about my morning planning".

To make Claude sound like you, fill in your Playbook: [playbook.md](playbook.md).

## Without AI

If no AI is connected, the fields stay empty with a short explanation. Content OS never fills them with
made-up text. You can always type your own hook, caption and slides.

## Which model

With the API route, the model is set in `config/content-os.config.json` (`model`). With the Claude Code route,
Claude Code uses the model of your own Claude Code setup.
