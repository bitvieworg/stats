// @ts-check
/** A file of data/, as pull.py writes it. @param {"page" | "endpoints"} name */
export async function get(name) {
  const answer = await fetch(new URL(`data/${name}.json`, import.meta.url));
  if (!answer.ok) throw new Error(`data/${name}.json: HTTP ${answer.status}`);
  return answer.json();
}
