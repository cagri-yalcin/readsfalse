// The real libraries: how to call them, and which ways each program answers for.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), at = (f) => join(root, "bench", "programs", f), build = (f) => join(root, "build", f);
export const RUN = {
  python: { command: [build("py/bin/python"), at("read.py")], ids: ["pyyaml", "ruamel"] },
  node: { command: ["node", at("read.cjs")], ids: ["js-yaml3", "js-yaml", "yaml"] },
  ruby: { command: [process.env.RUBY ?? "ruby", at("read.rb")], ids: ["ruby"] },
  php: { command: ["php", at("read.php"), "/usr/share/php/Symfony/Component/Yaml/autoload.php"], ids: ["php", "symfony"] },
  go: { command: [build("read-go")], ids: ["go"] },
  java: { command: ["java", "-cp", `${build("java")}:/usr/share/java/snakeyaml.jar`, "Read"], ids: ["java"] },
  rust: { command: [build("rust/release/read")], ids: ["rust"] },
};
export function real(name, texts) {
  const r = RUN[name], input = `${texts.map((t) => `x${Buffer.from(t).toString("hex")}`).join("\n")}\n`;
  const done = spawnSync(r.command[0], r.command.slice(1), { input, maxBuffer: 1 << 29, env: { ...process.env, LC_ALL: "C.UTF-8", NODE_PATH: build("npm/node_modules") } });
  const out = (done.stdout ?? "").toString().trim().split("\n").map((l) => l.trim().split(" "));
  if (done.error || done.status || out.length !== texts.length) throw new Error(`${name}: ${out.length} answers for ${texts.length} questions. ${done.stderr?.toString().slice(-1500)} ${done.error ?? ""}`);
  return r.ids.map((_, i) => out.map((l) => l[i]));
}
