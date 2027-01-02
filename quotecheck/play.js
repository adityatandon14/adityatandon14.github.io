import { loadPyodide } from "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs";

const TRICKS = {
  "Change the number": "a member must report a claim within 60 days of returning home",
  "Lose the “not”": "The insurer shall refuse a claim only because it was reported late",
  "Hide it behind “...”": "the insurer shall ... refuse a claim only because it was reported late",
  "Swap who pays": "The first $150 of each claim is paid by the insurer",
};
const $ = (id) => document.getElementById(id);
const quote = $("quote"), source = $("source"), tried = new Set();
let judge = null, timer, caught = 0, original = "";

function verdict(el, tone, head, body) {
  el.parentElement.className = tone;
  el.replaceChildren(Object.assign(document.createElement("b"), { textContent: head }), body);
}

function run() {
  if (!judge) return;
  const text = quote.value.trim();
  $("next").replaceChildren();
  if (!text) { verdict($("fuzzy"), "", "Waiting", "Type a quote."); verdict($("mine"), "", "Waiting", "Type a quote."); return; }
  const r = JSON.parse(judge(text, source.value));
  const exact = r.exact, fooled = r.fuzzy >= 90;
  verdict($("fuzzy"), fooled ? (exact ? "good" : "bad") : "good", fooled ? "Believes it" : "Rejects it", `${Math.floor(r.fuzzy)}% alike. It accepts 90% and up.`);
  const why = r.differences.map((d) => d.replace(/^(number|negative|words|note|\w+): /, "").replace(/^./, (c) => c.toUpperCase())).join(". ") || (r.ok ? "Every word is in the document." : "These words aren’t in the document.");
  verdict($("mine"), "good", r.ok ? (r.differences.length ? "It’s there, with a warning" : "Believes it") : "Caught it", why);
  if (!r.ok && !tried.has(text)) { tried.add(text); caught++; }
  $("tally").textContent = caught ? `Thrown out so far: ${caught}` : "";
  if (r.ok && !exact && !r.differences.length) {
    const body = `The document says:\n\n> ${source.value.trim().slice(0, 1500).replaceAll("\n", "\n> ")}\n\nThis quote got through:\n\n> ${text}\n\nWhy it's false:\n`;
    const a = Object.assign(document.createElement("a"), { textContent: "Show me how you did it", href: `https://github.com/adityatandon14/quotecheck/issues/new?title=${encodeURIComponent("This one got through")}&body=${encodeURIComponent(body)}` });
    $("next").append("Does that mean something the document doesn’t say? Then you’ve beaten it. ", a, ".");
  }
}
const soon = () => { clearTimeout(timer); timer = setTimeout(run, 450); };

for (const [name, text] of Object.entries(TRICKS)) {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "choice", textContent: name });
  b.addEventListener("click", () => { if (source.value !== original) source.value = original; quote.value = text; run(); });
  $("tricks").append(b);
}
quote.addEventListener("input", soon);
source.addEventListener("input", soon);

try {
  const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.text(); };
  const names = ["__init__", "check", "source", "words"];
  const [py, policy, fuzzy, ...files] = await Promise.all([loadPyodide(), get("policy.txt"), get("fuzzy.py"), ...names.map((n) => get(`py/${n}.py`))]);
  original = policy.split("\n").slice(2).join("\n").trim().split(/\n\s*\n/).map((x) => x.replace(/\s+/g, " ")).join("\n\n");
  source.value ||= original;
  py.FS.mkdirTree("/home/pyodide/quotecheck");
  names.forEach((n, i) => py.FS.writeFile(`/home/pyodide/quotecheck/${n}.py`, files[i]));
  py.FS.writeFile("/home/pyodide/fuzzy.py", fuzzy);
  judge = py.runPython(`
import json, sys
sys.path.insert(0, "/home/pyodide")
from functools import lru_cache
from quotecheck import Source, check
from fuzzy import score, flat

read = lru_cache(maxsize=4)(Source)

def judge(quote, document):
    r = check(quote, read(document))
    return json.dumps({"ok": r.ok, "verdict": r.verdict, "differences": r.differences, "fuzzy": score(quote, document), "exact": flat(quote).strip(".") in flat(document)})
judge
`);
  run();
} catch (e) {
  console.error(e);
  verdict($("fuzzy"), "", "Couldn’t start", "");
  verdict($("mine"), "", "Couldn’t start", "This browser or network blocked the Python download. The GitHub version runs without it.");
}
