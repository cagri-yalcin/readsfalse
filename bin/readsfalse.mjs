#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { say } from "../site/say.js";
import { groups, scan, traps } from "../site/yaml.js";

const HELP = `readsfalse FILE ...           the values in YAML files that need quotes
readsfalse --value VALUE      what eleven libraries read behind "key: "

  readsfalse compose.yaml .github/workflows/*.yml
  readsfalse --value NO

Files are only read. - is the standard input.

  --json   print the result as JSON
  --help   show this

Exit code: 0 all is well, 1 something needs quotes, 2 could not run`;

const stop = (why) => { console.error(`readsfalse: ${why}`); process.exit(2); };
let o;
try { o = parseArgs({ allowPositionals: true, options: { value: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean" } } }); } catch (e) { stop(e.message); }
const { value, json, help } = o.values, files = o.positionals;
if (help) { console.log(HELP); process.exit(0); }
if ((value === undefined) === !files.length) stop("give files, or one value with --value; --help shows how");
if (value !== undefined) {
  const found = groups(value);
  if (!found) stop(`the value ${JSON.stringify(value)} is not in here`);
  if (json) console.log(JSON.stringify({ value, readings: found.map((g) => ({ reads: say(g), kept: g.kept, by: g.by.map((b) => b.id) })) }, null, 2));
  else for (const g of found) console.log(`  ${say(g).padEnd(24)} ${g.by.map((b) => b.name).join(", ")}`);
  process.exitCode = found.some((g) => !g.kept) ? 1 : 0;
} else {
  const all = [];
  let values = 0;
  for (const file of files) {
    let source;
    try { source = readFileSync(file === "-" ? 0 : file, "utf8"); } catch (e) { stop(e.message); }
    values += scan(source).length;
    for (const t of traps(source)) all.push({ file, ...t, reads: groups(t.value).filter((g) => !g.kept).map(say) });
  }
  if (json) console.log(JSON.stringify({ values, found: all }, null, 2));
  else {
    for (const t of all) console.log(`${t.file}:${t.line}  ${t.value}  ${t.trap === "changes" ? `is the number ${t.reads[0]} for all` : `can be ${[...new Set(t.reads)].join(" or ")}`}`);
    console.log(`${all.length} of ${values} values without quotes need a look`);
  }
  process.exitCode = all.length ? 1 : 0;
}
