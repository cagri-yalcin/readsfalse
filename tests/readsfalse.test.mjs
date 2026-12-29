import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { groups, known, read, scan, trap, traps } from "../site/yaml.js";

const got = (t) => Object.fromEntries(read(t).map((r) => [r.id, r.kind === "text" ? "text" : r.value ?? r.kind]));
const who = (t, value) => read(t).filter((r) => r.value === value && r.kind !== "text").map((r) => r.id).join(" ");

test("Norway", () => {
  assert.equal(who("NO", false), "pyyaml ruby java php");
  assert.equal(who("nO", false), "ruby");
  assert.equal(who("y", true), "php");
  assert.equal(who("tRue", true), "ruby symfony");
});

test("numbers with a colon", () => {
  assert.equal(who("22:22", 1342), "pyyaml java php js-yaml3");
  assert.equal(who("22:22", 80520), "ruby");
  assert.equal(got("8080:80").pyyaml, "text");
  assert.equal(who("1:2:3", 3723), "pyyaml ruby java php js-yaml3");
});

test("a zero in front", () => {
  assert.equal(who("0644", 420), "pyyaml ruby java php js-yaml3 go");
  assert.equal(who("0644", 644), "js-yaml yaml ruamel");
  assert.equal(who("0o644", 420), "symfony js-yaml yaml go ruamel rust");
  assert.equal(got("08").pyyaml, "text");
});

test("versions and ids", () => {
  assert.equal(who("1.10", 1.1).split(" ").length, 11);
  assert.equal(got("1.10.0").pyyaml, "text");
  assert.equal(who("12e4567", Infinity), "java symfony js-yaml3 yaml ruamel");
  assert.equal(got("1e3").pyyaml, "text");
  assert.equal(got("1e3").ruamel, 1000);
});

test("nothing, dates and errors", () => {
  assert.equal(new Set(Object.values(got("Null"))).size, 1);
  assert.equal(got("2026-12-29").java, "date");
  assert.equal(got("2026-12-29").symfony, Date.UTC(2026, 11, 29) / 1000);
  assert.equal(got("2026-02-30").pyyaml, "error");
  assert.equal(got("18446744073709551616").rust, "error");
});

test("traps", () => {
  assert.equal(trap("Oslo"), null);
  assert.equal(trap("80"), null);
  assert.equal(trap("true"), null);
  assert.equal(trap("3.10"), "changes");
  assert.equal(trap("off"), "differ");
  assert.equal(groups("NO").at(-1).kept, true);
});

test("what is not in here", () => {
  for (const t of ["", "a b", '"NO"', "[1]", "a:", "-", "2026-12-29T10:00:00Z", "x".repeat(61), "ş"]) assert.equal(known(t), false, t);
});

test("a file", () => {
  const source = `# NO
a: NO # Norway
b: "NO"
c: 'NO'
list: [NO, "NO", SE]
map: { x: 1.10, y: on }
- - 0644
- d: 22:22
text: |
  NO
  a: NO
e: >-
    NO

"f g": off
h: a NO
`;
  assert.deepEqual(traps(source).map((t) => `${t.line} ${t.value}`), ["2 NO", "5 NO", "6 1.10", "6 on", "7 0644", "8 22:22", "15 off"]);
  assert.deepEqual(scan("x: [NO, SE]\r\ny: 1\r\n").map((v) => v.value), ["NO", "SE", "1"]);
});

test("texts of several lines", () => {
  const source = `- help: |
    NO
  after: NO
- text: one
    NO
- "a
  b: NO
  c"
- ['a, b', 0.10, "x"]
- !ref NO
- last: on
`;
  assert.deepEqual(traps(source).map((t) => `${t.line} ${t.value}`), ["3 NO", "9 0.10", "11 on"]);
});

test("the command line", () => {
  const cli = (input, ...a) => spawnSync(process.execPath, [fileURLToPath(new URL("../bin/readsfalse.mjs", import.meta.url)), ...a], { encoding: "utf8", input });
  assert.equal(cli("", "--value", "NO").status, 1);
  assert.equal(cli("", "--value", "Oslo").status, 0);
  assert.equal(JSON.parse(cli("a: 1.10\n", "-", "--json").stdout).found[0].reads[0], "1.1");
  assert.equal(cli("a: b\n", "-").status, 0);
  for (const bad of [[], ["-", "--value", "x"], ["--value", "a b"], ["/no/such/file"], ["--no"]]) assert.equal(cli("", ...bad).status, 2, bad.join());
});
