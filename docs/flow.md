# senior-stack flow

How a prompt reaches a playbook and its skills. Sources: `hooks/`, `omp/index.mjs`, `skills/senior-mode/SKILL.md`, `skills/senior-mode/playbooks/`.

## 1. Prompt to playbook

```mermaid
flowchart TD
    P[User prompt] --> H{Session start}
    H -->|Claude Code| H1["hooks/session-start.sh<br/>prints session-start-context.md"]
    H -->|omp| H2["omp/index.mjs before_agent_start<br/>adds adapter + mandate"]
    H1 --> OFF{"session hook: off?"}
    H2 --> OFF
    OFF -->|yes| DIRECT[Work directly, no routing]
    OFF -->|no| TRIG{"Trigger: more than 1 file,<br/>design choice, unknown bug, perf"}
    TRIG -->|no: small task| DIRECT
    TRIG -->|yes| SM[skill: senior-mode]
    P -->|"explicit: /senior-stack:senior-mode"| SM
    P -->|"explicit: tdd, architect, how, why, arena, interrogate"| LEAF[Direct skill call]

    SM --> GOAL[Restate goal + todo list]
    GOAL --> MATCH{Which playbook?}
    MATCH --> PB["playbooks/*.md<br/>21 files"]
    MATCH -->|"large or no fit"| FIO[skill: figure-it-out]
    PB --> PROJ[".agents/playbooks/ project extends<br/>check-playbooks.mjs"]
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
    F --> svu[sequence-verifiable-units]
    F --> PR[Opening a PR]

    B --> how[how]
    B --> why[why]
    B --> arch
    B --> tdd[tdd]
    B --> PR

    R --> cs[code-smells]
    R --> gr[grasp]
    R --> so[solid]
    R --> dp[design-patterns]
    R --> rt[refactoring-techniques]
    R --> PR

    RV --> cr[code-reviewing]
    cr -->|"risk: auth, money, migration"| th[thermos]
    cr -->|"contested design"| intg
    RV --> un[unslop]

    PI --> npe[nodejs-performance-expert]
    PI --> bc[benchmark-checklist]
    PI --> hc[Hillclimb]

    INV --> why
    INV --> arch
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
`prompt -> session hook -> senior-mode -> Bug fix -> how/why -> architect (if the fix crosses a function boundary) -> senior-agent (fix) -> tdd -> Opening a PR -> /deslop`.
