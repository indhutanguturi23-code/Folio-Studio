import { Library, Tutor } from "./tutor.jsx";
import { Entry, Insights, Results, Exam } from "./features.jsx";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
const field = (name, placeholder, type = "text", value = "", extra = {}) => (
  <input
    required
    {...{ name, placeholder, type, defaultValue: value, ...extra }}
    aria-label={placeholder}
  />
);
const pct = (n) => Math.round(n * 10) / 10 + "%";
function Clock({ end, refresh }) {
  const [left, set] = state(0);
  useEffect(() => {
    const tick = () => {
      const n = Math.ceil((end - Date.now()) / 1000);
      set(n);
      if (n <= 0) refresh("state");
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [end]);
  return (
    <strong>
      Time remaining • {Math.floor(left / 60)}m {left % 60}s
    </strong>
  );
}
function App() {
  const [dark, theme] = state(localStorage.theme === "night");
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    localStorage.theme = dark ? "night" : "day";
  }, [dark]);
  const [notice, say] = state("");
  useEffect(() => {
    const t = setTimeout(() => say(""), 2400);
    return () => clearTimeout(t);
  }, [notice]);
  const [data, set] = state({}),
    [error, warn] = state(""),
    [course, select] = state(""),
    [tab, open] = state("Overview"),
    [search, find] = state(""),
    [busy, wait] = state(false);
  const { me, users, courses } = data;
  const c = courses?.find((x) => x.id === course) || courses?.[0];
  async function run(action, fields = {}, form) {
    wait(true);
    warn("");
    try {
      const r = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, course: c?.id, ...fields }),
      });
      const d = await r.json();
      if (d.error) {
        if (d.error === "Please sign in") set({});
        else warn(d.error);
        return;
      }
      d.offset = d.now - Date.now();
      set(d);
      if (action === "join") {
        select(fields.course);
        open("Materials");
        find("");
      }
      if (!["login", "logout", "state", "answer", "register"].includes(action))
        say(
          {
            generate: "Questions generated • review before publishing",
            submit: "Submitted successfully",
            release: "Results released",
            publish: "Assessment published",
            start: "Timer started",
          }[action] || "Changes saved",
        );
      if (action !== "course" || !fields.course) form?.reset();
      if (action === "logout") {
        open("Overview");
        select("");
        find("");
      }
    } catch {
      warn("Connection lost. Refresh to check your changes.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run("state");
  }, []);
  const form =
    (action, extra = {}) =>
    async (e) => {
      e.preventDefault();
      const f = e.currentTarget,
        fd = new FormData(f),
        values = Object.fromEntries(fd);
      if (action === "course") values.students = fd.getAll("students");
      if (action === "approve") values.options = fd.getAll("option");
      if (action === "reading" && fd.get("file").size)
        values.body = await fd.get("file").text();
      run(action, { ...extra, ...values }, action === "approve" ? null : f);
    };
  const message = error && (
    <aside role="alert">
      {error} <button onClick={() => warn("")}>Dismiss</button>
    </aside>
  );
  const brand = (
    <h2>
      <b>◩</b> Folio <small>STUDIO</small>
    </h2>
  );
  if (!me) return <Entry {...{ form, busy, message }} />;
  const admin = me.role === "Admin",
    teacher = me.role === "Instructor";
  const match = (s) => s.toLowerCase().includes(search.toLowerCase());
  const name = (id) => users.find((u) => u.id === id)?.name || "Former student";
  const tests = c?.tests || [],
    notes = c?.materials || [];
  const reports = tests.flatMap((t) =>
    t.attempts.filter((a) => a.topics).map((a) => ({ ...a, title: t.title })),
  );
  const topics = new Map();
  for (const r of reports)
    for (const t of r.topics) {
      const v = topics.get(t.topic) || { right: 0, total: 0 };
      v.right += t.right;
      v.total += t.total;
      topics.set(t.topic, v);
    }
  const edit = (x) => (
    <form
      key={x?.id || "new"}
      onSubmit={form("course", { course: x?.id || "" })}
    >
      {field("name", "Course title", "text", x?.name)}
      <label>
        Instructor
        <select name="teacher" defaultValue={x?.teacher}>
          {users
            .filter((u) => u.role === "Instructor")
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </select>
      </label>
      <strong>Enrolled students</strong>
      {users
        .filter((u) => u.role === "Student")
        .map((u) => (
          <label key={u.id}>
            <input
              type="checkbox"
              name="students"
              defaultChecked={x?.students.includes(u.id)}
              value={u.id}
            />{" "}
            {u.name} · {u.email}
          </label>
        ))}
      <button>{x ? "Save changes" : "Add course"}</button>
    </form>
  );
  return (
    <>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      <header>
        <button className="light" onClick={() => theme(!dark)}>
          {dark ? "☀ Light" : "☾ Dark"}
        </button>
        {brand}
        <span>
          {me.name} · {me.role}
        </span>
        <button className="light" onClick={() => run("logout")}>
          Sign out
        </button>
      </header>
      <main>
        {message}
        <fieldset disabled={busy}>
          <section className="hero">
            {!admin && !c && (
              <p style={{ color: "white" }}>
                Browse the Catalogue or ask your admin for a private course.
              </p>
            )}
            <small>{me.role} WORKSPACE</small>
            <h1>
              {admin
                ? "Manage your campus"
                : tab === "Catalogue"
                  ? "Explore learning paths"
                  : c?.name || "No courses assigned"}
            </h1>
            {!admin && c && tab !== "Catalogue" && (
              <select
                aria-label="Course"
                value={c.id}
                onChange={(e) => {
                  select(e.target.value);
                  find("");
                }}
              >
                {courses.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
          </section>
          {admin && (
            <div className="stats">
              {[
                ["Students", users.filter((x) => x.role === "Student").length],
                [
                  "Instructors",
                  users.filter((x) => x.role === "Instructor").length,
                ],
                ["Courses", courses.length],
                [
                  "Enrolments",
                  courses.reduce((n, x) => n + x.students.length, 0),
                ],
              ].map(([label, count]) => (
                <article key={label}>
                  {label}
                  <h2>{count}</h2>
                </article>
              ))}
            </div>
          )}
          <nav>
            {(admin
              ? ["Overview", "Courses"]
              : [
                  "Overview",
                  "Catalogue",
                  "Materials",
                  "AI Tutor",
                  "Assessments",
                  "Reports",
                ]
            ).map((x) => (
              <button
                key={x}
                className={tab === x ? "" : "light"}
                onClick={() => {
                  open(x);
                  find("");
                }}
              >
                {admin && x === "Overview" ? "People" : x}
              </button>
            ))}
            {tab !== "AI Tutor" && (
              <input
                placeholder="Search this view"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            )}
          </nav>
          {!admin && tab === "Catalogue" && (
            <Library
              items={data.catalogue}
              {...{ courses, run, match, student: !teacher }}
              visit={(id) => {
                select(id);
                open("Materials");
                find("");
              }}
            />
          )}
          {!admin && tab === "AI Tutor" && c && (
            <Tutor key={c.id} {...{ notes, topics, go: open }} />
          )}
          {!admin && !c && tab !== "Catalogue" && (
            <button onClick={() => open("Catalogue")}>
              Browse catalogue →
            </button>
          )}

          {admin ? (
            tab === "Overview" ? (
              <div className="grid">
                <article>
                  <h2>Directory · {users.length}</h2>
                  {users
                    .filter((u) => match(u.name + u.role + u.email))
                    .map((u) => (
                      <section key={u.id}>
                        <strong>
                          {u.name} · {u.role}
                        </strong>
                        <p>{u.email}</p>
                        {u.role !== "Admin" && (
                          <button
                            className="light"
                            onClick={() => run("toggle", { uid: u.id })}
                          >
                            {u.disabled ? "Enable" : "Disable"}
                          </button>
                        )}
                      </section>
                    ))}
                </article>
                <form onSubmit={form("user")}>
                  <h2>Add a person</h2>
                  {field("name", "Full name")}
                  {field("email", "Email", "email")}
                  {field("password", "Temporary password", "password")}
                  <select name="role">
                    <option>Student</option>
                    <option>Instructor</option>
                  </select>
                  <button>Create account</button>
                </form>
              </div>
            ) : (
              <div className="grid">
                <article>
                  <h2>Courses</h2>
                  {courses
                    .filter((x) => match(x.name))
                    .map((x) => (
                      <details key={x.id}>
                        <summary>
                          {x.name} · {x.students.length} enrolled
                        </summary>
                        {edit(x)}
                      </details>
                    ))}
                </article>
                <div>
                  <h2>New course</h2>
                  {edit()}
                </div>
              </div>
            )
          ) : (
            c && (
              <>
                {tab === "Overview" && (
                  <>
                    <div className="stats">
                      {[
                        ["Readings", notes.length],
                        ["Assessments", tests.length],
                        ["Graded attempts", reports.length],
                        [
                          "Average score",
                          reports.length
                            ? pct(
                                reports.reduce((n, r) => n + r.score, 0) /
                                  reports.length,
                              )
                            : "—",
                        ],
                      ].map(([k, v]) => (
                        <article key={k}>
                          {k}
                          <h2>{v}</h2>
                        </article>
                      ))}
                    </div>
                    <Insights
                      {...{ reports, tests, notes, teacher }}
                      go={(x) => {
                        open(x);
                        find("");
                      }}
                    />
                    <article>
                      <h2>Topic performance</h2>
                      {!topics.size && (
                        <p>
                          Results will appear here after grading and release.
                        </p>
                      )}
                      {[...topics]
                        .filter(([k]) => match(k))
                        .map(([k, v]) => {
                          const score = (100 * v.right) / v.total;
                          return (
                            <section key={k}>
                              <strong>
                                {k} · {pct(score)}
                              </strong>
                              <progress value={v.right} max={v.total} />
                              {score < 50 && (
                                <div className="hint">
                                  Review {k} before your next assessment. Write
                                  a short example for each missed concept.
                                  <p>
                                    {notes.find((m) => m.topic === k)?.body}
                                  </p>
                                </div>
                              )}
                            </section>
                          );
                        })}
                    </article>
                  </>
                )}
                {tab === "Materials" && (
                  <div className="grid">
                    <div>
                      <h2>Course library</h2>
                      <button
                        onClick={() => {
                          open("AI Tutor");
                          find("");
                        }}
                      >
                        Ask AI Tutor →
                      </button>
                      {notes
                        .filter((m) => match(m.topic + m.body))
                        .map((m) => (
                          <article key={m.id}>
                            <h3>{m.topic}</h3>
                            <p>{m.body}</p>
                            {!teacher && (
                              <button
                                className={m.read ? "light" : ""}
                                onClick={() => run("read", { mid: m.id })}
                              >
                                {m.read ? "✓ Completed · Undo" : "Mark as read"}
                              </button>
                            )}
                            {teacher && (
                              <button
                                className="light"
                                onClick={() =>
                                  confirm("Remove this reading?") &&
                                  run("remove", { mid: m.id })
                                }
                              >
                                Remove
                              </button>
                            )}
                          </article>
                        ))}
                    </div>
                    {teacher && (
                      <form onSubmit={form("reading")}>
                        <h2>Add reading</h2>
                        {field("topic", "Topic")}
                        <textarea
                          placeholder="Paste notes or choose a text file below"
                          name="body"
                        />
                        <input name="file" type="file" accept=".txt,.md" />
                        <button>Upload reading</button>
                      </form>
                    )}
                  </div>
                )}
                {tab === "Reports" && (
                  <Results
                    key={c.id}
                    {...{ reports, teacher, name, match, course: c.name }}
                  />
                )}
                {tab === "Assessments" && (
                  <>
                    {teacher && (
                      <details>
                        <summary>＋ New assessment</summary>
                        <form onSubmit={form("create")}>
                          {field("title", "Title")}
                          <label>
                            Minutes
                            {field("minutes", "Minutes", "number", 10, {
                              min: 1,
                              max: 180,
                            })}
                          </label>
                          <label>
                            Pass mark (%)
                            {field("pass", "Pass mark", "number", 60, {
                              min: 0,
                              max: 100,
                            })}
                          </label>
                          <button>Create draft</button>
                        </form>
                      </details>
                    )}
                    {tests
                      .filter((t) => match(t.title))
                      .map((t) => {
                        const test = t.id,
                          a = t.attempts[0];
                        return (
                          <article key={test}>
                            <small>
                              {t.released
                                ? "Results released"
                                : t.published
                                  ? "Open"
                                  : "Draft"}
                            </small>
                            <h2>{t.title}</h2>
                            <p>
                              {t.minutes} minutes · Pass at {t.pass}%
                            </p>
                            {teacher ? (
                              t.published ? (
                                <>
                                  {t.attempts.length} attempts{" "}
                                  {!t.released && (
                                    <button
                                      onClick={() =>
                                        confirm(
                                          "Close all attempts and release answers?",
                                        ) && run("release", { test })
                                      }
                                    >
                                      Close & release results
                                    </button>
                                  )}
                                </>
                              ) : (
                                <>
                                  <form onSubmit={form("generate", { test })}>
                                    <select required name="mid">
                                      {notes.map((m) => (
                                        <option key={m.id} value={m.id}>
                                          {m.topic}
                                        </option>
                                      ))}
                                    </select>
                                    <select name="level">
                                      <option>Easy</option>
                                      <option>Medium</option>
                                      <option>Hard</option>
                                    </select>
                                    <button disabled={!notes.length}>
                                      Generate AI questions
                                    </button>
                                  </form>
                                  <button
                                    className="light"
                                    onClick={() => run("manual", { test })}
                                  >
                                    ＋ Write a question
                                  </button>
                                  {t.questions.map((q, index) => (
                                    <form
                                      key={JSON.stringify(q) + index}
                                      onSubmit={form("approve", {
                                        test,
                                        index,
                                        level: q.level,
                                      })}
                                    >
                                      <strong>
                                        {q.approved
                                          ? "Approved"
                                          : "Needs review"}{" "}
                                        · {q.level}
                                      </strong>
                                      {field("topic", "Topic", "text", q.topic)}
                                      <textarea
                                        required
                                        name="text"
                                        defaultValue={q.text}
                                      />
                                      {q.options.map((o, i) => (
                                        <label key={i}>
                                          Option {i + 1}
                                          {field("option", "Answer", "text", o)}
                                        </label>
                                      ))}
                                      <label>
                                        Correct option
                                        <select
                                          name="correct"
                                          defaultValue={q.correct}
                                        >
                                          {q.options.map((o, i) => (
                                            <option key={i} value={i}>
                                              {i + 1}
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                      <button>Save & approve</button>
                                      <button
                                        type="button"
                                        className="light"
                                        onClick={() =>
                                          run("discard", { test, index })
                                        }
                                      >
                                        Discard
                                      </button>
                                    </form>
                                  ))}
                                  <button
                                    onClick={() => run("publish", { test })}
                                  >
                                    Publish assessment
                                  </button>
                                </>
                              )
                            ) : t.released ? (
                              <>
                                <strong>{a ? pct(a.score) : "Closed"}</strong>
                                {t.questions.map((q, i) => (
                                  <section key={i}>
                                    {q.text}
                                    <p>
                                      Your choice •{" "}
                                      {q.options[a?.answers[i]] || "Skipped"}
                                    </p>
                                    Correct • {q.options[q.correct]}
                                  </section>
                                ))}
                              </>
                            ) : !a ? (
                              <button onClick={() => run("start", { test })}>
                                Start assessment
                              </button>
                            ) : a.done ? (
                              "Submitted · Awaiting release"
                            ) : (
                              <>
                                <Exam {...{ t, a, run }}>
                                  <Clock
                                    end={a.end - data.offset}
                                    refresh={run}
                                  />
                                </Exam>
                              </>
                            )}
                          </article>
                        );
                      })}
                  </>
                )}
              </>
            )
          )}
        </fieldset>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
