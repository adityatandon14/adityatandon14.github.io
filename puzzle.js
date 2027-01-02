// Every number here comes from docs/simulation.txt and docs/puzzle.txt in github.com/adityatandon14/line-orchestrator.
// waited: minutes a day that cars spend waiting for the station. gain: extra cars a day from one more bay.
const STATIONS = [
  { name: "Assembly", bays: 2, work: 8, waited: 0, gain: [0.1, 0.3] },
  { name: "Alignment", bays: 3, work: 14, waited: 584, gain: [0.4, 1.5] },
  { name: "Validation", bays: 4, work: 20, waited: 487, gain: [1.0, 3.0] },
  { name: "Water test", bays: 2, work: 9, waited: 510, gain: [3.7, 2.5] },
  { name: "Calibration", bays: 4, work: 22, waited: 208, gain: [5.6, 0.7] },
  { name: "Road test", bays: 5, work: 25, waited: 92, gain: [0.6, 0.9] },
  { name: "Inspection", bays: 3, work: 15, waited: 253, gain: [0.6, 1.1] },
  { name: "Dispatch", bays: 2, work: 6, waited: 43, gain: [0.1, 0.1] },
];

const WHY_ONE = {
  Assembly: "Nothing waits for it. More room here only sends cars into the jam faster.",
  Alignment: "It has the longest queue, so it looks like the answer. But its cars aren’t waiting for alignment. They’re waiting for a jam further along to move.",
  Validation: "Same jam, one station later. Keep walking down the line.",
  "Water test": "Close. This is the second best place on the line, but the jam starts one station later.",
  "Road test": "It already keeps up with everything that reaches it.",
  Inspection: "It’s busy, but it isn’t what slows the line down.",
  Dispatch: "Cars leave here faster than they arrive.",
};

const ROUNDS = [
  {
    title: "You can afford one more bay. Where does it go?",
    ask: "Pick a station, then build.",
    best: 4,
    hints: [
      "Don’t ask where cars are waiting. Ask why they can’t move.",
      "Work out how many cars each station can finish in an hour: bays × 60 ÷ minutes. I’ve added it under each one.",
    ],
    result(pick) {
      if (pick === 4) return ["Calibration. You found it.", "Its queue is about a third as long as the one at alignment, but at best it finishes 11 cars an hour, the fewest on the line. When it fills up, the station before it can’t empty, then the one before that. The jam shows up three stations away from its cause."];
      return [`${STATIONS[pick].name} adds ${STATIONS[pick].gain[0].toFixed(1)} cars a day. Calibration adds 5.6.`, `${WHY_ONE[STATIONS[pick].name]} At best, calibration finishes 11 cars an hour, the fewest on the line, so everything behind it backs up.`];
    },
  },
  {
    title: "It worked, so you get money for one more. Same place?",
    ask: "Calibration now has five bays, and 124 cars leave a day. Where does the next one go?",
    best: 2,
    hints: [
      "Fix the slowest step and something else becomes the slowest step.",
      "Three stations now tie for slowest, at 12 cars an hour. Think back to question one: which of the three had the longest queue?",
    ],
    result(pick) {
      const right = "Once calibration is fixed, validation, road test and inspection tie at 12 cars an hour. Arithmetic gets you down to three. To pick between them you have to run the line, and validation won on all ten simulated days.";
      if (pick === 2) return ["Validation. The bottleneck moved, and you followed it.", right];
      if (pick === 4) return ["A second bay at calibration adds 0.7. Validation adds 3.0.", `The fix that just worked is already used up. ${right}`];
      return [`${STATIONS[pick].name} adds ${STATIONS[pick].gain[1].toFixed(1)} cars a day. Validation adds 3.0.`, right];
    },
  },
  {
    title: "The money’s gone. Your boss says: push harder.",
    ask: "You have the five calibration bays. Instead of a car entering the line every 6 minutes, you send one every 5. That’s 20% faster. How many more cars leave each day?",
    options: ["About 25 more", "About 5 more", "Almost none"],
    best: 2,
    hints: ["Where would the extra cars go?"],
    result(pick) {
      return [pick === 2 ? "Almost none. 124.2 cars a day, up from 124.1." : "It’s almost none: 124.2 cars a day, up from 124.1.", "A line moves at the speed of its slowest step. Everything you push in beyond that just waits. Cars, code reviews, approvals at work: it’s the same problem."];
    },
  },
];

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? "" });
const line = $("line"), choices = $("choices"), answer = $("answer"), go = $("go"), hint = $("hint");
let round = 0, pick = null, hintsUsed = 0, done = false, score = 0;

const stations = STATIONS.map((s, i) => {
  const button = make("button", "station"), hours = Math.round(s.waited / 60);
  button.type = "button";
  const queue = make("span", "queue"), bays = make("span", "bays"), facts = make("span", "facts"), gain = make("span", "gain");
  for (let n = 0; n < hours; n++) queue.append(make("span", "car"));
  for (let n = 0; n < s.bays; n++) { const bay = make("span", "bay"); bay.append(make("span", "car")); bays.append(bay); }
  button.append(queue, bays, make("span", "label", s.name), facts, gain);
  button.addEventListener("click", () => choose(i));
  line.append(button);
  return { button, bays, facts, gain, queue, extra: null };
});

function capacity(i) { return Math.round(((STATIONS[i].bays + (round > 0 && i === 4)) * 60) / STATIONS[i].work); }

function describe() {
  stations.forEach(({ button, facts }, i) => {
    const s = STATIONS[i], n = s.bays + (round > 0 && i === 4), showRate = hintsUsed > 1 || round > 0 || done;
    facts.replaceChildren(make("span", "", `${s.work} min a car`), ...(showRate ? [make("span", "rate", `${capacity(i)} an hour`)] : []));
    const waiting = round === 0 ? `, ${Math.round(s.waited / 60)} hours of waiting a day` : "";
    button.setAttribute("aria-label", `${s.name}: ${n} bays, ${[...facts.children].map((f) => f.textContent).join(", ")}${waiting}`);
  });
}

function choose(i) {
  if (done) return;
  pick = i;
  go.disabled = false;
  const buttons = ROUNDS[round].options ? [...choices.children] : stations.map((s) => s.button);
  buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
  if (ROUNDS[round].options) return;
  stations.forEach((s) => { s.extra?.remove(); s.extra = null; });
  stations[i].extra = make("span", "bay new");
  stations[i].bays.append(stations[i].extra);
}

function show() {
  const r = ROUNDS[round];
  pick = null; hintsUsed = 0; done = false;
  $("step").textContent = `Question ${round + 1} of ${ROUNDS.length}`;
  $("puzzle").textContent = r.title;
  $("ask").textContent = r.ask;
  answer.replaceChildren();
  answer.classList.remove("open");
  go.textContent = r.options ? "Lock it in" : "Build it here";
  go.disabled = true;
  hint.hidden = false;
  hint.textContent = "Give me a hint";
  stations.forEach((s) => { s.extra?.remove(); s.extra = null; s.gain.textContent = ""; s.button.disabled = Boolean(r.options); s.button.classList.remove("best"); s.button.setAttribute("aria-pressed", "false"); });
  if (round === 1) { const bay = make("span", "bay built"); bay.append(make("span", "car")); stations[4].bays.append(bay); line.classList.add("quiet"); }
  choices.replaceChildren(...(r.options ?? []).map((text, i) => {
    const b = make("button", "choice", text);
    b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => choose(i));
    return b;
  }));
  describe();
}

function finish() {
  const r = ROUNDS[round], [head, body] = r.result(pick);
  done = true;
  if (pick === r.best) score++;
  describe();
  if (!r.options) stations.forEach((s, i) => { s.gain.textContent = `+${STATIONS[i].gain[round].toFixed(1)}`; s.button.classList.toggle("best", i === r.best); });
  [...choices.children].forEach((b, i) => { b.disabled = true; b.classList.toggle("best", i === r.best); });
  answer.replaceChildren(make("b", "", head), make("span", "", body));
  answer.classList.add("open");
  hint.hidden = true;
  go.textContent = round + 1 < ROUNDS.length ? "Next question" : "How did I do?";
}

function end() {
  const lines = ["The line fooled you three times. That’s why you simulate before you pour concrete.", "One out of three. The queue is a very good liar.", "Two out of three. You were thinking about flow, not queues.", "Three out of three. I’d like to talk to you."];
  $("step").textContent = `You got ${score} of ${ROUNDS.length}`;
  $("puzzle").textContent = lines[score];
  $("ask").textContent = "Two bays in the right places add 8.6 cars a day. One bay at the longest queue, the obvious place, adds 0.4.";
  line.hidden = true;
  choices.replaceChildren();
  hint.hidden = true; go.hidden = true;
  const again = make("button", "go", "Copy a challenge for a friend"), replay = make("button", "hint", "Play again");
  again.type = replay.type = "button";
  again.addEventListener("click", async () => {
    const text = `I got ${score} of 3 on this car factory puzzle. The obvious answer is worth 14 times less than the right one. https://adityatandon14.github.io`;
    try { await navigator.clipboard.writeText(text); again.textContent = "Copied"; } catch { answer.replaceChildren(make("span", "", text)); }
  });
  replay.addEventListener("click", () => location.reload());
  const row = make("div", "act"); row.append(again, replay);
  const more = make("span", "");
  more.append("Now the real version: where is the calibration bay in your own team? ", Object.assign(make("a", "", "Tell me"), { href: "mailto:aditya.tandon.x11@gmail.com?subject=Our%20bottleneck" }), ", or ", Object.assign(make("a", "", "read the code"), { href: "https://github.com/adityatandon14/line-orchestrator" }), ".");
  answer.replaceChildren(more, row);
  answer.classList.add("open");
}

go.addEventListener("click", () => {
  if (!done) return finish();
  if (round + 1 < ROUNDS.length) { round++; show(); $("step").scrollIntoView({ block: "nearest" }); } else end();
});
hint.addEventListener("click", () => {
  const hints = ROUNDS[round].hints;
  if (hintsUsed < hints.length) hintsUsed++;
  answer.replaceChildren(make("span", "", hints[hintsUsed - 1]));
  answer.classList.add("open");
  hint.textContent = "One more hint";
  hint.hidden = hintsUsed === hints.length;
  describe();
});
document.querySelector(".act").hidden = false;
show();
