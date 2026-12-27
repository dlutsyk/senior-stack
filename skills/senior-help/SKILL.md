---
name: senior-help
description: Guides users through senior-stack setup, /senior-mode, and picking the skill, playbook, or principle for a task. Type /senior-help with a question.
disable-model-invocation: true
---

# Senior help

Answer the user's question about senior-stack, hand them a prompt they can send, and link the file the answer came from. For a help question, don't start the work. The user asked how, and a senior-stack run spends real tokens, so let them send the prompt.

A message that asks for work, such as "use senior-stack to fix this bug", is not a help question. Read [`senior-mode`](../senior-mode/SKILL.md) and do the work under it.

This file maps questions to the installed skills, playbooks, and platform mapping that own the answers. Read the matching source before answering. Its instructions take precedence over this map and any upstream guide, which describes Cursor and may differ from this port. The local links point into the installed plugin, so give the user the file's public copy: `https://github.com/dlutsyk/senior-stack/blob/main/` followed by its path relative to the plugin root.

## Find out what they need

Infer the need from the message and the conversation. A named situation, such as "which skill reviews a PR?", goes straight to its section. If the need is still unclear, ask one multiple-choice question with these options, then answer only the section they pick:

- Get set up
- Start a task with `/senior-mode`
- Pick a skill for a situation
- Fix a run that went wrong
- Make senior-stack my own

Check the state that changes the answer, and mention it only when it does:

- For model or routing questions, identify the runtime, then read [`setup-senior-stack`](../setup-senior-stack/references/runtimes.md) for the sheet's location and how that runtime loads it. Check that configuration before saying whether defaults or overrides apply.
- No project `verify` or `verify-*` skill or other app harness means agents have no scripted way to drive the app. Mention `/create-verification-skill` when the question is about proving a change works.

When the model sheet is missing and it matters, ask whether the user wants to pick a model for each role and a default effort now. It matters when the user is new, the question is about setup or cost, or the answer depends on which models run. Ask at most once per chat. If the need is also unclear, ask both questions together. Offer two choices:

- Now: give them `/setup-senior-stack` to type, and answer their question too.
- Later: answer their question, and add one line saying every role keeps its default model until they run `/setup-senior-stack`.

## Get set up

1. Identify the user's runtime, Claude Code or OMP. Read the [README](../../README.md), then give the matching install command.
2. Read [`/setup-senior-stack`](../setup-senior-stack/SKILL.md), including its [Other runtimes](../setup-senior-stack/references/runtimes.md) table, before explaining model choices, effort, sheet loading, or automatic routing. For a bundled routing hook or extension, use its persistent `session hook: off` setting in the current runtime's sheet to turn routing off. After the model sheet, it offers once to generate a verification skill for the project, unless the project already has one.
3. Offer a first task prompt with a goal and a check that can pass or fail, per [`references/prompting.md`](references/prompting.md). Use the current runtime's invocation syntax from the [README](../../README.md).

Before giving OMP-specific instructions or adapting a recipe for OMP, read the [OMP mapping](../senior-mode/references/omp-tools.md).

If cost is the worry, say where the tokens go and how to spend fewer. senior-stack spends extra tokens on subagents and review panels. Rerun `/setup-senior-stack` and pick a lower effort or cheaper models. A role set to `auto` or `inherit-parent` runs on the chat's model, which costs less when the chat runs on a cheaper model. A shorter panel list runs fewer subagents, one for each entry. Save `/senior-mode` for work that needs rigor.

## Start a task with `/senior-mode`

`/senior-mode` matches the task to a playbook, copies the playbook's steps into the todo list, and runs the other skills as the steps need them. A good prompt states the goal and how to tell it's done. It doesn't list skills, because a hand-written sequence tends to drop or reorder steps the playbook would keep. Read [`references/prompting.md`](references/prompting.md) before you help word one.

For whether later tasks route automatically, use the setup and runtime sources under [Get set up](#get-set-up). Check that routing is enabled for this installation before promising it. Without automatic routing, invoke `senior-mode` for each new task. Mid-chat, "new task" makes the mode match a fresh playbook. For subagent defaults, read [senior-mode's Subagents section](../senior-mode/SKILL.md#subagents) and the current runtime's mapping.

## Pick a skill

The default answer is `/senior-mode`, which runs most of the others when its steps need them. Name a skill directly when the user wants more or less of something than the playbook gives. Read the skill before you recommend it, and give one example prompt.

| The user wants to | Skill |
|---|---|
| Do any non-trivial task with rigor | [`/senior-mode`](../senior-mode/SKILL.md) |
| Know how code works now, or where new code should live | [`/how`](../how/SKILL.md) |
| Know why code is shaped this way, or where a number came from | [`/why`](../why/SKILL.md) |
| Understand a change or subsystem, explained plainly | [`/teach`](../teach/SKILL.md) |
| Catch up on their own recent work on a topic | [`/recall`](../recall/SKILL.md) |
| Know what a small diff could break outside itself | [`/blast-radius`](../blast-radius/SKILL.md) |
| Settle types and module shape before code that crosses a function boundary | [`/architect`](../architect/SKILL.md) |
| Get several attempts at one brief, merged into the best one | [`/arena`](../arena/SKILL.md) |
| Run parallel checks over slices, or race workers | [`/swarm`](../swarm/SKILL.md) |
| Have different models review a diff and try to break it | [`/interrogate`](../interrogate/SKILL.md) |
| Fix a bug test-first when a cheap local test exists | [`/tdd`](../tdd/SKILL.md) |
| Apply TypeScript rules to `.ts` or `.tsx` work | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| Strip comments before review, using a reviewer that didn't write them | [`/no-comments`](../no-comments/SKILL.md) |
| Clean AI tells out of prose | [`/unslop`](../unslop/SKILL.md) |
| Have the agent restate their goal and problem before it starts | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| Make a prompt deeper, not bigger, before sending it | [`/sharpen`](../sharpen/SKILL.md) |
| Be caught up on what changed in this chat and what waits on them | [`/ketchup`](../ketchup/SKILL.md) |
| Get the last message restated in plain words | [`/bro`](../bro/SKILL.md) |
| Write docs, an RFC, a README, a PR description, or a commit message to a standard | [`/technical-writing`](../technical-writing/SKILL.md) |
| Give agents a scripted way to drive the app and prove behavior | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| Bring a verification skill and its feature map back in line with the app | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| Vet a performance number before reporting or acting on it | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| Run a large or cross-cutting change, or one to review after stepping away | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| Keep a decision log during a run, and review it afterward | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| Pick a model for each role and a default effort | [`/setup-senior-stack`](../setup-senior-stack/SKILL.md) |
| Turn their own working habits into a personal mode skill | [`/automate-me`](../automate-me/SKILL.md) |
| Turn what a finished task taught into skill edits | [`/reflect`](../reflect/SKILL.md) |
| Stop agents from repeating the same mistakes in this repo | [`/correct`](../correct/SKILL.md) |
| Audit agent-facing prose, replace enforceable rules with code and checks, and prune the rest by blinded ablation | [`/no-prose`](../no-prose/SKILL.md) |
| Find their way around senior-stack | `/senior-help` |

If a skill directory next to this one is missing from the table, read its frontmatter and route by its description. The `principle-*` directories are covered under principles below.

Close calls:

- `/how` explains what the code does. `/why` explains the reasons. `/teach` runs one or both and explains the result plainly.
- `/arena` gives every worker the same brief and merges the best parts. `/swarm` splits work into slices or a race and returns one report.
- `/interrogate` reviews the diff. `/blast-radius` looks for breakage outside the diff and proves the one fact that makes the change safe.
- `/correct` starts from recurring agent mistakes and encodes fixes. `/no-prose` audits existing docs, rules, and skills top-down and deletes prose that fails blinded ablation.

Not in senior-stack:

- The Cursor driver skills have no port. The driver policy in senior-mode's Non-negotiables names the Claude Code equivalents, the `run` skill and a project `verify` skill.
- `/loop` is a Claude Code bundled skill, and the **plugin-dev:skill-development** skill is Claude Code's skill-authoring guidance.
- senior-stack has no orchestrate skill. If the slash menu shows an orchestrate command, another plugin provides it.

## Playbooks and principles

Playbooks are step lists inside `/senior-mode`, not skills, so they have no slash command. Inside `/senior-mode`, describing the task picks one, and these phrases name one directly:

- "babysit this pr" or "check on pr 123" runs Babysit. It drives the PR to merge-ready and stops there. It doesn't merge unless the user asks to merge, land, or ship.
- "land the stack" runs Shipping.
- "run the eval playbook" runs Eval.
- "pause" or "stop here and write a resume note" runs Pause safely. "pick up where the last agent stopped" runs Session pickup.
- "clean up my worktrees" runs Worktree cleanup.
- "keep going until <condition>" runs Autonomous run.

Without `/senior-mode`, a phrase such as "babysit this pr" can start senior-stack's standalone [`/babysit`](../babysit/SKILL.md) skill instead. The [Playbooks section](../senior-mode/SKILL.md#playbooks) lists every playbook and when it applies. Read [Babysit](../senior-mode/playbooks/babysit.md) or [Shipping](../senior-mode/playbooks/shipping.md) for the port's PR workflow.

senior-stack has no planning skill. Claude Code's plan mode works alongside it. For work that spans phases or stacked PRs, asking `/senior-mode` for a plan runs the [Multi-phase plan playbook](../senior-mode/playbooks/multi-phase-plan.md), which writes the plan and doesn't implement it. For a design question, the Prototype playbook or `/architect` settles it in code first.

Principles are one-rule skills that `/senior-mode` reads and cites in its replies. The user rarely invokes one. They steer with the names instead, as in "apply prove it works. show me the real output." The `principle-*` leaves are hidden from the slash menu and `/senior-mode` reads them by path. The [Principles index](../senior-mode/SKILL.md#principles) lists them.

## Fix a run that went wrong

| Symptom | Fix |
|---|---|
| The mode stopped applying after a few turns | Check the current runtime's routing configuration through the sources under Get set up. Without automatic routing, invoke `senior-mode` for each task. |
| A question got treated as the next step of the last task | Say "new task", or say the turn doesn't need the mode. |
| A new model choice had no effect | Read [setup-senior-stack](../setup-senior-stack/references/runtimes.md) and the current runtime's mapping, then check its sheet location and loading method. |
| Runs cost more than expected | See the cost paragraph under Get set up. |
| A skill didn't load on its own | Read its description and the current runtime's skill-loading instructions. Invoke it explicitly when needed; `/senior-mode` doesn't run every skill. |
| Parallel agents overwrote each other | Give each agent its own worktree. |
| An overnight run moved but finished nothing | Read the current runtime's wake mechanism. Give the run a check that can pass or fail. |
| The reply claims success from a green build | Ask for the real command, flow, stored value, or profile. That's the prove-it-works principle. |

For a run that drifts, [`references/prompting.md`](references/prompting.md) has one-line steers, and [`references/recipes.md`](references/recipes.md) has prompts to adapt.

## Make senior-stack my own

- [`/automate-me`](../automate-me/SKILL.md) drafts a personal mode skill from the user's own history, to use alongside `/senior-mode`.
- [`/reflect`](../reflect/SKILL.md) after a session turns its lessons into skill edits the user approves.
- `/senior-mode write a skill for <workflow>` runs the authoring playbook. The eval playbook tests a skill change blind.
- Fix a misbehaving skill in its own PR, not inside the feature work where it went wrong.

## Reply

Lead with the answer. Give at most one example prompt in a code block, adapted from [`references/recipes.md`](references/recipes.md) when one fits, then the link to that file. Keep it short unless the user asked for the whole map.
