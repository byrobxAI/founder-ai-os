---
name: task
description: Rhythm moment Task. Turns one request of the founder into a task in the work graph and does the work, in the folder of the part with its skills, until every done check is green. No hand-off to other agents. Trigger on '/task', '/dispatch', 'take care of that', 'make a post', 'write a proposal', 'draft an invoice', or any request that is hands-on work.
---

# /task

Rhythm: Today · Week · Month · Approve · **Task**.

```
/task <what needs to happen>
```

## 1. Route

| Request is about | Folder and skills | Kind (`work/done.json`) |
|---|---|---|
| posts, hooks, captions, the content month | `content/`, skills of `apps/content/skills/` and installed packs | `post` |
| ads, ad copy, an ad concept | `ads/`, skills of `apps/ads/skills/` and installed packs | `ad` |
| a lead, outreach | `sales/`, `sales/skills/` | `lead`, `outreach` |
| a project, planning, tasks for others | `projects/`, `projects/skills/` | `project` |
| an invoice draft, an expense | `finance/`, `finance/skills/` | `invoice` |
| capture knowledge, a decision, a question about the company | `brain/`, the brain skills (`capture`, `process`, `decision`, `ask`) | `brain` |
| a page or a site (Website Studio) | the studio in `apps/` | `page` |
| anything else | the folder that fits | `_default` |

An installed pack (`packs/<id>/pack.json`) adds skills for its part; `install.py` already put them in
`.claude/skills/`. Use the pack's skill over the base skill with the same purpose.

## 2. Make the task and start it

```
python3 work/task.py new --kind <kind> --area <area> --goal "<one line: what exists at the end>" [--from "<plan or request>"]
python3 work/task.py start <id>
```

A request with several parts (a launch: page, post, email): one task per part, in order. No approval needed to
start internal work.

## 3. Do it

1. `intake` skill: inputs, end product, where it goes. Essential fact missing: go to step 4, stuck.
2. Read the brand core in `brain/knowledge/brand-core/` and the skill of the part.
3. Do the work. Mark each done check with proof: `python3 work/task.py check <id> <n> --proof "<path or output>"`.
4. Text for other people: `plain-writing`. For an independent read, the `checker` agent.

## 4. Finish

- Internal: `python3 work/task.py done <id>`.
- Something has to go out: `python3 work/task.py done <id> --external "<what, where>"`. It waits in `/approve`.
- Stuck after real tries: `python3 work/task.py stuck <id> --question "<one concrete question>"`.

## 5. Report

Per task: what is ready (paths), what waits for approval, a question word for word. Something lasting learned:
a proposal in `brain/proposals/`.

## Never

Hand the work to another agent · send, publish, pay or schedule · guess on a missing fact.
