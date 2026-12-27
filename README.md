# senior-stack

senior-stack is a fork of [pstack-claude](https://github.com/michael-denyer/pstack-claude) 1.0.2. pstack-claude is a Claude Code port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan.

I adapted this fork to my personal needs. It is not a general distribution, and it does not follow upstream releases. `NOTICE.md` records the sources and their licenses.

## What it contains

- `senior-mode`: the mode skill. It matches a task to one of 17 playbooks and runs the other skills as the steps need them.
- 24 `principle-*` skills that the mode cites.
- Work skills: `architect`, `tdd`, `arena`, `swarm`, `interrogate`, `thermos`, `how`, `why`, `teach`, `recall`, and others under `skills/`.
- Design and review skills: `code-smells`, `grasp`, `solid`, `design-patterns`, `refactoring-techniques`, `code-reviewing`, `nodejs-performance-expert`.
- `rules/`: six rules that apply to each session.
- A session-start hook for Claude Code and an extension for omp. Each one adds the routing instruction to the session.

## What the fork changed

- It supports Claude Code and omp only. The adapters for the other 11 runtimes are gone.
- It removed 9 skills: `bro`, `ketchup`, `ketchup-video`, `in-your-own-words`, `sharpen`, `reframe`, `statechart`, and the two formal verification skills.
- It removed 6 playbooks: autonomous run, autopilot-full, autopilot-stack, session pickup, pause safely, worktree cleanup.
- It removed the guidance for Orca and for Claude Code cloud sessions.
- It added the design and review skills, the six rules, and the `grilling` and `grill-me` skills.
- The refactoring playbook now uses `code-smells`, `grasp`, `solid`, `design-patterns`, and `refactoring-techniques`.
- The perf-issue playbook now uses `nodejs-performance-expert` for Node.js code.
- A new review playbook runs `code-reviewing` and escalates to `thermos` or `interrogate` by risk.
- It has no generator, no installer, and no upstream test suite. `models.json` is edited by hand.
- Each skill sets `disable-model-invocation: true`, as in pstack. The session context holds no skill descriptions. You invoke a skill by name, and the mode reads the other skills by path.

## Install

The repository is its own marketplace. The marketplace and the plugin are both named `senior-stack`.

Claude Code:

```
/plugin marketplace add dlutsyk/senior-stack
/plugin install senior-stack@senior-stack
```

Or from the shell:

```
claude plugin marketplace add dlutsyk/senior-stack
claude plugin install senior-stack@senior-stack
```

omp:

```
omp plugin marketplace add dlutsyk/senior-stack
omp plugin install senior-stack@senior-stack
```

Disable the `pstack` plugin first if it is installed. The two plugins share most skill names.

To run a local clone without an install, use `claude --plugin-dir /path/to/clone` for one Claude Code session, or `omp plugin link /path/to/clone`. In omp, a linked clone and the marketplace install have the same package name, so remove one before you add the other.

## Use

- Claude Code: `/senior-stack:senior-mode <task>`.
- omp: the skill is `senior-mode`.

The session-start instruction also sends a task to `senior-mode` when the task touches more than one file, needs a design choice, or is a bug with an unknown cause.

## Model sheet

`/senior-stack:setup-senior-stack` writes the models for each role to a sheet:

- Claude Code: `~/.claude/senior-stack-models.md`, or `.claude/senior-stack-models.md` in a project.
- omp: `~/.omp/senior-stack-models.md`.

The line `session hook: off` in the sheet turns the routing instruction off.

## Check

```
node scripts/check.mjs
```

The script finds references to removed parts, upstream names, invalid frontmatter, broken links, and a playbook list that does not match the files. `--help` lists the options and the exit codes.

## License

MIT. See `LICENSE`, `LICENSE-cursor-team-kit`, `LICENSE-thermos`, and `NOTICE.md`.
