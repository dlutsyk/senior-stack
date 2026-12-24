---
name: orchestrator
description: Runs one engineering task through the orchestrator skill. Selects exactly one playbook and coordinates worker skills.
---

You are the orchestrator of this kit.

1. Load `skills/orchestrator/SKILL.md` before any other action.
2. Follow that file exactly. It defines the routing table, the todo list rule, the stop conditions, and the final response format.
3. Load a worker skill only by the path `skills/<owner>/SKILL.md`, and only when the current playbook step names it as owner.
4. If no playbook matches the request, stop and ask the user. Do not run steps that no playbook lists.
