# senior-stack flow

## The approach

At session start, the agent gets one short routing rule. The rule sends a large task to a playbook. The playbook calls only the skills that the task needs. A small task skips this flow.

## Why this approach is good

- A small task skips the process. The agent works directly, so a one-line edit has no overhead.
- A large task gets a fixed list of steps. The playbook sets the steps. The agent can skip a step only with a written reason.
- The context stays free for the task. Only the short rule loads at session start. The agent reads a skill only when it needs the skill. The agent sends bulk work to subagents and keeps only summaries in the main thread.
- The same flow works in Claude Code and in omp.
- The user stays in control. User instructions have priority, and the user can call a skill directly or turn routing off.
- A project can add its own playbooks without changing the plugin.

How a prompt reaches a playbook and its skills. Sources: `skills/senior-mode/SKILL.md`, `skills/senior-mode/playbooks/`.

## 1. Prompt to playbook

```mermaid
flowchart TD
    P[User prompt] --> H["At session start, the plugin supplies the routing rule"]
    H --> S[The agent gets the rule in its context]
    S --> Q{Is the task large?}
    Q -->|No| D[Agent works directly]
    Q -->|Yes| SM[Skill: senior-mode]
    SM --> PB[Choose a playbook: feature, bug fix, refactoring, review, and others]
    PB --> SK[The playbook calls the skills it needs]
```

## 2. Playbook to skills

```mermaid
flowchart LR
    SM[senior-mode] --> F[Feature]
    SM --> B[Bug fix]
    SM --> R[Refactoring]
    SM --> RV[Review]
    SM --> PI[Perf issue]
    SM --> INV[Investigation]
    SM --> OTH["Hillclimb / Prototype / Eval / Babysit / Shipping / ..."]

    F --> arch[architect]
    F --> intg[interrogate]
    F --> svu[principle-sequence-verifiable-units]
    F --> PR[Opening a PR]

    B --> why[why]
    B --> arch
    B --> tdd[tdd]
    B --> PR

    R --> cs[code-smells]
    R --> gr[grasp]
    R --> so[solid]
    R --> dp[design-patterns]
    R --> rt[refactoring-techniques]
    R --> arch
    R --> svu
    R --> PR

    RV --> cr[code-reviewing]
    RV -->|"risk: auth, money, migration"| th[thermos]
    RV -->|"contested design"| intg
    RV --> un[unslop]

    PI --> npe[nodejs-performance-expert]
    PI --> bc[benchmark-checklist]
    PI --> hc[Hillclimb]
    PI --> arch
    PI --> svu

    INV --> why
    INV --> un

    arch --> arena
    intg --> arena
    PR --> ds["/deslop"]
    PR --> tw[technical-writing + unslop]
```

## 3. Common to every playbook

- `senior-mode` makes the first line of each subagent brief `Read <path>/worker.md before anything else.`. The subagent type is `senior-agent`.
- The role model comes from `senior-stack-models.md`. In omp, the `tool_call` hook in `omp/index.mjs` blocks a `task` call with a model that the sheet does not allow (`omp/model-guard.mjs`).
- The files in `rules/` apply to every session.
- `/deslop` runs before a PR. `no-comments` runs before a review. A `principle-*` skill is read only when the mode cites it.

Example chain for a bug:
`prompt -> session hook -> senior-mode -> Bug fix -> why -> architect (if the fix crosses a function boundary) -> senior-agent (fix) -> tdd -> Opening a PR -> /deslop`.
