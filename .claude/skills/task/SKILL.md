---
name: task
description: Rhythm moment Task. Sends one piece of work from the founder to the right worker (the base agent operator, or a team from an installed agent pack), lets it do the work in its own folder and reports the result back. Trigger on '/task', '/dispatch', 'have someone', 'take care of that', 'send this out', or any request that is hands-on work.
---

# /task

Rhythm: Today · Week · Month · Approve · **Task**.

The Chief of Staff does no hands-on work. He picks the worker, writes a clear task, starts the worker headless
and reports what is ready.

```
/task <what needs to happen>
```

## 1. Route

1. Read `modules.json`. For the area of the request, look at the `agent` field of that module.
2. If it names a pack (for example `content-team`) and `packs/<pack>/pack.json` exists: take the route in
   `pack.json` > `routes` whose `module` matches, or whose `match` words fit the request. Run it with
   `--pack <pack> --module <module>`: the script starts the pack's lead as the main session.
3. A request outside every module (for example a sales or finance task) also goes to a pack when a route's
   `match` words fit it. Read the `routes` of every installed pack.
4. Otherwise: route to `operator`.

| Request is about | Module | Without a pack |
|---|---|---|
| capturing knowledge, a decision, a question about the company, the weekly review | brain | operator |
| posts, hooks, captions, the content month | content | operator (with the Content app's base skills) |
| ads, ad copy, an ad concept | ads | operator |
| tasks, planning, a project | (no module yet) | operator |
| leads, an invoice draft, an expense | (no module yet) | operator, as a file only |

A request that clearly needs a specialist (a full ad matrix, a sales sequence, a VAT return): say in one sentence
that the operator makes a first version and that a specialist pack would go further. No selling.

## 2. Show the plan

More than one task, or costs or external systems involved: show the plan first and wait for approval.

| # | Worker | Task | Depends on |
|---|---|---|---|

One simple task to one worker may go directly.

## 3. Write the task

3 to 8 lines: what, for whom, which input (paths), which end product and where it goes, size or deadline. Add the
relevant context from the Company Brain.

## 4. Run

```
python3 .claude/skills/task/scripts/dispatch.py --worker <folder> --slug <short-label> --task "<task>" [--budget 2]
python3 .claude/skills/task/scripts/dispatch.py --pack <pack-id> [--module <module>] --slug <short-label> --task "<task>"
```

- Dependent tasks one after the other, passing the result path of the first into the second.
- Independent tasks at the same time, each in the background.
- The script starts `claude -p` in the worker's folder (for a pack: with `--agent <lead>`, and the root folder as
  an extra directory), gives it access to `company-brain/`, blocks external
  actions (push, curl, ssh, publish, MCP tools) and writes a log in `company-brain/output/dispatch/`.

## 5. Report back

Per task: what is ready (paths), what is open. Questions from the worker go to the founder word for word; then run
the task again with the answers. Something lasting: suggest a proposal in `company-brain/proposals/`.

## Never

Do the work yourself · send, publish or schedule anything · guess on an open question · route to a worker that is
not installed.
