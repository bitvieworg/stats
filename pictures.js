// @ts-check
// What the cubes do in each picture: from the page's figures to cubes. One cube is one question in one second, everywhere.
import { block, camera, ground, move, paint, room, tower } from "./cubes.js";

/** Whole cubes, one at the least. */
const whole = (/** @type {number} */ n) => Math.max(1, Math.round(n));

/** The second as a block, and in front of it the visitor's own question. @param {number} n @param {{ answered: boolean, lost?: number }} is `lost`: how much of the second went unanswered, 0 to 1 */
export function second(n, { answered, lost = 0 }) {
  const all = block(whole(n)), glass = lost ? Math.min(all.length, Math.max(1, Math.round(lost * all.length))) : 0, side = Math.ceil(Math.cbrt(all.length) - 1e-9), [left, , , low] = room(all);
  const spot = ground(left + .77, low - side * .272 + 1.95);
  return [...all.map((b, i) => (i < all.length - glass ? b : { ...b, kind: /** @type {const} */ ("glass") })), ...paint(move(block(1), spot.x, spot.y), answered ? "orange" : "glass")];
}
/** Time itself, a stone for each tenth of a second, orange for as long as an answer took. @param {number | null} ms */
export function wait(ms) {
  const tenths = 10 * Math.max(1, Math.ceil((ms ?? 0) / 1000));
  return Array.from({ length: tenths }, (_, x) => ({ x, y: 0, z: 0, kind: /** @type {const} */ ("pale"), until: Math.min(1, Math.max(0, (ms ?? 0) / 100 - x)) }));
}
/** A tower a month, the last one nearest, on the smallest foot that keeps them as wide as their room: `high` is its height for a width of 1. In a room too low for that on any foot, on the one that leaves the cubes largest. @param {number[]} months @param {number} high */
export function towers(months, high) {
  const apart = .8, flat = Math.ceil(Math.sqrt(Math.max(...months.map(whole)))), stand = (/** @type {number} */ foot) => months.flatMap((m, i) => move(tower(whole(m), foot), 0, (months.length - 1 - i) * (foot + apart)));
  let lowest = { all: /** @type {import("./cubes.js").Cube[]} */ ([]), tall: Infinity };
  for (let foot = 1; foot <= flat; foot++) {
    const all = stand(foot), r = room(all), tall = r[3] - r[1];
    if (tall / (r[2] - r[0]) <= high) return all;
    if (tall < lowest.tall) lowest = { all, tall };
  }
  return lowest.all;
}
/** How many days lie in a row: four weeks. */
export const ROW = 28;
/** Where one stands to read the year: higher than elsewhere, so that a day is large enough to see and to touch. */
export const TABLE = { turn: 50, tilt: 40 };
/** The past year on the ground, thirteen rows of four weeks, a stone a day: today is the last one of the nearest row. @param {{ date: string, lost: number | null }[]} days @param {number} bad */
export const year = (days, bad) => days.map(({ lost }, i) => {
  const back = days.length - 1 - i;
  return { x: Math.floor(back / ROW), y: back % ROW, hole: lost !== null && lost > bad ? .4 + .6 * Math.min(1, Math.log10(lost / bad) / 2.5) : 0 };
});
const LETTERS = /** @type {Record<string, string[]>} */ ({
  B: ["####.", "##.##", "##.##", "####.", "##.##", "##.##", "####."], I: Array(7).fill("##"), T: ["######", "######", "..##..", "..##..", "..##..", "..##..", "..##.."],
  V: ["##..##", "##..##", "##..##", "##..##", "##..##", ".####.", "..##.."], E: ["#####", "##...", "##...", "####.", "##...", "##...", "#####"], W: ["##....##", "##....##", "##.##.##", "##.##.##", "##.##.##", "########", ".##..##."],
});
/** Where one stands to read the sign. */
export const SIGN = camera(80, 16);
/** BITVIEW, standing. */
export function sign() {
  /** @type {import("./cubes.js").Cube[]} */ const all = []; let from = 0;
  for (const letter of "BITVIEW") {
    const rows = LETTERS[letter];
    rows.forEach((row, i) => [...row].forEach((mark, j) => { if (mark === "#") all.push({ x: 0, y: -(from + j), z: rows.length - 1 - i }); }));
    from += rows[0].length + 1;
  }
  return all;
}
