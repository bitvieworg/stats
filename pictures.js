// @ts-check
// What the cubes do in each picture: from the page's figures to cubes. One cube is one question in one second, everywhere.
/** @typedef {import("./cubes.js").Cube} Cube */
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
/** A round number that so many of go into `most` cubes: 1, 2, 5, 10, 20… */
export function each(/** @type {number} */ n, /** @type {number} */ most) {
  for (let ten = 1; ; ten *= 10) for (const by of [1, 2, 5]) if (n / (ten * by) <= most) return ten * by;
}
/** The towers, and before each one that month's internet addresses, lying: pale, `per` of them a cube. @param {number[]} months @param {number[]} addresses @param {number} per @param {number} high */
export function crowd(months, addresses, per, high) {
  const all = towers(months, high), foot = 1 + Math.max(...all.map((b) => b.x)), apart = .8;
  return [...all, ...addresses.flatMap((n, i) => paint(Array.from({ length: whole(n / per) }, (_, k) => ({ x: -2 - Math.floor(k / foot), y: k % foot + (months.length - 1 - i) * (foot + apart), z: 0 })), "pale"))];
}
/** Groups of cubes in a line across the picture, `apart` between them, standing `low` down. @param {Cube[][]} groups @param {number} apart @returns {{ all: Cube[], at: number[][] }} `at`: each group's left and right side */
export function abreast(groups, apart, low = 0, from = 0) {
  /** @type {number[][]} */ const at = [];
  const all = groups.flatMap((g) => {
    const r = room(g), to = ground(from - r[0], low - r[3]);
    at.push([from, from + r[2] - r[0]]); from += r[2] - r[0] + apart;
    return move(g, to.x, to.y);
  });
  return { all, at };
}
/** Shares as whole cubes out of `of`, together exactly that many. @param {number[]} parts @param {number} of */
export function outOf(parts, of) {
  const sum = parts.reduce((a, b) => a + b, 0), exact = parts.map((v) => v / sum * of), some = exact.map(Math.floor), left = of - some.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v - some[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => { some[i]++; });
  return some;
}
/** A thousand questions: those that were answered as a block, and before it the others, sorted. The last kind is ours to answer for: glass. @param {number[]} counts the answered first @param {number} step the least room for each of the others, in widths of the block */
export function thousand(counts, step = 1 / 4) {
  const [answered, ...others] = outOf(counts, 1000), all = block(answered), [left, , right, foot] = room(all), last = others.length - 1;
  const piles = others.map((n, i) => paint(block(n), i === last ? "glass" : "pale")), widths = piles.map((p) => { const [a, , b] = p.length ? room(p) : [0, 0, 0]; return b - a + .6; });
  // As far before the block as the largest is deep, and each with room for its name.
  const low = foot + (others.some(Boolean) ? .4 + .6 * Math.ceil(Math.cbrt(Math.max(...others)) - 1e-9) : 0), spread = (/** @type {number} */ least) => widths.map((w) => Math.max(w, least)), sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0);
  const steps = spread(Math.max(right - left, sum(spread((right - left) * step))) / 4), spots = steps.map((_, i) => left + sum(steps.slice(0, i)));
  return { all: [...all, ...piles.flatMap((pile, i) => pile.length ? abreast([pile], 0, low, spots[i]).all : [])], others, spots, low };
}
/** The hours of a day as towers in a ring, the first one nearest and on round to the left, and in the middle the busiest hour of all. @param {number[]} hours @param {number} most */
export function clock(hours, most) {
  const n = hours.length, foot = Math.max(1, Math.ceil(Math.cbrt(Math.max(...hours) / 4.6))), across = n * (foot * 1.5 + .5) / Math.PI / 2, middle = Math.ceil(Math.cbrt(whole(most) / .7));
  const spots = hours.map((_, i) => { const turn = TABLE.turn * Math.PI / 180 + 2 * Math.PI * i / n; return { x: -across * Math.sin(turn), y: -across * Math.cos(turn) }; });
  return { all: [...hours.flatMap((h, i) => move(tower(whole(h), foot), spots[i].x - foot / 2, spots[i].y - foot / 2)), ...move(tower(whole(most), middle), -middle / 2, -middle / 2)], spots, foot, middle, tall: hours.map((h) => Math.ceil(whole(h) / foot ** 2)), high: Math.ceil(whole(most) / middle ** 2) };
}
/** So many of something, whole ones and the begun one. @param {number} n */
export const heap = (n) => n > 60 ? block(whole(n)) : tower(Math.max(1, Math.ceil(n)), Math.ceil(Math.cbrt(n))).map((b, i) => ({ ...b, kind: /** @type {const} */ ("pale"), until: Math.min(1, n - i) }));
/** Where one stands to read rows that lie across the picture: nearly in front of them, and looking down. */
export const AISLE = camera(82, 30);
/** Rows lying one behind the other, the first one furthest, as thick as it takes for the longest to be at most `long` cubes. @param {number[]} counts @param {number} long @param {number} apart */
export function lying(counts, long, apart) {
  let wide = 1, high = 1; while (Math.max(...counts) / wide / high > Math.max(1, long)) wide > high ? high++ : wide++;
  return { wide, high, rows: counts.map((n, i) => {
    const back = (counts.length - 1 - i) * (wide + apart), left = back / Math.tan(82 * Math.PI / 180); // all begin at the picture's left
    return Array.from({ length: whole(n) }, (_, k) => ({ x: back + k % wide, y: left - Math.floor(k / wide / high), z: Math.floor(k / wide) % high }));
  }) };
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
