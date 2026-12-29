import { say } from "./say.js";
import { groups, scan, traps } from "./yaml.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const code = (textContent) => el("code", { textContent });
const EXAMPLE = `name: shop
version: 1.10
countries:
  - SE
  - NO
  - DK
ports:
  - 22:22
  - 8080:80
backup:
  at: 03:30
  mode: 0644
  mail: on`;

function one() {
  const t = $("value").value.trim(), g = groups(t);
  $("found").replaceChildren(); $("fix").replaceChildren();
  if (!g) { $("answer").textContent = t ? "This value is not in here. Quotes are never wrong." : "Write a value."; return; }
  const off = g.filter((x) => !x.kept), n = off.reduce((s, x) => s + x.by.length, 0), all = g.reduce((s, x) => s + x.by.length, 0);
  $("answer").textContent = !n ? "All eleven read the text that stands there." : n === all && g.length === 1 ? `All eleven read ${say(g[0])}.` : n === all ? "Nobody reads the text that stands there." : `${n} of ${all} do not read the text that stands there.`;
  $("found").replaceChildren(...g.map((x) => el("section", { className: x.kept ? "kept" : "" }, el("h3", { textContent: say(x) }), el("ul", {}, ...x.by.map((b) => el("li", {}, el("b", { textContent: b.name }), ` ${b.used}`))))));
  if (n) $("fix").append("If you mean the text, write ", code(`"${t}"`), ".");
}
function file() {
  const source = $("file").value, found = traps(source), values = scan(source).length;
  $("count").textContent = !values ? "No values without quotes found." : `${found.length} of ${values} values without quotes need a look.`;
  $("traps").replaceChildren(...found.slice(0, 200).map((f) => {
    const off = groups(f.value).filter((x) => !x.kept);
    return el("li", {}, el("span", { textContent: `Line ${f.line}` }), code(f.value), el("span", { textContent: f.trap === "changes" ? `is the number ${say(off[0])} for all` : `can be ${[...new Set(off.map(say))].join(" or ")}` }));
  }));
}
for (const b of document.querySelectorAll("[data-v]")) b.addEventListener("click", () => { $("value").value = b.dataset.v; one(); });
$("ask").addEventListener("input", one);
$("ask").addEventListener("submit", (e) => e.preventDefault());
$("file").addEventListener("input", file);
$("value").value = "NO"; $("file").value = EXAMPLE;
one(); file();
