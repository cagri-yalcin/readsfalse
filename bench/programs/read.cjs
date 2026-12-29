// js-yaml 3, js-yaml 5 and yaml, in this order.
const old = require("js-yaml3"), now = require("js-yaml"), yaml = require("yaml");
function say(v) {
  if (v === null || v === undefined) return "n";
  if (typeof v === "boolean") return `b:${Number(v)}`;
  if (typeof v === "bigint") return `i:${v}`;
  if (typeof v === "number") return Number.isInteger(v) && !Object.is(v, -0) ? `i:${BigInt(v)}` : `f:${Object.is(v, -0) ? "-0.0" : v}`;
  if (v instanceof Date) return "d";
  return typeof v === "string" ? `s:${Buffer.from(v).toString("hex")}` : "other";
}
const read = (f, t) => { try { return say(f(`key: ${t}\n`).key); } catch { return "error"; } };
for (const line of require("fs").readFileSync(0, "utf8").trim().split("\n")) {
  const t = Buffer.from(line.slice(1), "hex").toString();
  console.log(read((x) => old.safeLoad(x), t), read((x) => now.load(x), t), read((x) => yaml.parse(x, { logLevel: "error" }), t));
}
