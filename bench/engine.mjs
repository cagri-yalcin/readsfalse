// Random values: the real libraries and this tool have to read the same.
//   node bench/engine.mjs 20000 1 [program ...]
import { LIBRARIES, known } from "../site/yaml.js";
import { RUN, real } from "./run.mjs";

const total = Number(process.argv[2] ?? 5000), only = process.argv.slice(4);
let s = Number(process.argv[3] ?? 1) * 2654435761 >>> 0;
const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (l) => l[int(0, l.length - 1)], maybe = (p) => rnd() < p, list = (n, f) => Array.from({ length: n }, f).join("");
const WORDS = ["yes", "no", "on", "off", "true", "false", "null", "y", "n", "~", "nil", "none", ".inf", ".nan", "inf", "nan", "NO", "Norway", "x", "e", "0x", "0o", "0b"];
const casing = (w) => pick([(x) => x, (x) => x, (x) => x.toUpperCase(), (x) => x[0].toUpperCase() + x.slice(1), (x) => [...x].map((c) => (maybe(0.5) ? c.toUpperCase() : c)).join("")])(w);
const digits = (a, b, d = "0123456789") => list(int(a, b), () => pick(d)), sg = () => pick(["", "", "", "", "-", "+"]);
const two = (max) => { const n = int(0, max); return maybe(0.85) ? String(n).padStart(2, "0") : String(n); };
const day = () => `${pick([2026, 2024, 1999, 2000])}-${two(maybe(0.9) ? 12 : 15)}-${two(maybe(0.9) ? 28 : 33)}`;
const KIND = [
  () => casing(pick(WORDS)),
  () => sg() + digits(1, 4), () => sg() + digits(1, 22), () => sg() + "0" + digits(1, 4, "01234567"), () => sg() + "0" + digits(1, 4),
  () => sg() + digits(0, 3) + "." + digits(0, 3), () => sg() + digits(0, 3) + pick([".", "", "."]) + digits(0, 3) + pick("eE") + pick(["", "+", "-"]) + digits(1, 3),
  () => sg() + pick(["0x", "0x", "0X"]) + digits(0, 6, "0123456789abcdefABCDEF"), () => sg() + pick(["0b", "0B"]) + digits(0, 6, "01"), () => sg() + pick(["0o", "0O"]) + digits(0, 5, "012345678"),
  () => sg() + digits(1, 3) + list(int(1, 3), () => ":" + digits(1, 2)) + (maybe(0.2) ? "." + digits(0, 2) : ""), () => `${int(0, 23)}:${two(59)}`,
  () => day(), () => day(),
  () => digits(1, 3) + "." + digits(1, 3) + "." + digits(1, 3), () => list(int(1, 7), () => pick("0123456789abcdef")), () => list(int(1, 5), () => pick("0123456789.-+_:eExXobn,/")),
  () => pick(["a", "v", "k"]) + digits(1, 3), () => digits(1, 3) + pick(["_", ",", "__"]) + digits(1, 3),
];
const value = () => { for (;;) { let t = pick(KIND)(); if (maybe(0.12) && t.length > 1) { const i = int(1, t.length); t = t.slice(0, i) + pick(["_", "_", ",", "."]) + t.slice(i); } if (known(t)) return t; } };
const number = (t) => (/nan/i.test(t) ? NaN : /inf/i.test(t) ? (t[0] === "-" ? -Infinity : Infinity) : Number(t));
const near = (a, b) => Object.is(a, b) || a === b || Math.abs(a - b) <= Math.abs(a) * 1e-15;
const cases = Array.from({ length: total }, value);
let asked = 0, bad = 0;
for (const p in RUN) {
  if (only.length && !only.includes(p)) continue;
  real(p, cases).forEach((answers, j) => {
    const lib = LIBRARIES.find((l) => l.id === RUN[p].ids[j]), wrong = [];
    let kept = 0;
    cases.forEach((t, i) => {
      const a = answers[i], r = lib.read(t), k = { s: "text", b: "bool", n: "nothing", i: "number", f: "number", d: "date", e: "error" }[a[0]], v = a.slice(2);
      const real = k === "text" ? Buffer.from(v, "hex").toString() : k === "bool" ? v === "1" : k === "number" ? number(v) : undefined;
      if (k === "text") kept++;
      if (r.kind !== k || (k === "number" ? !near(real, r.value) : real !== r.value)) wrong.push([t, `${k} ${real ?? ""}`, `${r.kind} ${r.value ?? ""}`]);
    });
    asked += total; bad += wrong.length;
    console.log(`${lib.name.padEnd(16)}${total - wrong.length} of ${total} the same, ${kept} of them text`);
    for (const [t, a, b] of wrong.sort((x, y) => x[0].length - y[0].length).slice(0, Number(process.env.SHOW ?? 14))) console.log(`    ${JSON.stringify(t)}   it reads ${a}, the tool ${b}`);
  });
}
console.log(`${asked - bad} of ${asked} the same`);
process.exit(bad ? 1 : 0);
