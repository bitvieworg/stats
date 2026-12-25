// @ts-check
// How long each kind of answer takes, as tables: the ten asked most, all of them (answers/), and all answers week by week.

const ms = (/** @type {number} */ v) => v < 10 ? String(Number(v.toPrecision(2))) : String(Math.round(v));
const cells = (/** @type {string} */ tag, /** @type {string[]} */ row) => `<tr>${row.map((x) => `<${tag}>${x}</${tag}>`).join("")}</tr>`;
const table = (/** @type {string[]} */ head, /** @type {string} */ body) => `<table>${cells("th", head)}${body}</table>`;
/** @typedef {{ path: string, work?: number, wait?: number | null }} Kind */
const kind = (/** @type {Kind} */ { path, work, wait }) => cells("td", [path.replaceAll("/", "<wbr>/"), work ? ms(work) : "", wait ? ms(wait) : ""]), HEAD = ["milliseconds", "work", "with trip"];

/** The ten asked most. @param {{ groups: { rows: Kind[] }[] }} kinds @param {string[]} asked their paths, the most asked first */
export function ten({ groups }, asked) {
  const timed = new Map(groups.flatMap((g) => g.rows).map((r) => [r.path, r]));
  return table(HEAD, asked.map((path) => kind(timed.get(path) ?? { path })).join(""));
}
/** The table's parts in plain words, where the records' own word isn't one. */
const PLAIN = /** @type {Record<string, string>} */ ({ Series: "Numbers for charts", Transactions: "Payments", Server: "The server itself", Oracle: "Price", General: "Price", Mempool: "Payments waiting", URPD: "What holders paid for their coins", "UTXO Set": "Unspent coins" });
/** Every kind there are enough answers of. @param {{ groups: { name: string, rows: Kind[] }[] }} kinds */
export const every = ({ groups }) => table(HEAD, [...Map.groupBy(groups, (g) => PLAIN[g.name] ?? g.name)].map(([name, some]) => `<tr><th colspan="3">${name}</th></tr>${some.flatMap((g) => g.rows).map(kind).join("")}`).join(""));
/** @param {Record<string, { p50: number, p95: number }>} rows by the week's first day @param {(d: string) => string} date */
export const weeks = (rows, date) => table(["from", "half under", "95 in 100 under"], Object.entries(rows).map(([day, w]) => cells("td", [date(day), ms(w.p50), ms(w.p95)])).join(""));
