import React, { useState as state } from "react";
import { generate } from "./model.mjs";
export function Library({ items, courses, match, visit, run, student }) {
  const [track, setTrack] = state("All tracks"),
    [level, setLevel] = state("All levels");
  const rows = items.filter(
    (x) =>
      (track === "All tracks" || x.track === track) &&
      (level === "All levels" || x.level === level) &&
      match(x.name + " " + x.track + " " + x.level),
  );
  return (
    <>
      <div className="row">
        <select aria-label="Track" onChange={(e) => setTrack(e.target.value)}>
          {["All tracks", ...new Set(items.map((x) => x.track))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="Level" onChange={(e) => setLevel(e.target.value)}>
          {["All levels", "Beginner", "Intermediate", "Advanced"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <strong>{rows.length} short courses</strong>
      </div>
      <div className="shelf">
        {rows.map((x) => {
          const current = courses.find((c) => c.id === x.id);
          return (
            <article className={"tile " + x.level} key={x.id}>
              <small>{x.track}</small>
              <h2>{x.name}</h2>
              <p>
                {x.level}{" "}
                {current?.materials.length &&
                current.materials.every((m) => m.read)
                  ? " · ✓ Read"
                  : ""}
              </p>
              {current ? (
                <button onClick={() => visit(x.id)}>Open lesson →</button>
              ) : student ? (
                <button onClick={() => run("join", { course: x.id })}>
                  Enrol & study
                </button>
              ) : (
                <span>Assigned to another instructor</span>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
const words = (s) =>
  (s.toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter(
      (w) =>
        w.length > 1 &&
        !"what is the in how can explain this that of about an for and are does do to me why from it"
          .split(" ")
          .includes(w),
    )
    .map((w) => w.replace(/s$/, ""));
// Rank source passages by cosine similarity using a local TF-IDF vocabulary.
export function lookup(notes, query) {
  const docs = notes.flatMap((m) =>
    m.body
      .split(/\n|(?<=[.!?])\s+/)
      .filter(Boolean)
      .map((text) => ({ text, source: m.topic, tokens: words(text) })),
  );
  const df = new Map();
  for (const d of docs)
    for (const w of new Set(d.tokens)) df.set(w, (df.get(w) || 0) + 1);
  function vector(tokens) {
    const v = new Map();
    for (const w of tokens)
      v.set(
        w,
        (v.get(w) || 0) +
          1 +
          Math.log((1 + docs.length) / (1 + (df.get(w) || 0))),
      );
    const norm = Math.sqrt([...v.values()].reduce((a, b) => a + b * b, 0)) || 1;
    return new Map([...v].map(([w, n]) => [w, n / norm]));
  }
  const q = vector(words(query));
  for (const d of docs) {
    const v = vector(d.tokens);
    d.score = [...q].reduce((n, [w, x]) => n + x * (v.get(w) || 0), 0);
  }
  const best = docs
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  if (!best.length)
    return notes
      .filter((m) => words(m.topic).some((w) => q.has(w)))
      .slice(0, 1)
      .map((m) => m.body + "\nSource • " + m.topic)
      .join("");
  return best.map((d) => d.text + "\nSource • " + d.source).join("\n\n");
}
export function Tutor({ notes, topics, go }) {
  const [log, chat] = state([]),
    [input, type] = state(""),
    [quiz, start] = state([]),
    [answers, save] = state([]),
    [mid, choose] = state(notes[0]?.id);
  const reading = notes.find((m) => m.id === mid) || notes[0];
  if (!reading) return <article>Add a course reading first.</article>;
  function ask(text, kind) {
    const weak = [...topics]
      .filter(([, v]) => v.right * 2 < v.total)
      .map(([k]) => k);
    let reply =
      kind === "plan"
        ? (weak.length
            ? "Review first • " + weak.join(", ")
            : "Start with " + (notes.find((m) => !m.read) || reading).topic) +
          ".\n1. Read the lesson and summarise it in your own words.\n2. Try the practice questions without notes.\n3. Explain each missed answer and retry."
        : kind === "summary"
          ? reading.body
              .split(/(?<=[.!?])\s+/)
              .slice(0, 3)
              .join("\n") +
            "\nSource • " +
            reading.topic
          : lookup(notes, text);
    chat(
      [
        {
          text,
          reply:
            reply ||
            "I couldn't find that in this course. Try a term from " +
              reading.topic +
              " or switch courses.",
        },
        ...log,
      ].slice(0, 8),
    );
    type("");
  }
  function practice() {
    try {
      const qs = generate(
        reading.body.split("Practice •")[0].slice(0, 15000),
        reading.topic,
        "Medium",
      );
      start(qs);
      save([]);
    } catch {
      chat([
        {
          text: "Practice",
          reply:
            "This reading needs more distinct terms. Choose a longer reading.",
        },
        ...log,
      ]);
    }
  }
  return (
    <div className="grid">
      <article>
        <small>AI study assistant · Local NLP</small>
        <h2>Ask your course</h2>
        <p>
          Find matching passages in your readings. I only use this course’s
          notes. Chat clears when you leave.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) ask(input);
          }}
        >
          <input
            required
            placeholder={"Ask about " + reading.topic}
            value={input}
            onChange={(e) => type(e.target.value)}
          />
          <button>Ask tutor →</button>
        </form>
        <div className="row">
          <button
            className="light"
            onClick={() => ask("Key points", "summary")}
          >
            Key points
          </button>
          <button
            className="light"
            onClick={() => ask("My study plan", "plan")}
          >
            My study plan
          </button>
          <button className="light" onClick={() => chat([])}>
            Clear
          </button>
        </div>
        <div aria-live="polite">
          {log.map((l, i) => (
            <section key={i}>
              <strong>{l.text}</strong>
              <p>{l.reply}</p>
            </section>
          ))}
        </div>
      </article>
      <article>
        <small>Independent practice</small>
        <h2>Quiz yourself</h2>
        <p>
          Choose a reading for key points and ungraded AI practice. Check
          generated items against the lesson.
        </p>
        <select
          aria-label="Study reading"
          value={reading.id}
          onChange={(e) => {
            choose(e.target.value);
            start([]);
            save([]);
          }}
        >
          {notes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.topic}
            </option>
          ))}
        </select>
        <div className="row">
          <button onClick={practice}>
            {quiz.length ? "Try again" : "Generate practice"}
          </button>
          <button className="light" onClick={() => go("Materials")}>
            Read lesson
          </button>
        </div>
        {quiz.length > 0 && (
          <>
            <strong>
              {quiz.filter((q, i) => answers[i] === q.correct).length}/
              {quiz.length} correct
            </strong>
            {quiz.map((q, i) => (
              <section key={i}>
                <h3>{q.text}</h3>
                {q.options.map((o, j) => (
                  <button
                    className={answers[i] === j ? "" : "light"}
                    disabled={answers[i] != null}
                    key={j}
                    onClick={() => {
                      const a = answers.slice();
                      a[i] = j;
                      save(a);
                    }}
                  >
                    {o}
                  </button>
                ))}
                {answers[i] != null && (
                  <p>
                    {answers[i] === q.correct
                      ? "✓ Correct"
                      : "Review • " + q.options[q.correct]}
                  </p>
                )}
              </section>
            ))}
          </>
        )}
      </article>
    </div>
  );
}
