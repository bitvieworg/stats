// @ts-check
// Every kind of answer, from the file the Status page takes its ten from.
import { every } from "../answers.js";
import { get } from "../read.js";

const all = /** @type {HTMLElement} */ (document.getElementById("all"));
all.innerHTML = await get("endpoints").then(every, (e) => { console.error(e); return "The times didn’t load."; });
