#!/bin/sh
set -eu

# Prints the routing instruction for a Claude Code session. The model sheet or
# the environment can turn it off.
sheet="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/senior-stack-models.md"
# A sheet committed with the project replaces the user's in that project.
# Claude Code may start in a subdirectory, so look at the repository root.
if [ -n "${CLAUDE_PROJECT_DIR:-}" ]; then
  root=$(git -C "$CLAUDE_PROJECT_DIR" rev-parse --show-toplevel 2>/dev/null) || root=$CLAUDE_PROJECT_DIR
  [ ! -f "$root/.claude/senior-stack-models.md" ] || sheet="$root/.claude/senior-stack-models.md"
fi
reader="${CLAUDE_PLUGIN_ROOT}/skills/setup-senior-stack/scripts/read-sheet.sh"

# A sheet that cannot be decoded counts as missing, so injection stays on.
normalized=
if [ -f "$sheet" ] && [ -r "$sheet" ]; then
  normalized=$(sh "$reader" "$sheet") || normalized=
fi
if [ "${SENIOR_STACK_SESSION_HOOK:-}" = off ] || printf '%s\n' "$normalized" | grep -qx 'session hook: off'; then
  exit 0
fi

cat "${CLAUDE_PLUGIN_ROOT}/hooks/session-start-context.md"
# The skills set disable-model-invocation, so the session has no description of them
# and the Skill tool refuses them. The session needs the path to read them.
printf '\nThe `Skill` tool refuses senior-stack skills. To invoke `senior-stack:<name>`, read `%s/skills/<name>/SKILL.md` and follow it.\n' "${CLAUDE_PLUGIN_ROOT}"
