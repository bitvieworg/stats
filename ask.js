// @ts-check
const IN_MS = { ns: 1e-6, us: 1e-3, "µs": 1e-3, ms: 1, s: 1e3 };
/**
 * Asks Bitview something from here and times the answer. The first question only opens the connection; the second is timed.
 * @returns {Promise<{ ms: number, own: number | null } | "down" | "none">} how long it took, and how long Bitview itself worked on it, in milliseconds; "down" when it answered that it can't;
 * "none" when nothing came back, which this browser can't tell from a fault on its own side: the network's error pages aren't readable from here
 */
export async function ask() {
  const signal = AbortSignal.timeout(15000), once = () => fetch("https://bitview.space/health", { cache: "no-store", signal });
  try {
    await (await once()).arrayBuffer();
    const start = performance.now(), answer = await once(), ms = performance.now() - start;
    await answer.arrayBuffer(); // left unread, it would keep the request open until its time is up
    if (!answer.ok) return answer.status >= 500 ? "down" : "none";
    const [, n, unit] = answer.headers.get("x-response-time")?.match(/^([\d.]+)(ns|us|µs|ms|s)$/) ?? [];
    return { ms, own: n ? Number(n) * IN_MS[/** @type {keyof typeof IN_MS} */ (unit)] : null };
  } catch { return "none"; }
}
