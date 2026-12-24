### Review

**You own the verdict. Read, judge, cite.**

Review requests are read-only. They produce findings and a verdict, not a code change. A request to fix the findings is a new task: hand back and re-route to Bug fix, Feature, or Refactoring.

1. Resolve the change to one exact diff: a commit range, a branch against its base, or a PR. Record the command that prints it.
2. Run the **code-reviewing** skill on that diff. Follow its steps in order and keep its output format.
3. When a finding depends on behavior, run the change's tests or drive the matching surface. Label a behavior finding that you did not run as unverified.
4. Escalate by risk. The diff touches auth, money, a data migration, concurrency, or a public interface, or it is too large to read in full: run the **thermos** skill. The design itself is contested: run the **interrogate** skill. Merge the surviving findings into the same output and keep one verdict.
5. Throughput checkpoint stays one line unless step 4 fans out: `throughput checkpoint: n/a, read-only review`.
6. Apply the **unslop** skill to the reply.

No PR, no code edits, no babysit.

**Reply:** the code-reviewing output: summary, verdict, blocking and non-blocking findings with `path:line`, and what was not reviewed.
