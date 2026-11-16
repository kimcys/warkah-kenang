import { kindInfo } from "../../shared/event-kinds.ts";
// "Guess the couple": the couple writes questions on their dashboard, one per line:
//   Di mana kami berjumpa? | Kolej | Pejabat* | Kenduri
// (the * marks the right answer). Stored in settings/main.quiz; the bundled demo can carry `quiz` in events/<slug>.json.

/** Text -> [{ q, options, answer }]. Lines without a question, two options or one * are skipped. */
export function parseQuiz(text) {
  const out = [];
  for (const line of String(text || "").split("\n")) {
    const [q, ...raw] = line.split("|").map((s) => s.trim());
    if (!q || raw.length < 2 || raw.length > 4) continue;
    const answer = raw.findIndex((o) => o.endsWith("*"));
    if (answer < 0 || raw.filter((o) => o.endsWith("*")).length !== 1) continue;
    const options = raw.map((o) => o.replace(/\*$/, "").trim());
    if (options.some((o) => !o)) continue;
    out.push({ q: q.slice(0, 140), options: options.map((o) => o.slice(0, 60)), answer });
  }
  return out.slice(0, 10);
}

export const quizToText = (quiz = []) => quiz.map((x) => [x.q, ...x.options.map((o, i) => (i === x.answer ? `${o}*` : o))].join(" | ")).join("\n");

/** The questions for an event: the couple's own, else the ones bundled with the event file. */
// The couple quiz is about a couple, so only a wedding offers it (shared/event-kinds.ts); every other kind has none.
export const quizFor = (event, settings) => (!kindInfo(event?.kind).quiz ? [] : settings?.quiz?.length ? settings.quiz : event.quiz || []);
