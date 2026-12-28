// @ts-check
// Puts the sums of data/ and the visitor's own answer into the page: the words, and the cubes of each picture.
import { ten, weeks } from "./answers.js";
import { ask } from "./ask.js";
import { block, camera, draw, ground, paint, pave, room, STONE, TRAY } from "./cubes.js";
import { get } from "./read.js";
import { abreast, AISLE, clock, crowd, each, heap, lying, outOf, ROW, second, sign, SIGN, TABLE, thousand, wait, year as stand } from "./pictures.js";

/** A day with more than 1 question in 1,000 unanswered is a missing stone. */
const BAD = .001;
const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const say = (/** @type {string} */ id, /** @type {string} */ text) => { $(id).textContent = text; };

// ---------------------------------------------------------------- numbers and dates in words
const commas = new Intl.NumberFormat("en").format;
/** Two digits that count: 21,520 is 22,000. */
const rough = (/** @type {number} */ n) => commas(Number(n.toPrecision(2)));
const date = (/** @type {string} */ d) => new Intl.DateTimeFormat("en", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d));
/** How long: "37 milliseconds", "1.4 seconds". */
const long = (/** @type {number} */ ms) => ms < 1 ? `${Number(ms.toPrecision(1))} milliseconds` : ms < 1000 ? `${Math.round(ms)} millisecond${Math.round(ms) === 1 ? "" : "s"}` : `${(ms / 1000).toFixed(1)} seconds`;
/** "1 question in 200,000", or "3 questions in 100" for a larger share. */
const share = (/** @type {number} */ x) => x > .015 ? `${Math.round(x * 100)} questions in 100` : `1 question in ${rough(1 / x)}`;
/** The same, short: "3 in 100", "1 in 4,000". */
const some = (/** @type {number} */ x) => share(x).replace(/ questions?/, "");
/** A number of questions a second, for a sentence. */
const many = (/** @type {number} */ n) => n < .95 ? "less than one" : commas(Math.round(n));

// ---------------------------------------------------------------- drawing
const night = matchMedia("(prefers-color-scheme: dark)");
/** @type {(() => void)[]} */ const drawn = [];
/** Pictures are drawn one after the other, with a breath between them, so that the page answers a finger meanwhile. */
let turn = Promise.resolve();
/**
 * Draws in a box, now and whenever its size or the light changes. Every height is of `svh` or `vw`, which Safari's bar doesn't change.
 * @param {HTMLElement} box @param {(c: CanvasRenderingContext2D, on: { dark: boolean, w: number, h: number }, tag: (text: string, x: number, y: number, by?: string, name?: string) => HTMLElement) => void} how
 * @param {boolean} [first] before all that wait for their turn
 * @returns {() => void} draws again, when what it shows has changed
 */
function picture(box, how, first) {
  const canvas = box.appendChild(document.createElement("canvas")); let was = "";
  const now = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dark = night.matches, name = `${w} ${h} ${dark}`;
    if (w < 100 || !h || name === was) return; // no room between the margins: Chromium makes the window 4 points wide for a moment when it takes a picture of the whole page
    was = name;
    const px = Math.min(3, devicePixelRatio), c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px); c.scale(px, px);
    box.querySelectorAll(":scope > span").forEach((s) => s.remove());
    how(c, { dark, w, h }, (text, x, y, by = "0 0", name = "") => { const s = document.createElement("span"); s.textContent = text; s.className = name; s.style.cssText = `left:${x}px;top:${y}px;translate:${by}`; box.append(s); return s; });
  };
  if (first) { drawn.push(now); now(); } else turn = turn.then(() => new Promise((done) => setTimeout(done))).then(() => { drawn.push(now); now(); });
  return () => { was = ""; now(); };
}
night.addEventListener("change", () => drawn.forEach((f) => f()));
addEventListener("resize", () => drawn.forEach((f) => f()));
/** From a label to what it names. */
const line = (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ x, /** @type {number} */ top, /** @type {number} */ low) => { c.strokeStyle = getComputedStyle(document.body).color; c.lineWidth = 1.25; c.beginPath(); c.moveTo(x, top); c.lineTo(x, low); c.stroke(); };
/** Where cubes go so that they fill a frame: `from` and `to` its sides, `low` where the lowest point stands, `most` how high they may be. @param {number[]} r from room() @param {{ from: number, to: number, low: number, most: number }} frame */
function fit(r, { from, to, low, most }) {
  const size = Math.min((to - from) / (r[2] - r[0]), most / (r[3] - r[1]));
  return { size, ox: from - r[0] * size, oy: low - r[3] * size };
}
/** How far what is read or touched keeps from the glass's two sides: page.css. */
const clear = () => { const { paddingLeft, paddingRight } = getComputedStyle(document.body); return { left: parseFloat(paddingLeft), right: parseFloat(paddingRight) }; };
/** The words' two sides, inside a picture that runs from one side of the screen to the other. */
const sides = (/** @type {HTMLElement} */ box, /** @type {number} */ w) => { const { left } = box.getBoundingClientRect(); return { from: /** @type {HTMLElement} */ (box.parentElement).getBoundingClientRect().left - left, to: Math.min(w - Math.max(24, parseFloat(getComputedStyle(box).getPropertyValue("--fade"))), innerWidth - clear().right - left) }; };

/** From side to side of the words, and on a wide screen past them. */
picture($("sign"), (c, on) => { const all = sign(), { left, right } = clear(), words = $("how").getBoundingClientRect(); draw(c, all, fit(room(all, SIGN), { from: Math.max(left, Math.min(60, words.left)), to: on.w - Math.max(right, Math.min(60, on.w - words.right)), low: on.h - 46, most: on.h - 50 }), { ...on, view: SIGN }); });

/** @typedef {{ all: number, top: Record<string, number> }} Counts the largest counts of a breakdown, and the sum of all of them */
/** @typedef {{ through: string, change: string, perSecond: (number | null)[], uniques: (number | null)[], ends: Record<string, number>, sent: { bytes: number, copies: number, chain: number }, clock: { hours: number[], least: [string, number], most: [string, number] }, failed: { day: number | null, days: Record<string, number | null> },
 *   origin: { p50: number | null, p95: number | null, weeks: Record<string, { p50: number, p95: number }> }, uses: Counts, bots: Counts, countries: Record<string, number>, asked: string[],
 *   pages: Counts, systems: Counts, mcp: number }} Page data/page.json, as README describes it */
const [counted, times] = ["page", "endpoints"].map((name) => get(/** @type {"page" | "endpoints"} */ (name)).catch((e) => { console.error(e); return null; }));
/** The count comes every hour. After a day without one the page stops saying "today", and says how far it goes. */
const fresh = (/** @type {Page} */ f) => Date.now() - Date.parse(f.through) < 864e5;
/** Questions in an average second, now. */
const usual = (/** @type {Page} */ f) => /** @type {number} */ (f.perSecond.at(-1));
/** The share that failed on our side in the last 24 hours, when it is worth a word; else 0. */
const recent = (/** @type {Page} */ f) => fresh(f) && (f.failed.day ?? 0) > BAD ? f.failed.day ?? 0 : 0;
/** The share of the last 30 full days that failed on our side. */
const lostShare = (/** @type {Page} */ f) => (f.ends.failed ?? 0) / Object.values(f.ends).reduce((a, b) => a + b, 0);
/** The last day with a count. */
const latest = (/** @type {Page} */ f) => /** @type {string} */ (Object.keys(f.failed.days).at(-1));

// ---------------------------------------------------------------- the visitor's own question
/** The answer and the count, each undefined until it is known. Neither waits for the other, and either can be missing. */
let mine = /** @type {Awaited<ReturnType<typeof ask>> | undefined} */ (undefined), f = /** @type {Page | null | undefined} */ (undefined);
const answer = () => typeof mine === "object" ? mine : null;

/** The words that hang on both, as far as they are known. */
function tell() {
  const a = answer(), offline = mine === "none" && !navigator.onLine, bad = f ? recent(f) : 0;
  if (mine) {
    say("up", a ? "Bitview is up" : offline ? "You are offline" : mine === "down" ? "Bitview is down" : "No answer");
    say("mine", a ? bad ? `But ${some(bad)} failed on our side in 24 hours.` : `It answered you in ${long(a.ms)}.` : offline ? "So this page can’t ask Bitview." : mine === "down" ? "It answered you with an error." : "Bitview didn’t answer you just now.");
    say("yours", a ? `You waited ${long(a.ms)}.` : "No answer to time just now.");
  }
  if (!f) return;
  const now = usual(f), n = Math.round(now), average = `The average of ${fresh(f) ? "30 days" : `the 30 days to ${date(latest(f))}`}.`;
  say("many", now < .95 ? "Less than one question a second" : `${commas(n)} question${n === 1 ? "" : "s"} a second`);
  say("about", `${average} ${mine === "down" ? "They are glass now, because Bitview answered your question with an error." : mine === "none" ? "Yours is glass, because no answer reached you. That can be Bitview or your own connection." : "Each cube is a question: what a bitcoin costs, what an address holds, if a payment arrived."}`);
  say("usual", `${a?.own && a.own < a.ms / 2 ? `Bitview itself worked on it for ${long(a.own)}, and the rest was the trip there and back. ` : ""}${f.origin.p50 === null ? "" : `${fresh(f) ? "In the last 24 hours" : `In the 24 hours to ${date(latest(f))}`}, half of our servers’ answers reached Cloudflare, the network between us and you, within ${Math.round(f.origin.p50)} milliseconds, and 95 in 100 within ${Math.round(/** @type {number} */ (f.origin.p95))}.`}`);
}

const question = Promise.all([ask(), document.fonts.ready]).then(([a]) => {
  mine = a; tell();
  return picture($("wait"), (c, on, tag) => {
    const all = wait(answer()?.ms ?? null), r = room(all), { from, to } = sides($("wait"), on.w), p = fit(r, { from, to, low: on.h - 48, most: on.h - 84 });
    draw(c, all, p, on);
    if (all.length === 10) { // where a quick blink would end
      const [x, y] = camera().at(1, 1, 1), X = Math.round(p.ox + x * p.size), Y = p.oy + y * p.size;
      line(c, X, Y - 34, Y - 3);
      tag("a quick blink", X, Y - 58, "-20% 0");
    }
    tag("your question", from, p.oy + r[3] * p.size + 10);
    tag(all.length > 10 ? `${all.length / 10} seconds` : "one second", p.ox + r[2] * p.size, p.oy + r[1] * p.size - 28, "-100% 0");
  });
});

[f] = await Promise.all([counted, document.fonts.ready]);
if (!f?.ends) f = null; // The form before, still in the browser's cache for some minutes after both changed.
tell();
if (f) {
  const now = usual(f), ago = f.perSecond[0], month = f.perSecond.at(-2) ?? null, n = Math.round(now), days = Object.entries(f.failed.days).map(([date, lost]) => ({ date, lost }));
  // -------------------------------------------------------------- up until now
  const year = days.slice(-ROW * 13), holes = year.filter((d) => d.lost !== null && d.lost > BAD);
  const last = holes[holes.length - 1];
  say("lost", f.ends.failed ? `In the last 30 full days, ${share(lostShare(f)).replace(" ", "\u00a0")} failed on our side.` : "In the last 30 full days, no failure was recorded.");
  say("holes", holes.length ? `${holes.length === 1 ? "One is" : `${holes.length} are`} missing, because more than 1 question in 1,000 failed on our side that day. The last was ${date(last.date)}.` : "A stone would be missing if more than 1 question in 1,000 had failed on our side that day. None is.");
  // The orange cube stands on the day being read, the last one until another is touched, and the day's name rides above it, clear of the finger.
  const stones = stand(year, BAD), view = camera(TABLE.turn, TABLE.tilt), slider = /** @type {HTMLInputElement} */ ($("day"));
  const named = (/** @type {number} */ i, /** @type {"long" | "medium"} */ how) => new Intl.DateTimeFormat("en", { dateStyle: how, timeZone: "UTC" }).format(new Date(year[i].date));
  /** The day's name above the stone. The last stone isn't today's when the file is from yesterday. */
  const label = (/** @type {number} */ i) => year[i].date === new Date().toISOString().slice(0, 10) ? "today" : named(i, "medium");
  /** The last day is counted up to the file's hour, until midnight has made it whole. */
  const until = f.through.startsWith(latest(f)) ? `Until ${f.through.slice(11, 16)} UTC` : "";
  let show = () => {}, find = (/** @type {number} */ x, /** @type {number} */ y) => stones.length - 1;
  const read = (/** @type {number} */ i) => {
    const { lost } = year[i], part = i === stones.length - 1 && until;
    slider.max = String(stones.length - 1); slider.value = String(i);
    $("read").innerHTML = `<b>${part || `On ${named(i, "long")}`},</b> ${lost === null ? "nothing was counted." : lost ? `${some(lost)} failed on our side.` : "no failure was recorded."}`;
    slider.setAttribute("aria-valuetext", (part ? `${label(i)}: ` : "") + $("read").innerText); show();
  };
  picture($("days"), (c, on, tag) => {
    const [wide, deep] = [13 + TRAY, ROW + TRAY], { from, to } = sides($("days"), on.w), foot = on.w < 600 ? 86 : 56; // on a phone the words about the missing stones need room of their own
    const p = fit(room([-TRAY, wide - 1].flatMap((x) => [-TRAY, deep - 1].flatMap((y) => [{ x, y, z: 0 }, { x, y, z: STONE - 1 }])), view), { from, to, low: on.h - foot, most: on.h - foot - 28 });
    const spot = (/** @type {number} */ x, /** @type {number} */ y, z = 0) => { const [r, d] = view.at(x, y, z); return { x: p.ox + r * p.size, y: p.oy + d * p.size }; };
    // The tray's far edge runs up to its corner and down again: names stand above it.
    const [left, top, right] = [spot(-TRAY, deep), spot(wide, deep), spot(wide, -TRAY)], edge = (/** @type {number} */ x) => { const to = x < top.x ? left : right; return top.y + (to.y - top.y) * (x - top.x) / (to.x - top.x); };
    if (last) { // under the tray's near edge
      const words = tag(`missing: more than\n1 failure in 1,000,\nthe last ${date(last.date)}`, from, 0), near = spot(-TRAY, -TRAY), end = words.offsetLeft + words.offsetWidth;
      words.style.top = `${left.y + (near.y - left.y) * (end - left.x) / (near.x - left.x) + 12}px`;
    }
    const first = tag("a year ago", top.x + 6, top.y - 24), name = tag("", 0, 0);
    show = () => {
      const i = slider.valueAsNumber, { x, y } = stones[i], at = spot(x + .5, y + .5, STONE + 1), over = at.x < top.x;
      name.textContent = label(i);
      const width = name.offsetWidth, start = Math.max(from, Math.min(over ? at.x - width + 4 : at.x - 4, to - width)), up = edge(over ? Math.min(at.x + 4, top.x) : start) - 26;
      name.style.left = `${start}px`; name.style.top = `${up}px`; first.hidden = start < top.x + 100 && start + width > top.x - 6;
      c.clearRect(0, 0, on.w, on.h); pave(c, stones, p, { ...on, view }); line(c, at.x, up + 21, at.y); draw(c, [{ x, y, z: STONE }], p, { ...on, view });
    };
    find = (x, y) => {
      const at = ground((x - p.ox) / p.size, (y - p.oy) / p.size - view.at(0, 0, STONE)[1], TABLE.turn, TABLE.tilt), far = stones.map((s) => Math.hypot(s.x + .5 - at.x, s.y + .5 - at.y));
      return far.indexOf(Math.min(...far));
    };
    read(slider.max === "0" ? stones.length - 1 : slider.valueAsNumber);
  });
  const touch = (/** @type {PointerEvent} */ e) => { if (e.type === "pointerdown" || e.buttons || e.pointerType === "mouse") { const box = $("days").getBoundingClientRect(), i = find(e.clientX - box.left, e.clientY - box.top); if (i !== slider.valueAsNumber) read(i); } };
  $("days").addEventListener("pointerdown", touch); $("days").addEventListener("pointermove", touch);
  slider.addEventListener("input", () => read(slider.valueAsNumber));

  // -------------------------------------------------------------- used
  say("used", `Bitview gets ${many(now)} question${n <= 1 ? "" : "s"} a second. ${[month !== null && `In the 30 days before it was ${many(month)}.`, ago !== null && `A year ago it was ${many(ago)}.`].filter(Boolean).join(" ")}`);
  // Both histories on one line of months: a month without either stands in neither.
  const months = f.perSecond.flatMap((n, i) => n === null || f.uniques[i] === null ? [] : [{ n, addresses: f.uniques[i] }]), people = months.map((m) => m.addresses), per = each(Math.max(...people), 20), before = f.uniques[0];
  say("addresses", `The pale cubes in front are the internet addresses they came from, ${commas(per)} to a cube: about ${rough(people.at(-1))} on a typical day${before === null ? "" : `, and about ${rough(before)} a year ago`}. One person can use several, and many people can share one.`);
  picture($("towers"), (c, on, tag) => {
    const { from, to } = sides($("towers"), on.w), all = crowd(months.map((m) => m.n), people, per, (on.h - 60) / (to - from)), r = room(all), p = fit(r, { from, to, low: on.h - 40, most: on.h - 50 });
    draw(c, all, p, on);
    const under = p.oy + r[3] * p.size + 10;
    if (ago !== null) tag(`a year ago: ${many(ago)}`, from, under);
    tag(`now: ${many(now)}`, p.ox + r[2] * p.size, under, "-100% 0");
  });

  // -------------------------------------------------------------- answered or not
  const ends = ["answered", "gone", "odd", "left", "failed"].map((k) => f.ends[k] ?? 0), counts = thousand(ends).others, [gone, odd, left, lost_] = counts;
  const answered = 1000 - counts.reduce((a, b) => a + b), heard = gone + odd;
  const others = [
    heard && `${[gone && `${gone} asked for something that isn’t there`, odd && `${odd} made no sense`].filter(Boolean).join(" and ")}: ${heard === 1 ? "that one" : `those ${commas(heard)}`} did get an answer, which says so.`,
    left && `${commas(left)} left before ${left === 1 ? "its answer" : "theirs"} came.`,
  ].filter(Boolean).join(" ");
  say("got", answered === 1000 ? "All of 1,000 do." : `${commas(answered)} of 1,000 do.`);
  say("others", `This is how 1,000 questions of the last 30 days went. ${others ? `Of the other ${commas(1000 - answered)}, ${others} ` : ""}${lost_ ? "Those we failed stand in glass." : ends[4] ? "Those we failed would stand in glass, but they are too few for one here." : "We failed none."}`);
  picture($("sorted"), (c, on, tag) => {
    const { from, to } = sides($("sorted"), on.w), frame = { from, to, low: on.h - 62, most: on.h - 70 };
    // In a low picture the block is small: then the others stand further apart, so that no name runs into the next.
    let step = 1 / 4, stood = thousand(ends, step), p = fit(room(stood.all), frame);
    while ((stood.spots[1] - stood.spots[0]) * p.size < 82 && step < 1) { step += 1 / 20; stood = thousand(ends, step); p = fit(room(stood.all), frame); }
    const { all, others, spots, low } = stood;
    draw(c, all, p, on);
    ["not there", "unclear", "left early", "our fault"].forEach((name, i) => tag(`${others[i]}\n${name}`, p.ox + spots[i] * p.size, p.oy + low * p.size + 8));
  });

  // -------------------------------------------------------------- round the clock
  const [least, most] = [f.clock.least, f.clock.most], shift = Math.round(-new Date().getTimezoneOffset() / 60), hours = f.clock.hours.map((_, i) => f.clock.hours[((i - shift) % 24 + 24) % 24]), day = (/** @type {string} */ t) => new Intl.DateTimeFormat("en", { month: "long", day: "numeric" }).format(new Date(`${t}:00Z`)); // on the reader's clock, as the towers are
  say("quiet", least[1] >= 1 ? `It hasn’t gone quiet since ${date(f.change)}.` : "Some hours are quiet.");
  say("busiest", `The lowest has ${many(Math.min(...hours))}, the highest ${many(Math.max(...hours))}. In the middle stands the busiest hour since ${date(f.change)}, on ${day(most[0])}, with ${many(most[1])} a second. The quietest since then, on ${day(least[0])}, ${least[1] >= 1 ? "still " : ""}had ${many(least[1])}.`);
  picture($("hours"), (c, on, tag) => {
    const view = camera(TABLE.turn, TABLE.tilt), { from, to } = sides($("hours"), on.w), ring = clock(hours, most[1]), r = room(ring.all, view), p = fit(r, { from, to, low: on.h - 40, most: on.h - 112 });
    draw(c, ring.all, p, { ...on, view });
    const over = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const [a, b] = view.at(x, y, z); return [p.ox + a * p.size, p.oy + b * p.size]; };
    tag("midnight", ...over(ring.spots[0].x - ring.foot / 2, ring.spots[0].y - ring.foot / 2, 0), "-50% 8px"); 
    // The name of the busiest hour stands above the ring: its line comes down between two of the towers behind.
    const [noon, top] = over(ring.spots[12].x + ring.foot / 2, ring.spots[12].y + ring.foot / 2, ring.tall[12]), gap = (over(ring.spots[12].x, ring.spots[12].y, 0)[0] + over(ring.spots[13].x, ring.spots[13].y, 0)[0]) / 2;
    line(c, gap, top - 28, over(0, 0, ring.high)[1]); tag(`busiest hour: ${many(most[1])} a second`, gap, top - 51, "-50% 0"); tag("noon", Math.min(noon, gap - 26), top - 26, "-50% 0");
  });

  // -------------------------------------------------------------- sent
  const chains = f.sent.bytes / f.sent.chain, size = (/** @type {number} */ b) => b >= 1e12 ? `${(b / 1e12).toFixed(1)} terabytes` : `${rough(b / 1e9)} gigabytes`;
  say("times", `${chains < 1 ? `${rough(Math.max(1, chains * 100))} in 100 parts of` : `${chains < 9.95 ? chains.toFixed(1) : commas(Math.round(chains))} times`} the whole blockchain in 30 days.`);
  say("weight", `Each cube is as much data as every Bitcoin block since 2009, ${commas(Math.round(f.sent.chain / 1e9))} gigabytes. Bitview sent ${size(f.sent.bytes)}. Of every 100 gigabytes, at least ${Math.floor(f.sent.copies / f.sent.bytes * 100)} came from copies that Cloudflare keeps nearer to whoever asks.`);
  picture($("chains"), (c, on, tag) => { 
    const { from, to } = sides($("chains"), on.w), all = heap(chains), p = fit(room(all), { from, to, low: on.h - 46, most: on.h - 84 }), last = all[all.length - 1], full = last.until ?? 1;
    draw(c, all, p, on);
    if (full < 1) {
      const [x, y] = camera().at(last.x + (full + 1) / 2, last.y + .5, last.z + 1), X = p.ox + x * p.size, Y = p.oy + y * p.size;
      line(c, X, Y - 34, Y); tag(`this one is ${Math.min(99, Math.max(1, Math.round(full * 100)))}% full`, X, Y - 58, "-20% 0");
    }
  });

  // -------------------------------------------------------------- people or programs
  const told = f.systems.top, silent = told.Unknown ?? 0, phones = (told.Android ?? 0) + (told.iOS ?? 0), asks = outOf([silent, f.systems.all - silent - phones, phones], 1000);
  say("mostly", `${commas(asks[0])} of 1,000 don’t say.`);
  say("silent", `This is how 1,000 questions of the last 30 days split. ${commas(asks[0])} don’t say what system they come from. A browser says it, so we take these for programs: wallets, scripts, robots. ${commas(asks[1])} say a computer and ${asks[2] || "fewer than one"} a phone or a tablet, but a program can say that too.`);
  const [[robot, visits]] = Object.entries(f.bots.top).filter(([k]) => k), ROBOTS = /** @type {Record<string, string>} */ ({ "Search Engine Crawler": "search engines", "AI Crawler": "collectors of data for AI" });
  say("robots", `About ${some(1 - (f.bots.top[""] ?? 0) / f.bots.all)} questions come from well-known robots, ${ROBOTS[robot] ?? robot} most of all (${commas(Math.round(visits / 30 / 1440))} a minute). Our two MCP addresses, made for AI programs, get about ${rough(f.mcp)} requests a day.`);
  picture($("kinds-of"), (c, on, tag) => {
    const { from, to } = sides($("kinds-of"), on.w), { all, at } = abreast(asks.map(block).filter((b) => b.length), 1.6), r = room(all), p = fit(r, { from, to, low: on.h - 66, most: on.h - 80 }), names = ["don’t say", "computers", "phones"].filter((_, i) => asks[i]), n = asks.filter(Boolean);
    draw(c, all, p, on);
    at.forEach(([a, b], i) => { const end = i === at.length - 1 && at.length > 1; tag(`${commas(n[i])}\n${names[i]}`, p.ox + (end ? b : a) * p.size, p.oy + r[3] * p.size + 10, end ? "-100% 0" : "0 0", end ? "end" : ""); });
  });

  // -------------------------------------------------------------- the second, sorted
  const REGIONS = new Intl.DisplayNames(["en"], { type: "region" }), region = (/** @type {string} */ k) => k === "T1" ? "Tor" : k === "XX" ? "Unknown" : REGIONS.of(k) ?? k;
  const USES = /** @type {Record<string, string>} */ ({ address: "What an address holds", series: "Numbers for a chart", files: "Pictures and code for its pages", payment: "About a payment", explorer: "A page of the Explorer", block: "What is in a block", fees: "Fees and waiting payments", cost: "What holders paid for their coins", price: "The price of a bitcoin", mining: "How mining is going", server: "Whether Bitview is up", pages: "Its other pages", studio: "A page of Studio", api: "Other numbers", agents: "Questions from AI assistants" });
  /** The largest parts of the second, and the rest as one. */
  const parts = (/** @type {Counts} */ { all, top }, /** @type {number} */ most, /** @type {string} */ rest, /** @type {(k: string) => string} */ name) => {
    const some = Object.entries(top).slice(0, most - 1), left = all - some.reduce((t, [, v]) => t + v, 0), part = (/** @type {number} */ v) => v / all * now;
    return [...some.map(([k, v]) => ({ name: name(k), n: part(v) })), ...left ? [{ name: rest, n: part(left) }] : []];
  };
  /**
   * Rows of cubes lying one behind the other, the first one furthest, each with its name and figure above it. The longest is as long as the words are wide, and as thick as leaves the names their room.
   * @param {string} id @param {{ name: string, n: number, to?: string }[]} rows `n`: its cubes, `to`: where its name leads @param {string} time what the figures are counted in, said once
   */
  const lanes = (id, rows, time) => picture($(id), (c, on, tag) => {
    const { from, to } = sides($(id), on.w), counts = rows.map((x) => x.n), step = Math.floor((on.h - 46) / rows.length), most = step - 36;
    const lie = (/** @type {number} */ wide, /** @type {number} */ high) => { const r = room(lying([Math.max(...counts)], wide, high, 0)[0], AISLE); return { wide, high, r, tall: (r[3] - r[1]) * (to - from) / (r[2] - r[0]) }; };
    let set = lie(1, 1);
    for (let next = set; next.tall <= most; next = set.wide > set.high ? lie(set.wide, set.high + 1) : lie(set.wide + 1, set.high)) set = next;
    const p = fit(set.r, { from, to, low: step * rows.length, most }), away = -AISLE.at(1, 0, 0)[1] * p.size, tall = (set.r[3] - set.r[1]) * p.size;
    draw(c, lying(counts, set.wide, set.high, step / away).flat(), p, { ...on, view: AISLE });
    rows.forEach(({ name, n, to }, i) => {
      const words = tag(`${name}  ${n < .5 ? "under 1" : commas(Math.round(n))}${i ? "" : ` ${time}`}`, from, step * (i + 1) - tall - 25);
      if (to) words.replaceChildren(Object.assign(document.createElement("a"), { href: to, textContent: name }), words.textContent?.slice(name.length) ?? "");
    });
  });
  const wants = parts(f.uses, 9, "Everything else", (k) => USES[k] ?? k), small = (/** @type {string} */ s) => s[0].toLowerCase() + s.slice(1);
  say("wanted", `First ${small(wants[0].name)}, then ${small(wants[1].name)}.`);
  lanes("wants", wants, "a second");
  const lands = Object.entries(f.countries).map(([k, n]) => ({ name: k ? region(k) : "Everywhere else", n }));
  say("first", `${lands[0].name} first, then ${lands[1].name}.`);
  lanes("rows", lands, "a second");

  // A page opened many times more often than the next one is told in words, and so is any before it: beside it the others would be too short to compare. These stand for an hour.
  const NAMED = /** @type {Record<string, string>} */ ({ "": "The front page", explorer: "The Explorer", brk: "BRK, the software", dev: "Developers" }), hourly = Object.entries(f.pages.top).map(([k, v]) => ({ name: NAMED[k] ?? k[0].toUpperCase() + k.slice(1).replaceAll("-", " "), n: v / 30 / 24, to: `https://bitview.space/${k ? `${k}/` : ""}` }));
  const cut = hourly.slice(0, 3).findLastIndex((p, i) => p.n > 4 * hourly[i + 1]?.n) + 1, doors = hourly.slice(cut).slice(0, 7), opened = f.pages.all / f.uses.all;
  const pace = (/** @type {number} */ h) => { const [n, time] = h >= 3600 ? [Math.round(h / 3600), "second"] : [Math.round(h / 60), "minute"]; return n > 1 ? `${commas(n)} times a ${time}` : `about once a ${time}`; };
  say("opened", `${opened < .1 ? `Most questions ask for numbers: only ${some(opened)} open a page. ` : ""}${cut ? `${new Intl.ListFormat("en").format(hourly.slice(0, cut).map((p, i) => `${p.name} ${i ? "" : "is opened "}${pace(p.n)}`))}. These are the seven opened most after them` : "These are the seven opened most"}, in an average hour, each with the pages inside it, robots included.`);
  say("door", `${hourly[0].name} first, then ${hourly[1].name.replace(/^The /, "the ")}.`);
  lanes("doors", doors, "an hour");

  // -------------------------------------------------------------- every kind of answer
  const { asked } = f;
  times.then((kinds) => { if (kinds) $("ten").innerHTML = ten(kinds, asked); else say("ten", "The times didn’t load."); });
  $("weeks").innerHTML = weeks(f.origin.weeks, date);
} else {
  say("many", "The count didn’t load"); say("about", "Each cube is a question: what a bitcoin costs, what an address holds, if a payment arrived.");
  for (const id of ["uptime", "ends", "traffic", "clock", "sent", "uses", "pages", "systems", "where", "kinds"]) $(id).remove(); // nothing to show in them
}

// ---------------------------------------------------------------- the second, and in front of it the visitor's own question
// The first screen comes whole when the answer is quick. A slow one is waited for a second, then its cube stands in glass until it is there.
await Promise.race([question, new Promise((done) => setTimeout(done, 1000))]);
const again = picture($("second"), (c, on, tag) => {
  const { from, to } = sides($("second"), on.w), answered = answer() !== null;
  if (f) {
    const now = usual(f), all = second(now, { answered, lost: mine === "down" ? 1 : recent(f) });
    // Fewer questions are a smaller block, though each cube is larger then.
    draw(c, all, fit(room(all), { from, to: from + (to - from) * Math.min(1, .66 + .34 * Math.log10(Math.max(1, now)) / 3), low: on.h - 46, most: on.h - 60 }), on);
  } else { const all = paint(block(1), answered ? "orange" : "glass"); draw(c, all, fit(room(all), { from, to: on.w, low: on.h - 46, most: 150 }), on); }
  tag(!mine || answered ? "This one is your question" : "This one was your question", from, on.h - 38, "0 0", "mine");
}, true);
if (!mine) { say("mine", "Asking it now."); await question; again(); }
await times; await turn;
document.documentElement.removeAttribute("data-drawing");

// Until Bitview has answered it is asked again, every ten seconds while the page is seen, and at once when the browser is back online.
const waited = await question;
while (!answer()) {
  await new Promise((done) => { setTimeout(done, 10000); addEventListener("online", done, { once: true }); });
  if (document.hidden) await new Promise((done) => document.addEventListener("visibilitychange", done, { once: true }));
  const was = mine; mine = await ask(); tell();
  if (mine !== was) { again(); waited(); }
}
