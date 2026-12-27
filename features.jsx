import React, { useState as state } from "react";
export function Entry({ form, busy, message }) {
  const [signup, mode] = state(false),
    [email, set] = state(""),
    [show, reveal] = state(false);
  return (
    <main className="login">
      <div className="poster">
        <h2>
          ◩ Folio <small> / STUDIO</small>
        </h2>
        <small>LEARNING STUDIO</small>
        <h1>
          See what you know.
          <br />
          Plan what’s next.
        </h1>
        <p>From course readings to timed quizzes and personalised feedback.</p>
        <div className="art" aria-hidden="true">
          {[24, 42, 33, 60, 48, 78, 100].map((h, i) => (
            <i key={i} style={{ height: h + "%" }} />
          ))}
        </div>
      </div>
      <form key={String(signup)} onSubmit={form(signup ? "register" : "login")}>
        <h2>{signup ? "Create a student account" : "Welcome back"}</h2>
        {message}
        {signup ? (
          <>
            <p>Join public courses in the Catalogue. Private courses require admin enrolment.</p>
            <input name="name" required placeholder="Full name" />
          </>
        ) : (
          <>
            <small>Try a demo account</small>
            <div className="row">
              {["Student", "Instructor", "Admin"].map((r) => (
                <button
                  type="button"
                  key={r}
                  className={
                    email === r.toLowerCase() + "@demo.test" ? "" : "light"
                  }
                  onClick={() => set(r.toLowerCase() + "@demo.test")}
                >
                  {r}
                </button>
              ))}
            </div>
          </>
        )}
        <label>
          Email address
          <input
            type="email"
            name="email"
            value={email}
            onChange={(e) => set(e.target.value)}
            required
            placeholder="you@example.com"
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type={show ? "text" : "password"}
            required
            minLength={signup ? 8 : 1}
            placeholder={
              signup ? "At least 8 characters" : "Enter account password"
            }
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => reveal(e.target.checked)}
          />{" "}
          Show password
        </label>
        <button disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in →"}
        </button>
        <button
          type="button"
          className="light"
          onClick={() => {
            mode(!signup);
            set("");
            reveal(false);
          }}
        >
          {signup ? "Back to sign in" : "New student? Register"}
        </button>
        {!signup && (
          <details>
            <summary>Need help signing in?</summary>
            <p>
              Demo users need the password printed on the first server start.
              Local owners can stop the server and run npm run reset-demo in the
              project folder. For hosted accounts, contact the administrator.
            </p>
          </details>
        )}
      </form>
    </main>
  );
}
export function Insights({ reports, tests, notes, teacher, go }) {
  const pass = reports.filter((r) => r.passed).length;
  const percent = reports.length
    ? Math.round((pass * 100) / reports.length)
    : 0;
  const todo = tests.filter((t) =>
    teacher
      ? !t.published || !t.released
      : t.published && !t.released && !t.attempts[0]?.done,
  );
  const read = notes.filter((n) => n.read).length;
  return (
    <div className="grid">
      <article>
        <small>Performance</small>
        <h2>Pass rate</h2>
        <div className="row">
          <div className="ring" style={{ "--score": percent + "%" }}>
            <b>{reports.length ? percent + "%" : "—"}</b>
          </div>
          <div>
            <strong>{pass} passed</strong>
            <p>{reports.length - pass} below pass mark</p>
            <button className="light" onClick={() => go("Reports")}>
              View reports →
            </button>
          </div>
        </div>
      </article>
      <article>
        <small>{teacher ? "Teaching plan" : "Study plan"}</small>
        <h2>
          {todo.length} {teacher ? "draft or open" : "available"} assessments
        </h2>
        {todo.slice(0, 3).map((t) => (
          <p key={t.id}>
            {t.title} ·{" "}
            {teacher
              ? t.published
                ? "Open"
                : "Draft"
              : t.attempts.length
                ? "In progress"
                : t.minutes + " min"}
          </p>
        ))}
        <button onClick={() => go("Assessments")}>
          {teacher ? "Manage tests" : "View tests"} →
        </button>
        {!teacher && (
          <>
            <p>
              {read} of {notes.length} readings completed
            </p>
            <progress value={read} max={notes.length || 1} />
            <button className="light" onClick={() => go("Materials")}>
              Study materials
            </button>
          </>
        )}
      </article>
    </div>
  );
}
export function Results({ reports, teacher, name, match, course }) {
  const [filter, pick] = state("All"),
    [order, sort] = state("Highest");
  const rows = reports
    .filter(
      (r) =>
        (filter === "All" || r.passed === (filter === "Passed")) &&
        match(
          [
            r.title,
            teacher ? name(r.student) : "Me",
            r.passed ? "Pass" : "Fail",
            ...r.topics.map((x) => x.topic),
          ].join(" "),
        ),
    )
    .sort((a, b) => (a.score - b.score) * (order === "Highest" ? -1 : 1));
  function download() {
    const csv = [
      [
        "Course",
        "Student",
        "Assessment",
        "Score %",
        "Status",
        "Topic",
        "Correct",
        "Total",
      ],
      ...rows.flatMap((r) =>
        r.topics.map((t) => [
          course,
          teacher ? name(r.student) : "Me",
          r.title,
          r.score.toFixed(2),
          r.passed ? "Pass" : "Fail",
          t.topic,
          t.right,
          t.total,
        ]),
      ),
    ]
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x)
                .replace(/^([\s]*[=+@-])/, "'$1")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv" }),
    );
    link.download = "Folio-results.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <article>
      <h2>Assessment results · {rows.length}</h2>
      <div className="row">
        <select
          aria-label="Result"
          value={filter}
          onChange={(e) => pick(e.target.value)}
        >
          <option>All</option>
          <option>Passed</option>
          <option>Failed</option>
        </select>
        <select aria-label="Sort scores" onChange={(e) => sort(e.target.value)}>
          <option>Highest</option>
          <option>Lowest</option>
        </select>
        <button disabled={!rows.length} onClick={download}>
          Export CSV
        </button>
        <button className="light" onClick={() => print()}>
          Print / PDF
        </button>
      </div>
      {!rows.length && <p>No matching graded attempts.</p>}
      {rows.map((r, i) => (
        <section key={i}>
          <strong>
            {teacher ? name(r.student) + " · " : ""}
            {r.title} · {+r.score.toFixed(2)}% · {r.passed ? "Pass" : "Fail"}
          </strong>
          <progress value={r.score} max="100" />
          {r.topics.map((t) => (
            <p key={t.topic}>
              {t.topic} · {t.right}/{t.total}{" "}
              {t.right * 2 < t.total ? " · Review recommended" : ""}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
export function Exam({ t, a, run, children }) {
  const [index, jump] = state(0),
    [flags, mark] = state([]),
    [review, summary] = state(false);
  const q = t.questions[index],
    n = t.questions.length,
    done = a.answers.filter(Number.isInteger).length;
  return (
    <div className="exam">
      <div className="row">
        {children}
        <span>
          {done}/{n} saved · {flags.length} flagged
        </span>
      </div>
      <progress value={done} max={n} />
      <div className="row">
        {t.questions.map((_, i) => (
          <button
            key={i}
            aria-current={index === i}
            className={Number.isInteger(a.answers[i]) ? "" : "light"}
            onClick={() => {
              jump(i);
              summary(false);
            }}
          >
            {i + 1}
            {flags.includes(i) ? " ⚑" : ""}
          </button>
        ))}
      </div>
      {review ? (
        <section>
          <h3>Review submission</h3>
          <p>
            {n - done} unanswered · {flags.length} flagged. Select a question
            above to return. Submission is final.
          </p>
          <button onClick={() => run("submit", { test: t.id })}>
            Confirm submission
          </button>
        </section>
      ) : (
        <section>
          <h3>
            {index + 1}. {q.text}
          </h3>
          {q.options.map((o, choice) => (
            <label className="answer" key={choice}>
              <input
                type="radio"
                checked={a.answers[index] === choice}
                onChange={() => run("answer", { test: t.id, index, choice })}
              />{" "}
              {o}
            </label>
          ))}
          <div className="row">
            <button
              disabled={!index}
              className="light"
              onClick={() => jump(index - 1)}
            >
              Previous
            </button>
            <button
              className="light"
              onClick={() =>
                mark(
                  flags.includes(index)
                    ? flags.filter((x) => x !== index)
                    : [...flags, index],
                )
              }
            >
              {flags.includes(index) ? "Unflag" : "⚑ Flag"}
            </button>
            {index < n - 1 && (
              <button onClick={() => jump(index + 1)}>Next →</button>
            )}
            <button onClick={() => summary(true)}>Review & submit</button>
          </div>
        </section>
      )}
    </div>
  );
}
