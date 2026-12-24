---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
disable-model-invocation: true
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round with ONE `ask` call (one `<form>`, one question per control). Then use the submitted answers for the next round.

## Round format

Do NOT write questions as chat messages. Use the `ask` tool.

- One question = one `<fieldset>` with a `<legend>` that holds the title, then a `<p>` with the body (context, tradeoffs).
- Choice question: `<input type="radio">` options, 2–5. Preselect your recommended answer with `checked`, and mark it `(recommended)` in its label. Multi-select: checkboxes.
- Open question with no sensible fixed options: `<textarea>` or `<input type="text">` with your recommendation as the `value`/placeholder.
- Do not add an "Other" option; the UI adds it for radio and checkbox groups.
- Word each question so that accepting the preselected answer means "yes" to your recommendation.
- Keep a form short: a few questions. If the frontier is larger, ask the most blocking ones first.
- Context the user needs (findings, diffs, tradeoffs) goes inside the form as `<p>`, `<ul>`, `<table>`, `<pre>`. No `<script>`, `<style>`, or buttons.

Example:

```html
<form>
  <fieldset>
    <legend>Q1 - Session store</legend>
    <p>Sessions live in memory and are lost on restart. Where should they live?</p>
    <label><input type="radio" name="q1_store" value="sqlite" checked> SQLite: one file, no new service (recommended)</label>
    <label><input type="radio" name="q1_store" value="redis"> Redis: shared across instances, needs ops</label>
  </fieldset>
  <fieldset>
    <legend>Q2 - Session lifetime</legend>
    <p>How long should a session stay valid?</p>
    <label><input type="number" name="q2_ttl_days" value="30" min="1"> days (recommended: 30)</label>
  </fieldset>
</form>
```

## Loop

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

If the user cancels the form or answers with free text in "Other", treat that as the answer and adapt the tree. Do not re-ask a settled question.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), look it up yourself first: read files directly, or dispatch a read-only `scout` via `task` for broad research. Don't ask the user for anything you could look up yourself. The _decisions_ are the user's: put each to them in a form and wait.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Summarize the settled decisions, and ask for confirmation with a final `ask` (a single radio: "Shared understanding reached? Proceed" / "Not yet"). Do not act on the result until the user confirms.
