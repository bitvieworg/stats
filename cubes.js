// @ts-check
// Every picture of the page: cubes of one size on a plain ground, seen from above in a low light from the left.
// x runs away to the right, y away to the left, z up. Three sides of a cube show: `left` (facing -x), `right` (facing -y) and `top`.

/** @typedef {{ x: number, y: number, z: number, kind?: "orange" | "pale" | "glass", until?: number }} Cube `until`: how much of a pale cube is orange, from its near end, 0 to 1 */
/** @typedef {[number, number, number]} Point */
/** @typedef {{ size: number, ox: number, oy: number }} Place where [0, 0, 0] is on the canvas, and how long a cube's edge is, in points */

const radians = (/** @type {number} */ degrees) => degrees * Math.PI / 180;
/** The view and its light. `turn`: how far the camera has walked round; `tilt`: how far it looks down; `lean`: how far to the right what is one cube further away is drawn, so that cubes seen from in front show an end too. */
export function camera(turn = 50, tilt = 25, lean = 0) {
  const [st, ct, se, ce] = [Math.sin(radians(turn)), Math.cos(radians(turn)), Math.sin(radians(tilt)), Math.cos(radians(tilt))];
  /** A direction from the picture's left: how far behind it, how high. @returns {Point} */
  const from = (/** @type {number} */ behind, /** @type {number} */ high) => {
    const [b, h] = [radians(behind), radians(high)];
    return [(-ct * Math.cos(b) + st * Math.sin(b)) * Math.cos(h), (st * Math.cos(b) + ct * Math.sin(b)) * Math.cos(h), Math.sin(h)];
  };
  return {
    from,
    /** Where a point lands, in cubes from [0, 0, 0]: right, down. @returns {[number, number]} */
    at: (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [x * (ct + lean) - y * st, -(x * st * se + y * ct * se + z * ce)],
    /** How near a cube is to the eye: further ones are drawn first. */
    near: (/** @type {Cube} */ { x, y, z }) => -x * st * ce - y * ct * ce + z * se,
  };
}
const VIEW = camera();

/** Two paints for each side, one for the yellower cubes, one for the redder: from the sun's side to the other. */
const PAINT = {
  light: {
    orange: { left: [[250, 160, 50], [241, 128, 42]], top: [[236, 143, 46], [228, 114, 38]], right: [[206, 104, 30], [190, 82, 26]], hair: [172, 46, 10], glint: "255 206 128 / .75" },
    pale: { left: [[250, 250, 248], [244, 243, 240]], top: [[232, 232, 230], [226, 225, 222]], right: [[196, 195, 194], [188, 187, 186]], hair: [140, 138, 136], glint: "255 255 255 / .9" },
    shadow: "58 50 48", deep: .42, sky: .34, spill: "255 140 60 / .16", glass: { line: "60 40 30 / .5", fill: "255 255 255 / .26" },
  },
  dark: {
    orange: { left: [[250, 158, 52], [240, 126, 44]], top: [[238, 140, 48], [230, 112, 40]], right: [[122, 58, 16], [102, 42, 12]], hair: [120, 32, 6], glint: "255 196 110 / .7" },
    pale: { left: [[116, 115, 113], [106, 105, 103]], top: [[92, 91, 90], [84, 83, 82]], right: [[48, 48, 48], [43, 43, 43]], hair: [22, 22, 22], glint: "190 188 184 / .5" },
    shadow: "0 0 0", deep: .62, sky: .5, spill: "255 120 40 / .11", glass: { line: "255 225 200 / .5", fill: "255 255 255 / .05" },
  },
};

const rgb = (/** @type {number[]} */ c, by = 1) => `rgb(${c.map((v) => Math.round(v * by)).join(" ")})`;
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => v + (b[i] - v) * t);
/** A cube's own number, from 0 to 1, always the same for its place. */
const own = (/** @type {Cube} */ { x, y, z }, salt = 0) => { const v = Math.sin(x * 12.99 + y * 78.23 + z * 37.72 + salt * 9.1) * 43758.5; return v - Math.floor(v); };
const key = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => `${Math.round(x * 100)} ${Math.round(y * 100)} ${Math.round(z * 100)}`;

/** Cubes that fill a box together become that box: few shapes to throw a shadow. @param {Cube[]} cubes @returns {[Point, Point][]} */
function boxes(cubes) {
  let all = cubes.map(({ x, y, z }) => /** @type {[number[], number[]]} */ ([[x, y, z], [x + 1, y + 1, z + 1]]));
  for (const a of [0, 1, 2]) {
    const rows = Map.groupBy(all, ([lo, hi]) => [...lo.toSpliced(a, 1), ...hi.toSpliced(a, 1)].map((v) => v.toFixed(2)).join());
    all = [...rows.values()].flatMap((row) => {
      /** @type {[number[], number[]][]} */
      const out = [];
      for (const [lo, hi] of row.toSorted((p, q) => p[0][a] - q[0][a])) {
        const last = out.at(-1);
        if (last && Math.abs(last[1][a] - lo[a]) < .01) last[1] = hi; else out.push([lo, hi]);
      }
      return out;
    });
  }
  return /** @type {[Point, Point][]} */ (all);
}
/** A box's outline seen from a direction: always the six corners round the nearest one, the same way about. */
const outline = (/** @type {[Point, Point]} */ [lo, hi], /** @type {Point} */ to) => {
  const e = (to[0] > 0 ? 1 : 0) | (to[1] > 0 ? 2 : 0) | (to[2] > 0 ? 4 : 0);
  return [1, 3, 2, 6, 4, 5].map((k) => { const i = e ^ k; return [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]; });
};
/** Many points of a wide sun, and of the sky: a shadow is what they don't reach. */
const suns = Array.from({ length: 40 }, (_, i) => VIEW.from(8 + 6 * Math.sqrt(i / 40) * Math.cos(i * 2.4), 24 + 4 * Math.sqrt(i / 40) * Math.sin(i * 2.4)));
const skies = Array.from({ length: 72 }, (_, i) => VIEW.from(i * 137.5, Math.asin(Math.sqrt(.12 + .87 * (i + .5) / 72)) * 180 / Math.PI));

/**
 * Draws cubes, and what they do to the ground.
 * @param {CanvasRenderingContext2D} c scaled so that one unit is a point @param {Cube[]} cubes @param {Place} place
 * @param {{ dark: boolean, w: number, h: number, view?: ReturnType<typeof camera> }} on
 */
export function draw(c, cubes, { size, ox, oy }, { dark, w, h, view = VIEW }) {
  const paint = PAINT[dark ? "dark" : "light"], solid = cubes.filter((b) => b.kind !== "glass"), full = new Set(solid.map((b) => key(b.x, b.y, b.z))), every = new Set(cubes.map((b) => key(b.x, b.y, b.z)));
  const at = (/** @type {number[]} */ [x, y, z]) => { const [r, d] = view.at(x, y, z); return [ox + r * size, oy + d * size]; };
  const trace = (/** @type {any} */ to, /** @type {number[][]} */ points) => { points.forEach((p, i) => { const [x, y] = at(p); i ? to.lineTo(x, y) : to.moveTo(x, y); }); to.closePath(); };
  const throwers = boxes(solid);

  /** The shadow of what stands above `level`, on the ground (axis 2) or on a side facing the sun (axis 0), as a sheet. */
  const shade = (/** @type {number} */ axis, /** @type {number} */ level, /** @type {Point[]} */ lights, /** @type {number} */ strength, soft = 1.5) => {
    const s = new OffscreenCanvas(Math.ceil(w * soft), Math.ceil(h * soft)), l = /** @type {OffscreenCanvasRenderingContext2D} */ (s.getContext("2d")), side = axis === 2 ? 1 : -1, seen = lights.filter((s) => s[axis] * side > .04);
    const before = throwers.map(([lo, hi]) => /** @type {[Point, Point]} */ (axis === 2 ? [lo.with(2, Math.max(lo[2], level)), hi] : [lo, hi.with(0, Math.min(hi[0], level))])).filter(([lo, hi]) => hi[axis] - lo[axis] > .01);
    l.scale(soft, soft); l.globalCompositeOperation = "lighter"; l.fillStyle = `rgb(0 0 0 / ${strength / seen.length})`;
    for (const s of seen) {
      l.beginPath();
      for (const b of before) trace(l, outline(b, s).map((p) => { const t = (p[axis] - level) / s[axis]; return p.map((v, a) => v - s[a] * t); }));
      l.fill();
    }
    l.globalCompositeOperation = "source-in"; l.fillStyle = `rgb(${axis === 2 && !level ? paint.shadow : "60 14 2"})`; l.fillRect(0, 0, w, h);
    if (axis === 2 && !level) { // on the ground it runs out before the picture ends: beyond may be a strip of plain ground that isn't the page's
      const out = l.createLinearGradient(w - 64, 0, w, 0); for (const t of [0, .25, .5, .75, 1]) out.addColorStop(t, `rgb(0 0 0 / ${1 - t * t * (3 - 2 * t)})`);
      l.globalCompositeOperation = "destination-in"; l.fillStyle = out; l.fillRect(0, 0, w, h);
    }
    return s;
  };
  // The sunlit side throws a little of its orange on the ground before it.
  for (const [lo, hi] of boxes(solid.filter((b) => b.kind !== "pale" && !b.z))) {
    const tall = Math.min(4, Math.max(...throwers.filter((b) => b[0][0] < hi[0] && b[1][0] > lo[0] && b[0][1] < hi[1] && b[1][1] > lo[1]).map((b) => b[1][2])));
    const [m, u, v] = [at([lo[0], (lo[1] + hi[1]) / 2, 0]), at([lo[0], hi[1] + tall * .4, 0]), at([lo[0] - tall * 1.1, (lo[1] + hi[1]) / 2, 0])];
    c.save(); c.transform(u[0] - m[0], u[1] - m[1], v[0] - m[0], v[1] - m[1], m[0], m[1]);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1), fade = (/** @type {number} */ by) => `rgb(${paint.spill.replace(/[\d.]+$/, (a) => String(Number(a) * by))})`;
    glow.addColorStop(0, fade(1)); glow.addColorStop(.45, fade(.36)); glow.addColorStop(1, fade(0)); c.fillStyle = glow; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  if (solid.length) { c.drawImage(shade(2, 0, suns, paint.deep), 0, 0, w, h); c.drawImage(shade(2, 0, skies, paint.sky), 0, 0, w, h); }

  /** One side of a cube, drawn as the unit square it is: u to the right, v down. */
  const face = (/** @type {Point} */ a, /** @type {Point} */ u, /** @type {Point} */ v, /** @type {() => void} */ inside) => {
    const [p, q, r] = [at(a), at(u), at(v)];
    c.save(); c.transform(q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1], p[0], p[1]); inside(); c.restore();
  };
  // On small cubes a shadow's soft edge is under a point wide: a few points of the sun draw the same one.
  const few = size < 14 ? suns.filter((_, i) => i % 4 === 1) : suns;
  /** @type {Map<string, any>} */ const planes = new Map();
  const dim = (/** @type {number} */ axis, /** @type {number} */ level, /** @type {number[][]} */ points) => {
    if (!throwers.some(([lo, hi]) => axis === 2 ? hi[2] > level + .01 : lo[0] < level - .01)) return;
    const name = `${axis} ${level.toFixed(2)}`;
    if (!planes.has(name)) planes.set(name, shade(axis, level, few, .5, size < 14 ? 1 : 1.5));
    c.save(); c.beginPath(); trace(c, points); c.clip(); c.drawImage(planes.get(name), 0, 0, w, h); c.restore();
  };
  const gap = Math.max(.008, Math.min(.03, .28 / size)), round = .035;
  for (const b of cubes.toSorted((p, q) => view.near(p) - view.near(q))) {
    const { x, y, z } = b, X = x + 1, Y = y + 1, Z = z + 1;
    if (b.kind === "glass") {
      // Only its outer sides: glass within glass would be a tangle of lines.
      c.fillStyle = `rgb(${paint.glass.fill})`; c.strokeStyle = `rgb(${paint.glass.line})`; c.lineWidth = Math.min(1.25, .02 * size + .3); c.lineJoin = "round";
      for (const [hidden, side] of /** @type {[boolean, number[][]][]} */ ([[every.has(key(x - 1, y, z)), [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]]], [every.has(key(x, y - 1, z)), [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]]], [every.has(key(x, y, Z)), [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]]])) {
        if (!hidden) { c.beginPath(); trace(c, side); c.fill(); c.stroke(); }
      }
      continue;
    }
    const sides = { left: !full.has(key(x - 1, y, z)), right: !full.has(key(x, y - 1, z)), top: !full.has(key(x, y, Z)) }, tone = paint[b.kind ?? "orange"], red = own(b) ** 1.4;
    const fill = (/** @type {"left" | "right" | "top"} */ s, by = tone) => () => {
      const tone = by, mine = mix(tone[s][0], tone[s][1], red), g = c.createLinearGradient(0, 0, s === "top" ? .9 : .35, 1), lift = own(b, 2) * .05;
      c.fillStyle = rgb(tone.hair); c.fillRect(-.004, -.004, 1.008, 1.008);
      if (s === "left") { g.addColorStop(0, rgb(mine, 1.02 + lift)); g.addColorStop(1, rgb(mine, .97)); }
      if (s === "top") { g.addColorStop(0, rgb(mine, 1.03)); g.addColorStop(1, rgb(mine, .97 + lift)); }
      if (s === "right") { g.addColorStop(0, rgb(mine, .94)); g.addColorStop(1, rgb(mine, 1.05 + lift)); }
      c.fillStyle = g; c.beginPath(); c.roundRect(gap, gap, 1 - 2 * gap, 1 - 2 * gap, round); c.fill();
      // The edge that catches the sun.
      if (s !== "right" && size > 9) { c.fillStyle = `rgb(${tone.glint})`; const t = Math.min(.03, .5 / size); if (s === "top") c.fillRect(gap + round, 1 - gap - t, 1 - 2 * (gap + round), t); else c.fillRect(gap + round, gap, 1 - 2 * (gap + round), t * .8); }
      if (b.until && by !== paint.orange) { c.beginPath(); c.rect(-.01, -.01, s === "left" ? 1.02 : b.until + .01, 1.02); c.clip(); fill(s, paint.orange)(); }
    };
    if (sides.left) { face([x, Y, Z], [x, y, Z], [x, Y, z], fill("left")); dim(0, x, [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]]); }
    if (sides.right) face([x, y, Z], [X, y, Z], [x, y, z], fill("right"));
    if (sides.top) { face([x, Y, Z], [X, Y, Z], [x, y, Z], fill("top")); dim(2, Z, [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]); }
    // The last of the light is lost where a side meets the ground.
    if (z === 0) for (const [shows, a, u, v, by] of /** @type {[boolean, Point, Point, Point, number][]} */ ([[sides.left, [x, Y, Z], [x, y, Z], [x, Y, z], .2], [sides.right, [x, y, Z], [X, y, Z], [x, y, z], .34]])) {
      if (shows) face(a, u, v, () => { const g = c.createLinearGradient(0, .45, 0, 1); g.addColorStop(0, "rgb(50 10 0 / 0)"); g.addColorStop(1, `rgb(50 10 0 / ${by})`); c.fillStyle = g; c.fillRect(0, 0, 1, 1); });
    }
  }
}

/** How thick a stone is, and how far the tray goes past the stones, in cubes. */
export const STONE = .4, TRAY = .45;
/**
 * Flat stones, one a day, and a hole where one is missing. `hole`: 0 for a stone, up to 1 for the deepest hole.
 * @param {CanvasRenderingContext2D} c @param {{ x: number, y: number, hole: number }[]} stones @param {Place} place @param {{ dark: boolean, view?: ReturnType<typeof camera> }} on
 */
export function pave(c, stones, { size, ox, oy }, { dark, view = VIEW }) {
  const tone = PAINT[dark ? "dark" : "light"].pale, thick = STONE, g = .045;
  const side = (/** @type {number[][]} */ points, /** @type {string} */ fill) => { c.fillStyle = fill; c.beginPath(); for (const p of points) { const [r, d] = view.at(p[0], p[1], p[2]); c.lineTo(ox + r * size, oy + d * size); } c.closePath(); c.fill(); };
  // They lie in a tray, so that a missing one leaves its place.
  const [ends, wide, deep] = [TRAY, Math.max(...stones.map((s) => s.x)) + 1, Math.max(...stones.map((s) => s.y)) + 1], [l, L, n, N] = [-ends, wide + ends, -ends, deep + ends], bed = dark ? [56, 55, 54] : [196, 194, 190];
  side([[l, n, -.5], [l, N, -.5], [l, N, 0], [l, n, 0]], rgb(bed, dark ? 1.3 : 1.12)); side([[l, n, -.5], [L, n, -.5], [L, n, 0], [l, n, 0]], rgb(bed, dark ? .62 : .8)); side([[l, n, 0], [L, n, 0], [L, N, 0], [l, N, 0]], rgb(bed));
  for (const { x, y, hole } of stones.toSorted((a, b) => view.near({ ...a, z: 0 }) - view.near({ ...b, z: 0 }))) {
    const [a, A, b, B] = [x + g, x + 1 - g, y + g, y + 1 - g], mine = own({ x, y, z: 0 });
    if (hole) { side([[a, b, 0], [A, b, 0], [A, B, 0], [a, B, 0]], `rgb(${dark ? "0 0 0" : "24 18 14"} / ${hole})`); continue; }
    side([[a, b, 0], [a, B, 0], [a, B, thick], [a, b, thick]], rgb(tone.left[0], dark ? 1.35 : .93)); side([[a, b, 0], [A, b, 0], [A, b, thick], [a, b, thick]], rgb(tone.right[0], dark ? .8 : .8));
    side([[a, b, thick], [A, b, thick], [A, B, thick], [a, B, thick]], rgb(tone.left[0], (dark ? 1.08 : 1.02) - .1 * mine));
  }
}

/** The order cubes come in: a cube of side k grows out of k - 1, by the sunny side, the shaded one, then the top, so a new layer never starts before the last is whole. @param {number} n @returns {Cube[]} */
export function block(n) {
  /** @type {Cube[]} */ const all = [];
  for (let k = 1; all.length < n; k++) {
    for (let z = 0; z < k - 1; z++) for (let y = 0; y < k - 1; y++) all.push({ x: 1 - k, y: -y, z });
    for (let z = 0; z < k - 1; z++) for (let x = k - 1; x >= 0; x--) all.push({ x: -x, y: 1 - k, z });
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) all.push({ x: -x, y: -y, z: k - 1 });
  }
  return all.slice(0, n);
}
/** A tower on a square foot, filled layer by layer. @returns {Cube[]} */
export const tower = (/** @type {number} */ n, /** @type {number} */ foot) => Array.from({ length: n }, (_, i) => ({ x: Math.floor(i / foot) % foot, y: foot - 1 - i % foot, z: Math.floor(i / foot ** 2) }));

/** How much room cubes take, in cubes from [0, 0, 0]: left, top, right, bottom. */
export function room(/** @type {Cube[]} */ cubes, view = VIEW) {
  const r = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, z } of cubes) for (let i = 0; i < 8; i++) {
    const [a, b] = view.at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2));
    r[0] = Math.min(r[0], a); r[1] = Math.min(r[1], b); r[2] = Math.max(r[2], a); r[3] = Math.max(r[3], b);
  }
  return r;
}
/** The spot on the ground that lands there on the picture, in cubes from [0, 0, 0]. */
export const ground = (/** @type {number} */ right, /** @type {number} */ down, turn = 50, tilt = 25) => {
  const [st, ct] = [Math.sin(radians(turn)), Math.cos(radians(turn))], away = -down / Math.sin(radians(tilt));
  return { x: right * ct + away * st, y: away * ct - right * st };
};
export const move = (/** @type {Cube[]} */ cubes, x = 0, y = 0, z = 0) => cubes.map((b) => ({ ...b, x: b.x + x, y: b.y + y, z: b.z + z }));
export const paint = (/** @type {Cube[]} */ cubes, /** @type {Cube["kind"]} */ kind) => cubes.map((b) => ({ ...b, kind }));
