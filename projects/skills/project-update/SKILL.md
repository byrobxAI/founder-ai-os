---
name: project-update
description: Basic projects skill of Founder AI OS. Adds a project to projects/projects.json, turns a request into tasks, or changes status, next step and deadline. An agent pack can replace this skill with a fuller version.
---

# project-update (basic)

## Input

A request ("new project for X, due on the 12th"), a call summary, or a change ("Y is waiting for the client").

## Steps

1. Read `projects/README.md` for the format, then `projects/projects.json` (missing: start with
   `{ "version": 1, "projects": [] }`).
2. New project: a short unique `id` (letter `p` plus a few characters), `status: "planned"`, `created`, `start` and
   `updated` today. Turn the request into at most eight tasks, each one a clear result.
3. Change: only the fields the request names. Status `delivered` also sets `delivered` to today.
4. Never invent a client, a deadline or a figure. Missing something essential: ask the founder.
5. Write the file back as valid JSON with two spaces. Report what changed.

## Never

Delete a project or tasks the request does not name. Send anything to a client.
