// @ts-check
// Puts the sums of data/ and the visitor's own answer into the page: the words, and the cubes of each picture.
import { ten, weeks } from "./answers.js";
import { ask } from "./ask.js";
import { block, camera, draw, ground, paint, pave, room, STONE, TRAY } from "./cubes.js";
import { get } from "./read.js";
import { ROW, second, sign, SIGN, TABLE, towers, wait, year as stand } from "./pictures.js";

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
/**
 * Draws in a box, now and whenever its size or the light changes. Every height is of `svh` or `vw`, which Safari's bar doesn't change.
 * @param {HTMLElement} box @param {(c: CanvasRenderingContext2D, on: { dark: boolean, w: number, h: number }, tag: (text: string, x: number, y: number, by?: string, name?: string) => HTMLElement) => void} how
 * @returns {() => void} draws again, when what it shows has changed
 */
function picture(box, how) {
  const canvas = box.appendChild(document.createElement("canvas")); let was = "";
  const now = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dark = night.matches, name = `${w} ${h} ${dark}`;
    if (!w || !h || name === was) return; // no room: a window made a point wide
    was = name;
    const px = Math.min(3, devicePixelRatio), c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    canvas.width = Math.round(w * px); canvas.height = Math.round(h * px); c.scale(px, px);
    box.querySelectorAll(":scope > span").forEach((s) => s.remove());
    how(c, { dark, w, h }, (text, x, y, by = "0 0", name = "") => { const s = document.createElement("span"); s.textContent = text; s.className = name; s.style.cssText = `left:${x}px;top:${y}px;translate:${by}`; box.append(s); return s; });
  };
  drawn.push(now); now();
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
/** The words' two sides, inside a picture that runs from one side of the screen to the other. */
const sides = (/** @type {HTMLElement} */ box, /** @type {number} */ w) => { const from = /** @type {HTMLElement} */ (box.parentElement).getBoundingClientRect().left - box.getBoundingClientRect().left; return { from, to: w - Math.max(Math.min(from, 24), parseFloat(getComputedStyle(box).getPropertyValue("--fade"))) }; };

picture($("sign"), (c, on) => { const all = sign(); draw(c, all, fit(room(all, SIGN), { from: 20, to: on.w - 20, low: on.h - 46, most: on.h - 50 }), { ...on, view: SIGN }); });

/** @typedef {{ all: number, top: Record<string, number> }} Counts the largest counts of a breakdown, and the sum of all of them */
/** @typedef {{ through: string, change: string, perSecond: (number | null)[], uniques: { now: number, yearAgo: number | null }, failed: { day: number | null, month: number | null, days: Record<string, number | null> },
 *   origin: { p50: number | null, p95: number | null, weeks: Record<string, { p50: number, p95: number }> }, uses: Counts, bots: Counts, countries: Counts, asked: string[] }} Page data/page.json, as README describes it */
const [counted, times] = ["page", "endpoints"].map((name) => get(/** @type {"page" | "endpoints"} */ (name)).catch((e) => { console.error(e); return null; }));
/** The count comes every hour. After a day without one the page stops saying "today", and says how far it goes. */
const fresh = (/** @type {Page} */ f) => Date.now() - Date.parse(f.through) < 864e5;
/** Questions in an average second, now. */
const usual = (/** @type {Page} */ f) => /** @type {number} */ (f.perSecond.at(-1));
/** The share that got no answer in the last 24 hours, when it is worth a word; else 0. */
const recent = (/** @type {Page} */ f) => fresh(f) && (f.failed.day ?? 0) > BAD ? f.failed.day ?? 0 : 0;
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
    say("mine", a ? bad ? `But ${some(bad)} failed in 24 hours.` : `It answered you in ${long(a.ms)}.` : offline ? "So this page can’t ask Bitview." : mine === "down" ? "It answered you with an error." : "Bitview didn’t answer you just now.");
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
tell();
if (f) {
  const now = usual(f), ago = f.perSecond[0], n = Math.round(now), days = Object.entries(f.failed.days).map(([date, lost]) => ({ date, lost }));
  // -------------------------------------------------------------- up until now
  const year = days.slice(-ROW * 13), holes = year.filter((d) => d.lost !== null && d.lost > BAD);
  const last = holes[holes.length - 1];
  say("lost", f.failed.month ? `In the last 30 days, ${share(f.failed.month).replace(" ", "\u00a0")} got no answer.` : "In the last 30 days, no failure was recorded.");
  say("holes", holes.length ? `On ${holes.length === 1 ? "one of them" : `${holes.length} of them`} more than 1 question in 1,000 got no answer, and ${holes.length === 1 ? "its stone is" : "those stones are"} missing. ${last.date < f.change ? `All were before ${date(f.change)}, when our own test sites were still counted too. The old records don’t say which site failed.` : `The last was ${date(last.date)}.`}` : "A stone would be missing if more than 1 question in 1,000 had got no answer that day. None is.");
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
    $("read").innerHTML = `<b>${part || `On ${named(i, "long")}`},</b> ${lost === null ? "nothing was counted." : lost ? `${some(lost)} got no answer.` : "no failure was recorded."}`;
    slider.setAttribute("aria-valuetext", (part ? `${label(i)}: ` : "") + $("read").innerText); show();
  };
  picture($("days"), (c, on, tag) => {
    const [wide, deep] = [13 + TRAY, ROW + TRAY], whole = on.w > $("uptime").clientWidth, { from, to } = whole ? { from: 10, to: on.w - 10 } : sides($("days"), on.w);
    const p = fit(room([-TRAY, wide - 1].flatMap((x) => [-TRAY, deep - 1].flatMap((y) => [{ x, y, z: 0 }, { x, y, z: STONE - 1 }])), view), { from, to, low: on.h - 56, most: on.h - 84 });
    const spot = (/** @type {number} */ x, /** @type {number} */ y, z = 0) => { const [r, d] = view.at(x, y, z); return { x: p.ox + r * p.size, y: p.oy + d * p.size }; };
    // The tray's far edge runs up to its corner and down again: names stand above it.
    const [left, top, right] = [spot(-TRAY, deep), spot(wide, deep), spot(wide, -TRAY)], edge = (/** @type {number} */ x) => { const to = x < top.x ? left : right; return top.y + (to.y - top.y) * (x - top.x) / (to.x - top.x); };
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
  say("used", `Bitview gets ${many(now)} question${n <= 1 ? "" : "s"} a second. ${ago === null ? "" : many(now) === many(ago) ? "A year ago it was about the same." : `A year ago it was ${many(ago)}.`}`);
  say("addresses", `On an average day the questions come from about ${rough(f.uniques.now)} internet addresses${f.uniques.yearAgo === null ? "" : `, and a year ago it was about ${rough(f.uniques.yearAgo)}`}. One person can use several, and many people can share one.`);
  picture($("towers"), (c, on, tag) => {
    const { from, to } = sides($("towers"), on.w), all = towers(f.perSecond.filter((x) => x !== null), (on.h - 60) / (to - from)), r = room(all), p = fit(r, { from, to, low: on.h - 40, most: on.h - 50 });
    draw(c, all, p, on);
    const under = p.oy + r[3] * p.size + 10, first = room(all.filter((b) => b.y > Math.max(...all.map((x) => x.y)) - 1));
    if (ago !== null) { line(c, from + 1, p.oy + first[3] * p.size + 8, under - 4); tag(`a year ago: ${many(ago)}`, from, under); }
    tag(`now: ${many(now)}`, p.ox + r[2] * p.size, p.oy + r[3] * p.size + 10, "-100% 0");
  });

  // -------------------------------------------------------------- the second, sorted
  const REGIONS = new Intl.DisplayNames(["en"], { type: "region" }), region = (/** @type {string} */ k) => k === "T1" ? "Tor" : k === "XX" ? "Unknown" : REGIONS.of(k) ?? k;
  const USES = /** @type {Record<string, string>} */ ({ address: "What an address holds", series: "Numbers for a chart", files: "Pictures and code for its pages", payment: "Whether a payment arrived", explorer: "A page of the Explorer", block: "What is in a block", fees: "Fees and waiting payments", cost: "What holders paid for their coins", price: "The price of a bitcoin", mining: "How mining is going", server: "Whether Bitview is up", pages: "Its other pages", studio: "A page of Studio", api: "Other numbers", agents: "Questions from AI assistants" });
  const ROBOTS = /** @type {Record<string, string>} */ ({ "Search Engine Crawler": "Search engines", "AI Crawler": "AI data collectors", "Page Preview": "Link previews in chats", "Search Engine Optimization": "Search ranking tools", "AI Search": "AI search" });
  /** The largest parts of the second, and the rest as one. Requests without a name (no known robot) are left out. */
  const parts = (/** @type {Counts} */ { all, top }, /** @type {number} */ most, /** @type {string} */ rest, /** @type {(k: string) => string} */ name) => {
    const some = Object.entries(top).filter(([k]) => k).slice(0, most - 1), left = all - (top[""] ?? 0) - some.reduce((t, [, v]) => t + v, 0), part = (/** @type {number} */ v) => v / all * now;
    return [...some.map(([k, v]) => ({ name: name(k), n: part(v) })), ...left ? [{ name: rest, n: part(left) }] : []];
  };
  const list = (/** @type {string} */ id, /** @type {{ name: string, n: number }[]} */ rows, time = "second") => {
    const piles = rows.map(({ name, n }) => {
      const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("b"), pile = document.createElement("div"), all = block(Math.round(n));
      a.textContent = name; b.textContent = `${n < .5 ? "under 1" : commas(Math.round(n))} a ${time}`; li.append(pile, a, b); /** @type {HTMLElement} */ ($(id).querySelector("ol")).append(li);
      return { pile, all, r: room(all) };
    }).filter((x) => x.all.length);
    // One size for the whole list, as large as every pile's row allows, clear of the words beside it: the smallest is still seen to be cubes.
    const unit = Math.min(16, ...piles.map(({ pile, r }) => Math.min((pile.clientHeight - 14) / (r[3] - r[1]), 132 / (r[2] - r[0]))));
    for (const { pile, all, r } of piles) picture(pile, (c, on) => draw(c, all, { size: unit, ox: 4 - r[0] * unit, oy: on.h - 8 - r[3] * unit }, on));
  };
  list("uses", parts(f.uses, 9, "Everything else", (k) => USES[k] ?? k));
  // They can be too few for a second to hold any: then it's a minute of them, and a cube is still one question.
  const robots = parts(f.bots, 6, "Other known robots", (k) => ROBOTS[k] ?? k), minute = robots[1].n < 2;
  say("known", `About ${Math.round((1 - (f.bots.top[""] ?? 0) / f.bots.all) * 100)} in 100 questions come from well-known robots.${minute ? " The numbers below are for a whole minute." : ""}`);
  list("who", minute ? robots.map((x) => ({ ...x, n: x.n * 60 })) : robots, minute ? "minute" : "second");
  list("where", parts(f.countries, 8, "Everywhere else", region));

  // -------------------------------------------------------------- every kind of answer
  const { asked } = f;
  times.then((kinds) => { if (kinds) $("ten").innerHTML = ten(kinds, asked); else say("ten", "The times didn’t load."); });
  $("weeks").innerHTML = weeks(f.origin.weeks, date);
} else {
  say("many", "The count didn’t load"); say("about", "Each cube is a question: what a bitcoin costs, what an address holds, if a payment arrived.");
  for (const id of ["uptime", "traffic", "uses", "who", "where", "kinds"]) $(id).remove(); // nothing to show in them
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
});
if (!mine) { say("mine", "Asking it now."); await question; again(); }
await times;
document.documentElement.removeAttribute("data-drawing");

// Until Bitview has answered it is asked again, every ten seconds while the page is seen, and at once when the browser is back online.
const waited = await question;
while (!answer()) {
  await new Promise((done) => { setTimeout(done, 10000); addEventListener("online", done, { once: true }); });
  if (document.hidden) await new Promise((done) => document.addEventListener("visibilitychange", done, { once: true }));
  const was = mine; mine = await ask(); tell();
  if (mine !== was) { again(); waited(); }
}
