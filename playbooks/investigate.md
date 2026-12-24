# Investigate

## When to use

- The user asks a question about code, a failure, or a design option, and wants an answer with no change.

## When not to use

- The user asks for a change. Use the playbook for that change.
- The question is about a change that already exists. Use `playbooks/review.md`.

## Preconditions

- The question names a behavior, a component, or a failure.

## Steps

1. `orchestrator`: Restate the question as one sentence that evidence can answer, and list what counts as an answer.
2. `context-loader`: Gather the code, docs, logs, and history that bear on the question.
3. `verifier`: Test each candidate answer against the code or a command, and record what supports or refutes it.
4. `reporter`: Write the final response with the answer, its evidence, and what remains unknown.

## Verification gate

- Each claim in the answer cites a path with a line number or a command with its output.
- Each claim without evidence is labeled as unknown.
- No file in the working tree changed.

## Final output

The final response. "What changed" says "No files changed", then gives the answer in the first sentence.
