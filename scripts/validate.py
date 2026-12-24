#!/usr/bin/env python3
"""Validate the kit structure. Standard library only."""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENTRYPOINT = ROOT / "skills" / "orchestrator" / "SKILL.md"
DESCRIPTION_LIMIT = 1024  # hard limit of the Agent Skills specification
FIELD = re.compile(r"([A-Za-z][\w-]*):\s*(.*)")
STEP = re.compile(r"\d+\. `([a-z0-9-]+)`: \S")
SKILL_PATH = re.compile(r"skills/([a-z0-9-]+)")
PLAYBOOK_PATH = re.compile(r"playbooks/([a-z0-9-]+)\.md")

USAGE = """\
Validate the kit: skill frontmatter, the single entry point, skill references
in playbooks, routing table coverage, and step owners. Reads files only.

exit codes:
  0  every check passed
  1  at least one check failed
  2  wrong command-line arguments

examples:
  python3 scripts/validate.py
  python3 scripts/validate.py --json
"""


def frontmatter(text):
    """Return the frontmatter fields, or None when the block is missing or malformed."""
    lines = text.splitlines()
    if not lines or lines[0] != "---" or "---" not in lines[1:]:
        return None
    # shortcut: reads flat `key: value` pairs with indented continuation lines only,
    # replace with a YAML parser when a skill needs nested keys or lists.
    fields, key = {}, None
    for line in lines[1 : lines.index("---", 1)]:
        field = FIELD.match(line)
        if field:
            key = field[1]
            fields[key] = field[2]
        elif key and line[:1].isspace() and line.strip():
            fields[key] += " " + line.strip()
        elif line.strip():
            return None
    for key, value in fields.items():
        quoted = len(value) > 1 and value[0] == value[-1] and value[0] in "\"'"
        if ": " in value and not quoted:
            return None  # YAML reads an unquoted `: ` as a nested mapping
        fields[key] = value[1:-1] if quoted else value
    return fields


def section(text, heading):
    """Return the non-blank lines under `heading`, up to the next `## ` heading."""
    lines = text.splitlines()
    if heading not in lines:
        return []
    body = []
    for line in lines[lines.index(heading) + 1 :]:
        if line.startswith("## "):
            break
        if line.strip():
            body.append(line)
    return body


def run_checks():
    """Return the counts of skills and playbooks, and a (title, errors) pair for each check."""
    skills = {
        path.parent.name: frontmatter(path.read_text(encoding="utf-8"))
        for path in sorted(ROOT.glob("skills/*/SKILL.md"))
    }
    playbooks = {
        path.stem: path.read_text(encoding="utf-8")
        for path in sorted(ROOT.glob("playbooks/*.md"))
    }
    steps = {name: section(text, "## Steps") for name, text in playbooks.items()}
    invocable = {
        name: (fields or {}).get("user-invocable") for name, fields in skills.items()
    }

    frontmatter_errors = []
    for name, fields in skills.items():
        path = f"skills/{name}/SKILL.md"
        if fields is None:
            frontmatter_errors.append(
                f"{path}: frontmatter is missing or malformed. Start the file with `---`, "
                "write flat `key: value` lines, and quote a value that contains `: `"
            )
            continue
        if fields.get("name") != name:
            frontmatter_errors.append(
                f"{path}: `name` is {fields.get('name')!r}. Set it to the folder name `{name}`"
            )
        description = fields.get("description", "")
        if not description:
            frontmatter_errors.append(
                f"{path}: `description` is missing or empty. Add a line that says when to load the skill"
            )
        if len(description) > DESCRIPTION_LIMIT:
            frontmatter_errors.append(
                f"{path}: `description` has {len(description)} characters. "
                f"Shorten it to {DESCRIPTION_LIMIT} or fewer"
            )

    entrypoints = sorted(name for name, value in invocable.items() if value == "true")
    entrypoint_errors = []
    if len(entrypoints) != 1:
        found = ", ".join(entrypoints) or "none"
        entrypoint_errors.append(
            f"found {len(entrypoints)} skills with `user-invocable: true` ({found}). "
            "Set it to `true` in skills/orchestrator/SKILL.md only"
        )

    worker_errors = [
        f"skills/{name}/SKILL.md: `user-invocable` is {value!r}. Set `user-invocable: false`"
        for name, value in invocable.items()
        if value not in ("true", "false")
    ]

    reference_errors = []
    for name, text in playbooks.items():
        owners = {STEP.match(line)[1] for line in steps[name] if STEP.match(line)}
        for skill in sorted((owners | set(SKILL_PATH.findall(text))) - set(skills)):
            reference_errors.append(
                f"playbooks/{name}.md: skill `{skill}` does not exist. "
                f"Create skills/{skill}/SKILL.md or change the reference"
            )

    entrypoint_text = ENTRYPOINT.read_text(encoding="utf-8") if ENTRYPOINT.is_file() else ""
    rows = [line for line in section(entrypoint_text, "## Routing table") if line.startswith("|")]
    routed = set(PLAYBOOK_PATH.findall("\n".join(rows)))
    routing_errors = [
        f"playbooks/{name}.md: no row in the routing table. "
        "Add a row under `## Routing table` in skills/orchestrator/SKILL.md"
        for name in sorted(set(playbooks) - routed)
    ] + [
        f"routing table: playbooks/{name}.md does not exist. Create the playbook or delete the row"
        for name in sorted(routed - set(playbooks))
    ]

    step_errors = []
    for name, lines in steps.items():
        if not lines:
            step_errors.append(
                f"playbooks/{name}.md: no steps. Add numbered steps under a `## Steps` heading"
            )
        step_errors += [
            f"playbooks/{name}.md: step has no owner or no action: {line!r}. "
            "Write it as N. `owner`: action"
            for line in lines
            if not STEP.match(line)
        ]

    return len(skills), len(playbooks), [
        ("Every SKILL.md has frontmatter with name and description", frontmatter_errors),
        ("Exactly one skill is user-invocable", entrypoint_errors),
        ("Every other skill sets user-invocable: false", worker_errors),
        ("Every skill referenced in a playbook exists", reference_errors),
        ("Every playbook is in the orchestrator routing table", routing_errors),
        ("Every playbook step has an owner and an action", step_errors),
    ]


def main():
    parser = argparse.ArgumentParser(
        description=USAGE, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--json", action="store_true", help="print the report as one JSON object")
    as_json = parser.parse_args().json

    skill_count, playbook_count, checks = run_checks()
    failed = sum(len(errors) for _, errors in checks)
    result = "FAIL" if failed else "PASS"

    if as_json:
        report = {
            "result": result,
            "skills": skill_count,
            "playbooks": playbook_count,
            "checks": [
                {"id": number, "title": title, "result": "FAIL" if errors else "PASS", "errors": errors}
                for number, (title, errors) in enumerate(checks, 1)
            ],
        }
        print(json.dumps(report, indent=2))
    else:
        for number, (title, errors) in enumerate(checks, 1):
            print(f"{'FAIL' if errors else 'PASS'}  {number}. {title}")
            for error in errors:
                print(f"        - {error}")
        print(f"\nRESULT: {result} ({skill_count} skills, {playbook_count} playbooks, {failed} errors)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
