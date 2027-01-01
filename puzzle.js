// The numbers are from docs/simulation.txt in github.com/adityatandon14/line-orchestrator.
// waited: minutes a day that cars spent waiting for the station. gain: extra cars a day from one more bay.
const STATIONS = [
  { name: "Assembly", bays: 2, waited: 0, gain: 0.1, why: "Nothing waits for this one. It’s where cars come from, so more room here only sends them into the jam faster." },
  { name: "Alignment", bays: 3, waited: 584, gain: 0.4, why: "It has the longest queue, so it looks like the answer. But cars pile up here because a station further along is full." },
  { name: "Validation", bays: 4, waited: 487, gain: 1.0, why: "It’s the same jam, one station later. The cause is further along." },
  { name: "Water test", bays: 2, waited: 510, gain: 3.7, why: "Close. It helps on all ten days, but one station helps more." },
  { name: "Calibration", bays: 4, waited: 208, gain: 5.6, why: "That’s the one. Its queue is about a third as long as the one at alignment, but it’s the slowest step. The whole jam backs up from here." },
  { name: "Road test", bays: 5, waited: 92, gain: 0.6, why: "It already keeps up with everything that reaches it." },
  { name: "Inspection", bays: 3, waited: 253, gain: 0.6, why: "It’s busy, but it isn’t what slows the line down." },
  { name: "Dispatch", bays: 2, waited: 43, gain: 0.1, why: "Cars leave here faster than they arrive." },
];

const line = document.getElementById("line");
const answer = document.getElementById("answer");
const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? "" });
let current = null;

for (const s of STATIONS) {
  const button = make("button", "station");
  const hours = Math.round(s.waited / 60);
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-label", `${s.name}: ${s.bays} bays, ${hours} hours of waiting a day`);
  const queue = make("span", "queue"), bays = make("span", "bays"), gain = make("span", "gain");
  for (let i = 0; i < hours; i++) queue.append(make("span", "car"));
  for (let i = 0; i < s.bays; i++) { const bay = make("span", "bay"); bay.append(make("span", "car")); bays.append(bay); }
  button.append(queue, bays, make("span", "label", s.name), gain);
  button.addEventListener("click", () => {
    if (current) { current.button.setAttribute("aria-pressed", "false"); current.extra.remove(); }
    const extra = make("span", "bay new");
    bays.append(extra);
    button.setAttribute("aria-pressed", "true");
    gain.textContent = `+${s.gain.toFixed(1)} a day`;
    answer.replaceChildren(make("b", "", `${s.name} adds ${s.gain.toFixed(1)} cars a day. `), s.why);
    current = { button, extra };
  });
  line.append(button);
}
