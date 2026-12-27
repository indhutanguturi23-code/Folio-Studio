import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const child = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    DATABASE_URL: "",
    DATA_DIR: "memory://",
    DEMO_PASSWORD: "test-only",
    PORT: 3967,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((resolve, reject) => {
    child.stdout.on("data", (x) => {
      if (String(x).includes("Ready")) resolve();
    });
    child.on("exit", () => reject(Error("Startup failed")));
  });
  const cookies = {};
  async function call(role, action, fields = {}, bad = false) {
    const r = await fetch("http://127.0.0.1:3967/api", {
      method: "POST",
      headers: {
        cookie: cookies[role] || "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ course: "0", action, ...fields }),
    });
    if (r.headers.has("set-cookie"))
      cookies[role] = r.headers.get("set-cookie").split(";")[0];
    const d = await r.json();
    assert.equal(r.ok, !bad, action + " " + d.error);
    return d;
  }
  for (const role of ["admin", "student", "instructor"]) {
    const d = await call(role, "login", {
      email: role + "@demo.test",
      password: "test-only",
    });
    if (role === "student") {
      assert.equal(d.courses.length, 2);
      assert.equal(d.courses[0].tests[0].attempts[0].topics[0].right, 0);
    }
  }
  const s = (...a) => call("student", ...a),
    i = (...a) => call("instructor", ...a);
  await s("create", { title: "fake", minutes: 2, pass: 50 }, true);
  await s("start", { course: "2", test: "x" }, true);
  const catalogue = (await s("state")).catalogue;
  assert.equal(catalogue.length, 36);
  assert.equal(catalogue.filter((x) => x.level === "Advanced").length, 12);
  assert(!catalogue[0].materials);
  await s("join", { course: "2" }, true);
  await i("join", { course: "path-2" }, true);
  await s("join", { course: "path-2" });
  await s("join", { course: "path-2" }, true);
  assert(
    (await s("state")).courses.find((c) => c.id === "path-2").materials.length,
  );
  console.log("PASS • catalogue, enrolment and private course restrictions");
  const last = (d) => d.courses[0].tests.at(-1);
  const test = last(
    await i("create", { title: "Test", minutes: 1, pass: 60 }),
  ).id;
  const qs = last(
    await i("generate", { test, mid: "0", level: "Hard" }),
  ).questions;
  assert(qs.length > 0);
  await i("publish", { test }, true);
  for (const [index, q] of qs.entries())
    await i("approve", { test, index, ...q });
  await i("publish", { test });
  const started = last(await s("start", { test }));
  assert(!("correct" in started.questions[0]));
  assert.equal(last(await s("state")).attempts[0].end, started.attempts[0].end);
  for (const [index, q] of qs.entries())
    await s("answer", { test, index, choice: q.correct });
  const result = last(await s("submit", { test }));
  assert(!result.attempts[0].topics);
  await s("submit", { test }, true);
  await i("release", { test });
  assert.equal(last(await s("state")).attempts[0].score, 100);
  console.log(
    "PASS • roles, course visibility, approval, timer persistence, answer privacy, duplicate rejection, grading and release",
  );
} finally {
  child.kill();
}
