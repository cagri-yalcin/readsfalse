/** What a library read, in words for the page and for the command line. */
export function say({ kind, value }) {
  if (kind === "text") return JSON.stringify(value);
  if (kind === "bool") return String(value);
  if (kind === "nothing") return "null";
  if (kind === "number") return value === Infinity ? "infinity" : value === -Infinity ? "minus infinity" : Number.isNaN(value) ? "not a number" : String(value);
  return kind === "date" ? "a date" : "an error";
}
