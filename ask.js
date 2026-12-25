// @ts-check
const IN_MS = { ns: 1e-6, us: 1e-3, "µs": 1e-3, ms: 1, s: 1e3 };
/**
 * Asks Bitview something from here and times the answer. The first question only opens the connection, and on loading the page's head has already asked it; the second is timed.
 * @returns {Promise<{ ms: number, own: number | null } | "down" | "none">} how long it took, and how long Bitview itself worked on it, in milliseconds; "down" when it answered that it can't;
 * "none" when nothing came back, which this browser can't tell from a fault on its own side: the network's error pages aren't readable from here
 */
export async function ask() {
  const signal = AbortSignal.timeout(15000), once = () => fetch("https://bitview.space/health", { cache: "no-store", signal });
  const first = /** @type {{ opening?: Promise<Response> }} */ (window).opening ?? once(); delete (/** @type {{ opening?: Promise<Response> }} */ (window).opening);
  try {
    await (await first).arrayBuffer();
    const start = performance.now(), answer = await once(), seen = performance.now() - start;
    await answer.arrayBuffer(); // left unread, it would keep the request open until its time is up
    // The browser's own record of the request: the page is still drawing then, and would hear of the answer late. Mullvad Browser keeps none.
    const ms = /** @type {PerformanceResourceTiming[]} */ (performance.getEntriesByName(answer.url)).findLast((e) => e.startTime >= start)?.duration ?? seen;
    if (!answer.ok) return answer.status >= 500 ? "down" : "none";
    const [, n, unit] = answer.headers.get("x-response-time")?.match(/^([\d.]+)(ns|us|µs|ms|s)$/) ?? [];
    return { ms, own: n ? Number(n) * IN_MS[/** @type {keyof typeof IN_MS} */ (unit)] : null };
  } catch { return "none"; }
}
