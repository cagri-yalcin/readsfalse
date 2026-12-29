"""PyYAML and ruamel.yaml: what is behind "key: " when the text in hex is written there?"""

import datetime
import math
import sys

import ruamel.yaml
import yaml


def say(value: object) -> str:
    if value is None:
        return "n"
    if isinstance(value, bool):
        return f"b:{int(value)}"
    if isinstance(value, int):
        return f"i:{value}"
    if isinstance(value, float):
        return "f:nan" if math.isnan(value) else f"f:{value!r}"
    if isinstance(value, datetime.date):
        return "d"
    return "s:" + value.encode().hex() if isinstance(value, str) else "other"


def read(load: object, text: str) -> str:
    try:
        return say(load(f"key: {text}\n")["key"])
    except (yaml.YAMLError, ruamel.yaml.YAMLError, ValueError, OverflowError):
        return "error"


new = ruamel.yaml.YAML(typ="safe", pure=True)
for line in sys.stdin:
    t = bytes.fromhex(line.strip()[1:]).decode()
    print(read(yaml.safe_load, t), read(new.load, t))
