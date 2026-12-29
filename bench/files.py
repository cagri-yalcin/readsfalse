"""Looks through real YAML files: does scan() find the values without quotes that PyYAML finds, on the same lines?

python bench/files.py folder [folder ...]
"""

import json
import pathlib
import re
import subprocess
import sys

import yaml

HERE = pathlib.Path(__file__).parent
SCAN = """import { readFileSync } from "node:fs"; import { scan, known } from "%s";
const files = JSON.parse(readFileSync(0, "utf8"));
console.log(JSON.stringify(files.map((f) => [scan(f.text).map((v) => `${v.line} ${v.value}`), f.real.filter((r) => known(r.slice(r.indexOf(" ") + 1)))])));"""


def plain(node: yaml.Node, out: list[str]) -> list[str]:
    """The values without quotes and without a tag of their own that stand on one line, not the keys."""
    if isinstance(node, yaml.ScalarNode):
        if (
            node.style is None
            and node.tag.startswith("tag:")
            and node.value
            and node.start_mark.line == node.end_mark.line
        ):
            out.append(f"{node.start_mark.line + 1} {node.value}")
    elif isinstance(node, yaml.SequenceNode):
        for child in node.value:
            plain(child, out)
    elif isinstance(node, yaml.MappingNode):
        for _, child in node.value:
            plain(child, out)
    return out


files = []
for folder in sys.argv[1:]:
    for path in sorted(p for e in ("*.yml", "*.yaml") for p in pathlib.Path(folder).rglob(e)):
        try:
            text = path.read_text()
            real = [r for d in yaml.compose_all(text, yaml.SafeLoader) for r in plain(d, []) if d]
        except (yaml.YAMLError, ValueError, RecursionError, OSError):
            continue
        if not re.search(r"[*&]\w", text) and len(text) < 200_000:  # an alias is found twice
            files.append({"name": str(path), "text": text, "real": real})
script = SCAN.replace("%s", (HERE.parent / "site" / "yaml.js").resolve().as_uri())
done = subprocess.run(
    ["node", "--input-type=module", "-e", script], input=json.dumps(files), capture_output=True, text=True, check=True
)
found = missed = more = 0
for f, (here, real) in zip(files, json.loads(done.stdout), strict=True):
    a, b = set(here), set(real)
    found, missed, more = found + len(a & b), missed + len(b - a), more + len(a - b)
    if a != b and "--show" in sys.argv:
        print(f["name"], "missed", sorted(b - a)[:3], "more", sorted(a - b)[:3])
print(f"{len(files)} files, {found} values found, {missed} missed, {more} too many")
sys.exit(more > found / 100 or missed > found / 20)
