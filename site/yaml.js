// What eleven YAML libraries read when a value stands there without quotes. No dependencies.
// Answers: { kind: "text" | "yes or no" | "nothing" | "number" | "date" | "error", value }.

const text = (value) => ({ kind: "text", value }), bool = (value) => ({ kind: "bool", value }), num = (value) => ({ kind: "number", value });
const NULL = { kind: "nothing" }, DATE = { kind: "date" }, ERROR = { kind: "error" };
const sign = (t) => (t[0] === "-" ? -1 : 1), bare = (t) => t.replace(/^[-+]/, "");
/** Whole numbers of any length: BigInt first, so that the rounding is that of the last step only. */
function whole(t, base) { let n = 0n; for (const c of bare(t)) n = n * BigInt(base) + BigInt(parseInt(c, base)); return sign(t) * Number(n); }
const inf = (t) => sign(t) * Infinity;
/** 1:30 is an hour and a half in minutes. */
const sixty = (t) => sign(t) * bare(t).split(":").reduce((n, p) => n * 60 + Number(p || 0), 0);
const none = (t, c = /_/g) => t.replace(c, "");
/** Number() takes no "5." with an exponent behind it and no "." alone, but parseFloat does. */
const float = (t) => sign(t) * parseFloat(bare(t));
/** For libraries that hand the text to their language and get told off. */
const floatOr = (t, other) => { const v = float(t); return Number.isNaN(v) ? other : num(v); };
const big = (t, base) => [...t].reduce((n, c) => n * BigInt(base) + BigInt(parseInt(c, base)), 0n);

const BOOL = /^(?:true|True|TRUE|false|False|FALSE)$/, NONE = /^(?:~|null|Null|NULL)$/, INF = /^[-+]?\.(?:inf|Inf|INF)$/, NAN = /^\.(?:nan|NaN|NAN)$/;
const WORD = /^(?:yes|Yes|YES|no|No|NO|true|True|TRUE|false|False|FALSE|on|On|ON|off|Off|OFF)$/, YES = /^(?:y|yes|true|on)$/i;
const DAY = /^\d{4}-\d\d-\d\d$/;
/** Is there such a day? */
const exists = (t) => { const [y, m, d] = t.split("-").map(Number); return y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000 + (y % 400), m, 0)).getUTCDate(); };
/** The older rules, YAML 1.1. Whole numbers behind 0b, 0 and 0x. */
function old(t) {
  const n = none(t), b = bare(n);
  if (/:/.test(n)) return num(sixty(n));
  if (/^0b/.test(b)) return num(sign(n) * whole(b.slice(2), 2));
  if (/^0x/.test(b)) return num(sign(n) * whole(b.slice(2), 16));
  return num(b[0] === "0" ? sign(n) * whole(b, 8) : whole(n, 10));
}

function pyyaml(t) {
  if (WORD.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  if (/^[-+]?\d[\d_]*(?::[0-5]?\d)+\.[\d_]*$/.test(t)) return num(sixty(none(t)));
  if (/^(?:[-+]?\d[\d_]*\.[\d_]*(?:[eE][-+]\d+)?|\.\d[\d_]*(?:[eE][-+]\d+)?)$/.test(t)) return num(float(none(t)));
  if (/^[-+]?(?:0b[01_]+|0[0-7_]+|0|[1-9][\d_]*|0x[\da-fA-F_]+|[1-9][\d_]*(?::[0-5]?\d)+)$/.test(t)) return /^[-+]?0[bx]_*$/.test(t) ? ERROR : old(t);
  if (DAY.test(t)) return exists(t) ? DATE : ERROR;
  return text(t);
}
function snake(t) {
  if (WORD.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  if (/^[-+]?\d[\d_]*(?::[0-5]?\d)+\.[\d_]*$/.test(t)) return num(sixty(none(t)));
  if (/^[-+]?(?:\d[\d_]*\.[\d_]*(?:[eE][-+]?\d+)?|\d[\d_]*[eE][-+]?\d+|\.[\d_]+(?:[eE][-+]?\d+)?)$/.test(t)) return floatOr(none(t), ERROR);
  if (/^[-+]?(?:0b_*[01][01_]*|0_*[0-7][0-7_]*|0|[1-9][\d_]*|0x_*[\da-fA-F][\da-fA-F_]*|[1-9][\d_]*(?::[0-5]?\d)+)$/.test(t)) return old(t);
  return DAY.test(t) ? DATE : text(t);
}
function ruamel(t) {
  if (BOOL.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  if (/^[-+]?(?:\d[\d_]*\.[\d_]*(?:[eE][-+]?\d+)?|\d[\d_]*[eE][-+]?\d+|\.[\d_]+(?:[eE][-+]\d+)?)$/.test(t)) return floatOr(none(t), ERROR);
  if (/^[-+]?(?:0b[01_]+|0o?[0-7_]+|[\d_]+|0x[\da-fA-F_]+)$/.test(t) && /^[-+\d]/.test(t)) {
    const n = none(t), b = bare(n), p = { b: 2, o: 8, x: 16 }[b[1]];
    const digits = p ? b.slice(2) : b;
    return digits ? num(sign(n) * whole(digits, p ?? 10)) : ERROR;
  }
  if (DAY.test(t)) return exists(t) ? DATE : ERROR;
  return text(t);
}
function jsOld(t) {
  if (BOOL.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (!/_$/.test(t)) {
    if (/^[-+]?(?:0|0b_*[01][01_]*|0x_*[\da-fA-F][\da-fA-F_]*|0_*[0-7][0-7_]*|[1-9][\d_]*(?::[0-5]?\d)*)$/.test(t)) return old(t);
    if (INF.test(t)) return num(inf(t));
    if (NAN.test(t)) return num(NaN);
    if (/^[-+]?\d[\d_]*(?::[0-5]?\d)+\.[\d_]*$/.test(t)) return num(sixty(none(t)));
    if (/^(?:[-+]?(?:0|[1-9][\d_]*)(?:\.[\d_]*)?(?:[eE][-+]?\d+)?|\.[\d_]+(?:[eE][-+]?\d+)?)$/.test(t)) return num(float(none(t)));
  }
  return DAY.test(t) ? DATE : text(t);
}
/** The newer rules, YAML 1.2, as js-yaml and yaml follow them. */
function core(t) {
  if (BOOL.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (/^0o[0-7]+$/.test(t)) return num(whole(t.slice(2), 8));
  if (/^0x[\da-fA-F]+$/.test(t)) return num(whole(t.slice(2), 16));
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  if (/^[-+]?\d+$/.test(t)) return num(whole(t, 10));
  if (/^[-+]?(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][-+]?\d+)?$/.test(t)) return num(float(t));
  return text(t);
}
const jsNew = (t) => { const r = core(t); return r.kind === "number" && !INF.test(t) && Math.abs(r.value) === Infinity ? text(t) : r; };
function ruby(t) {
  if (/^[^\d.:-]?[A-Za-z_\s!@#$%^&*(){}<>|/\\~;=]+/.test(t)) return t.length > 5 ? text(t) : /^(?:~|null)$/i.test(t) ? NULL : /^(?:yes|true|on|no|false|off)$/i.test(t) ? bool(YES.test(t)) : text(t);
  if (/^\d{4}-(?:1[012]|0\d|\d)-(?:[12]\d|3[01]|0\d|\d)$/.test(t)) return exists(t) ? DATE : text(t);
  if (/^[-+]?\.inf$/i.test(t)) return num(inf(t));
  if (/^\.nan$/i.test(t)) return num(NaN);
  if (/^[-+]?\d[\d_]*(?::[0-5]?\d){1,2}(?:\.[\d_]*)?$/.test(t)) return num(t.replace(/(\d)_(?=\d)/g, "$1").split(":").reduce((s, p, i) => s + (parseFloat(p) || 0) * 60 ** Math.abs(i - 2), 0));
  if (/^[-+]?(?:\d[\d_,]*)?\.\d*(?:[eE][-+]\d+)?$/.test(t)) return /^[-+]?\.$/.test(t) ? text(t) : floatOr(none(t, /[,_]/g), ERROR);
  if (/^[-+]?(?:0b[01_,]+|0[0-7_,]+|0|[1-9](?:\d|,\d|_\d)*|0x[\da-fA-F_,]+)$/.test(t)) { const n = none(t, /[,_]/g); return /^[-+]?0[bx]$/.test(n) ? ERROR : old(n); }
  return text(t);
}
function go(t) {
  if (BOOL.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  if (/^\d{4}-\d\d?-\d\d?$/.test(t) && exists(t)) return DATE;
  if (!/^[-+.\d]/.test(t)) return text(t);
  const n = none(t), b = bare(n), m = /^0([xXbBoO])([\da-fA-F]+)$/.exec(b), base = m ? { x: 16, b: 2, o: 8 }[m[1].toLowerCase()] : /^0[0-7]+$/.test(b) ? 8 : /^\d+$/.test(b) && !/^0\d/.test(b) ? 10 : 0;
  if (t[0] !== "." && base && (!m || [...m[2]].every((c) => parseInt(c, base) < base))) {
    const v = whole(m ? m[2] : b, base);
    const size = big(m ? m[2] : b, base);
    if (size < 1n << 63n || (n[0] === "-" && size === 1n << 63n) || (/^\d/.test(n) && size < 1n << 64n)) return num(sign(n) * v);
  }
  const odd = /^0(?:o([-+][0-7]+)|b([-+][01]+))$/.exec(n);
  if (odd) return num(sign(odd[1] ?? odd[2]) * whole(bare(odd[1] ?? odd[2]), odd[1] ? 8 : 2));
  if (/^[-+]?(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][-+]?\d+)?$/.test(n) && !(t[0] === "." && /_(?!\d)|\D_/.test(t))) { const v = float(n); return Math.abs(v) === Infinity ? text(t) : num(v); }
  return text(t);
}
function rust(t) {
  if (BOOL.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  const m = /^([-+]?)0(?:x([\da-fA-F]+)|o([0-7]+)|b([01]+))$/.exec(t);
  const plain = /^[-+]?(\d+)$/.exec(t);
  if (/^[-+]?0\d+$/.test(t)) return text(t);
  if (m || plain) {  // Between 64 and 128 bits it reads the number and then has no place for it.
    const base = plain ? 10 : m[2] ? 16 : m[3] ? 8 : 2, size = big(plain?.[1] ?? m[2] ?? m[3] ?? m[4], base), minus = t[0] === "-";
    if (size < 1n << 64n && (!minus || size <= 1n << 63n)) return num(sign(t) * Number(size));
    if (minus ? size <= 1n << 127n : size < 1n << 128n) return ERROR;
    if (m) return text(t);
  }
  if (/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(t)) { const v = float(t); return Math.abs(v) === Infinity ? text(t) : num(v); }
  return text(t);
}
function symfony(t) {
  if (/^(?:null|~)$/i.test(t)) return NULL;
  if (/^(?:true|false)$/i.test(t)) return bool(/^t/i.test(t));
  const o = /^[-+]?0o([0-7_]+)$/.exec(t);
  if (o) return num(sign(t) * whole(none(o[1]), 8));
  if (!/^[-+.\d]/.test(t)) return text(t);
  const s = /^[-+]?\d[\d_]*$/.test(t) ? none(t) : t;
  if (/^-?\d+$/.test(s)) { const v = BigInt(s); return String(v) === s && v >= -(1n << 63n) && v < 1n << 63n ? num(Number(v)) : text(s); }
  if (/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(s)) return num(float(s));
  if (/^0x[\da-f_]+$/i.test(s)) { const h = none(s); return h.startsWith("0x") ? num(whole(h.slice(2) || "0", 16)) : num(0); }
  if (/^\.(?:inf|nan)$/i.test(s)) return num(Infinity);
  if (/^-\.inf$/i.test(s)) return num(-Infinity);
  if (/^[-+]?\d[\d_]*(?:\.[\d_]+)?$/.test(s)) return num(float(none(s)));
  const d = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(s);  // seconds since 1970; February 30 is March 2
  if (d) return d[2] > 12 || d[3] > 31 ? ERROR : num(Date.UTC(d[1], d[2] - 1, d[3]) / 1000);
  return text(s);
}
function php(t) {
  if (/^(?:y|Y|yes|Yes|YES|n|N|no|No|NO|true|True|TRUE|false|False|FALSE|on|On|ON|off|Off|OFF)$/.test(t)) return bool(YES.test(t));
  if (NONE.test(t)) return NULL;
  if (INF.test(t)) return num(inf(t));
  if (NAN.test(t)) return num(NaN);
  const c = /[_,]/g, clamp = (v) => num(Math.max(-(2 ** 63), Math.min(2 ** 63, v)));
  if (/^[-+]?(?:0b[01_]+|0x[\da-fA-F_]+|0[0-7_]*|[1-9][\d_,]*)$/.test(t)) return clamp(old(none(t, c)).value);
  if (/^(?:[-+]|[-+]?(?:0|[1-9][\d_,]*))(?::[0-5]?\d)+(?:\.[\d_]*)?$/.test(t)) return num(sixty(none(t, c)));
  if (/^[-+]?(?:0|[1-9][\d_,]*)?\.[\d_]*(?:[eE][-+](?:[1-9]|\d\d+))?$/.test(t) && t !== ".") return num(float(none(t, c)) || 0);
  return text(t);
}
const W = (id, name, used, read) => ({ id, name, used, read });
export const LIBRARIES = [
  W("pyyaml", "PyYAML", "Python, Ansible", pyyaml),
  W("ruby", "Psych", "Ruby, Rails", ruby),
  W("java", "SnakeYAML", "Java, Spring", snake),
  W("php", "yaml extension", "PHP", php),
  W("symfony", "Symfony YAML", "PHP", symfony),
  W("js-yaml3", "js-yaml 3", "Node.js", jsOld),
  W("js-yaml", "js-yaml 5", "Node.js", jsNew),
  W("yaml", "yaml", "Node.js", core),
  W("go", "yaml.v3", "Go, Docker Compose", go),
  W("ruamel", "ruamel.yaml", "Python", ruamel),
  W("rust", "serde_yaml", "Rust", rust),
];
/** Only values that stand on one line and need no quotes to be YAML at all. */
export const known = (t) => /^[\w.+~/,:=-]{1,60}$/.test(t) && !/^\d{4}-\d\d?-\d\d?[Tt]\d|^[,:]|:$|^-$|^=$|^\.\.\.$|^---/.test(t);
/** What every library reads behind "key: ". The text is as it was written, or it is not. */
export function read(t) {
  if (!known(t)) return null;
  return LIBRARIES.map((l) => { const r = l.read(t); return { id: l.id, name: l.name, used: l.used, ...r, kept: r.kind === "text" && r.value === t }; });
}
/** Two libraries agree if they come to the same thing. */
const key = (r) => `${r.kind} ${r.value ?? ""}`;
/** The readings of one value, each with the libraries that have it. The text as it was written comes last. */
export function groups(t) {
  const all = read(t);
  if (!all) return null;
  const out = new Map();
  for (const r of all) out.set(key(r), [...(out.get(key(r)) ?? []), r]);
  return [...out.values()].map((l) => ({ kind: l[0].kind, value: l[0].value, kept: l[0].kept, by: l.map(({ id, name, used }) => ({ id, name, used })) })).sort((a, b) => a.kept - b.kept || b.by.length - a.by.length);
}
/** Is there something to put right? "differ": the libraries do not agree. "changes": all read a number, and it looks different when it is written again. */
export function trap(t) {
  const g = groups(t);
  if (!g || (g.length === 1 && g[0].kept)) return null;
  if (g.length > 1) return "differ";
  return g[0].kind === "number" && String(g[0].value) !== t ? "changes" : null;
}
/** The values without quotes in a file, line by line. It knows "key: value", "- value" and simple lists and maps in one line, not every form that YAML has. */
export function scan(source) {
  const out = [], lines = source.split(/\r?\n/), empty = (l) => /^\s*(#|$)/.test(l), far = (l) => /^ */.exec(l)[0].length;
  let block = -1, quote = "";  // how far the key stands in whose text of several lines we are, and the quote that has to close it
  lines.forEach((line, i) => {
    if (quote) { if (new RegExp(quote === '"' ? '^(?:[^"\\\\]|\\\\.)*"' : "^(?:[^']|'')*'(?!')").test(line)) quote = ""; return; }
    if (empty(line) || (block >= 0 && far(line) > block)) return;
    block = -1;
    const m = /^((?: |- +)*)((?:"(?:[^"\\]|\\.)*"|'[^']*'|[^\s"'#&*!|>[\]{}%@`?-][^#]*?|-[^\s#][^#]*?) *:(?= |$))? *(.*?)(?: +#.*)?$/.exec(line);
    if (!m) return;
    const value = m[3].trim(), dash = m[1].lastIndexOf("-"), at = m[2] ? m[1].length : dash;
    if (at < 0 || !value) return;  // the rest of a text that began further up
    if (/^(?:[&!]\S* +)*[|>][-+\d]*$/.test(value)) { block = at; return; }
    if (/^"(?:[^"\\]|\\.)*$/.test(value) || /^'(?:[^']|'')*$/.test(value)) { quote = value[0]; return; }
    const next = lines.slice(i + 1).find((l) => !/^\s*$/.test(l));
    if (!/^[[{"'&!*]/.test(value) && next && !/^ *#/.test(next) && far(next) > at) { block = at; return; }
    const flat = value.replace(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'/g, '""'), list = /^\[([^[\]{}]*)\]$/.exec(flat), map = /^\{([^[\]{}]*)\}$/.exec(flat);
    for (const v of list ? list[1].split(",").map((x) => x.trim()) : map ? map[1].split(",").map((x) => x.slice(x.indexOf(": ") + 2).trim()) : [value]) if (known(v)) out.push({ line: i + 1, value: v });
  });
  return out;
}
/** The lines of a file that need quotes. */
export const traps = (source) => scan(source).map((v) => ({ ...v, trap: trap(v.value) })).filter((v) => v.trap);
