import { install } from "./catalogue.mjs";
import { createServer } from "node:http";
import { randomUUID as id, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { seed } from "./seed.mjs";
import { generate } from "./model.mjs";
const env = process.env;
if (
  process.argv.includes("--reset-demo") &&
  (env.DATABASE_URL || env.NODE_ENV === "production")
)
  throw Error("Only available for local embedded demos");
const db = env.DATABASE_URL
  ? new pg.Client({ connectionString: env.DATABASE_URL })
  : new PGlite(env.DATA_DIR || "./data");
if (env.DATABASE_URL) await db.connect();
const query = (sql, args = []) => db.query(sql, args);
const hash = (p, s = id()) => s + ":" + scryptSync(p, s, 32).toString("hex");
await query(
  "CREATE TABLE IF NOT EXISTS classroom (id integer primary key, data jsonb not null)",
);
if (!(await query("select id from classroom")).rows.length) {
  const password = env.DEMO_PASSWORD || id().slice(0, 14);
  if (!env.DEMO_PASSWORD)
    console.log("First run • save this demo password:", password);
  await query("insert into classroom values (1,$1) on conflict do nothing", [
    JSON.stringify(seed(hash, password)),
  ]);
}
if (process.argv.includes("--reset-demo")) {
  const password = id().slice(0, 16);
  await db.transaction(async (tx) => {
    const { data } = (
      await tx.query("select data from classroom where id=1 for update")
    ).rows[0];
    for (const u of data.users)
      if (
        ["admin", "student", "instructor", "ravi", "meera"].some(
          (r) => u.email === r + "@demo.test",
        )
      )
        u.hash = hash(password);
    await tx.query("update classroom set data=$1 where id=1", [
      JSON.stringify(data),
    ]);
  });
  await db.close();
  console.log("New local demo password:", password);
  process.exit(0);
}
const bundle = (
  await build({
    entryPoints: ["app.jsx"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].contents;
const sessions = new Map();
function check(ok, msg = "Access denied") {
  if (!ok) throw Error(msg);
}
function str(x) {
  check(typeof x === "string" && x.trim(), "Required field missing");
  return x.trim();
}
function grade(t, a) {
  const topics = new Map();
  let count = 0;
  t.questions.forEach((q, i) => {
    const row = topics.get(q.topic) || { topic: q.topic, right: 0, total: 0 };
    row.total++;
    if (q.correct === a.answers[i]) {
      count++;
      row.right++;
    }
    topics.set(q.topic, row);
  });
  const score = (100 * count) / t.questions.length;
  return { score, passed: score >= t.pass, topics: [...topics.values()] };
}
function handle(data, b, token, res) {
  install(data);
  const { users, courses } = data;
  const { action, course, test } = b;
  const now = Date.now();
  for (const c of courses)
    for (const t of c.tests)
      for (const a of t.attempts) if (a.end <= now) a.done = true;
  if (action === "register") {
    const email = str(b.email).toLowerCase();
    check(
      /^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(email) &&
        !users.some((x) => x.email === email) &&
        str(b.password).length >= 8,
      "Use a unique email and at least 8 password characters.",
    );
    users.push({
      id: id(),
      name: str(b.name),
      email,
      role: "Student",
      hash: hash(str(b.password)),
    });
  }
  if (action === "login" || action === "register") {
    const u = users.find((x) => x.email === str(b.email).toLowerCase());
    check(
      u &&
        !u.disabled &&
        timingSafeEqual(
          Buffer.from(u.hash),
          Buffer.from(hash(str(b.password), u.hash.split(":")[0])),
        ),
      "Invalid login. Check your email and password, or register first.",
    );
    token = id();
    sessions.set(token, { uid: u.id, until: now + 86400000 });
    res.setHeader(
      "Set-Cookie",
      "sid=" +
        token +
        "; HttpOnly; Path=/; SameSite=Strict" +
        (env.NODE_ENV === "production" ? "; Secure" : ""),
    );
  }
  if (action === "logout") {
    sessions.delete(token);
    return {};
  }
  const session = sessions.get(token);
  const me = users.find((x) => x.id === session?.uid && !x.disabled);
  check(me && session.until > now, "Please sign in");
  const admin = me.role === "Admin",
    teacher = me.role === "Instructor",
    student = me.role === "Student";
  const visible = (c) =>
    admin || (teacher ? c.teacher === me.id : c.students.includes(me.id));
  const c = courses.find((c) => c.id === course && visible(c));
  const t = c?.tests.find((t) => t.id === test);
  const a = t?.attempts.find((a) => a.student === me.id);
  switch (action) {
    case "user": {
      check(admin && ["Student", "Instructor"].includes(b.role));
      const email = str(b.email).toLowerCase();
      check(
        !users.some((u) => u.email === email) && str(b.password).length >= 8,
        "Use a unique email and at least 8 password characters",
      );
      users.push({
        id: id(),
        role: b.role,
        email,
        name: str(b.name),
        hash: hash(str(b.password)),
      });
      break;
    }
    case "toggle": {
      const u = users.find((x) => x.id === b.uid);
      check(admin && u && u !== me);
      u.disabled = !u.disabled;
      for (const [k, v] of sessions) if (v.uid === u.id) sessions.delete(k);
      break;
    }
    case "course": {
      check(
        admin &&
          users.some((u) => u.role === "Instructor" && u.id === b.teacher),
      );
      check(
        Array.isArray(b.students) &&
          b.students.every((s) =>
            users.some((u) => u.id === s && u.role === "Student"),
          ),
      );
      const row = c || { id: id(), materials: [], tests: [] };
      Object.assign(row, {
        name: str(b.name),
        teacher: b.teacher,
        students: b.students,
      });
      if (!c) courses.push(row);
      break;
    }
    case "reading":
      check(teacher && c);
      c.materials.push({ id: id(), topic: str(b.topic), body: str(b.body) });
      break;
    case "remove":
      check(teacher && c);
      c.materials = c.materials.filter((m) => m.id !== b.mid);
      break;
    case "create":
      check(
        c &&
          teacher &&
          Number.isInteger(+b.minutes) &&
          +b.minutes >= 1 &&
          +b.minutes <= 180 &&
          +b.pass >= 0 &&
          +b.pass <= 100,
        "Check duration and pass mark",
      );
      c.tests.push({
        id: id(),
        title: str(b.title),
        minutes: +b.minutes,
        pass: +b.pass,
        questions: [],
        attempts: [],
      });
      break;
    case "manual":
      check(teacher && t && !t.published);
      t.questions.push({
        topic: "",
        text: "",
        options: ["", "", "", ""],
        correct: 0,
        level: "Manual",
        approved: false,
      });
      break;
    case "generate": {
      check(teacher && t && !t.published);
      const m = c.materials.find((x) => x.id === b.mid);
      check(
        m && m.body.length <= 15000,
        "Select a reading under 15,001 characters",
      );
      t.questions.push(...generate(m.body, m.topic, b.level));
      break;
    }
    case "approve": {
      check(
        teacher &&
          t &&
          !t.published &&
          Array.isArray(b.options) &&
          b.options.length === 4 &&
          [0, 1, 2, 3].includes(+b.correct),
      );
      const options = b.options.map(str);
      check(new Set(options).size === 4, "Options must differ");
      check(Number.isInteger(b.index) && t.questions[b.index]);
      t.questions[b.index] = {
        text: str(b.text),
        options,
        correct: +b.correct,
        topic: str(b.topic),
        approved: true,
        level: b.level,
      };
      break;
    }
    case "discard":
      check(teacher && t && !t.published);
      t.questions.splice(b.index, 1);
      break;
    case "publish":
      check(
        teacher &&
          t &&
          !t.published &&
          t.questions.length &&
          t.questions.every((q) => q.approved),
        "Approve every question first",
      );
      t.published = true;
      break;
    case "release":
      check(teacher && t?.published);
      t.released = true;
      t.attempts.forEach((a) => (a.done = true));
      break;
    case "start":
      check(
        student && t?.published && !t.released && !a,
        "Attempt unavailable",
      );
      t.attempts.push({
        student: me.id,
        end: now + t.minutes * 60000,
        answers: [],
      });
      break;
    case "answer":
    case "submit":
      check(student && a && !a.done && !t.released, "Attempt closed");
      if (action === "submit") a.done = true;
      else {
        check(
          Number.isInteger(b.index) &&
            t.questions[b.index] &&
            [0, 1, 2, 3].includes(b.choice),
        );
        a.answers[b.index] = b.choice;
      }
      break;
    case "join": {
      const target = courses.find((x) => x.id === course && x.track);
      check(student && target && !target.students.includes(me.id));
      target.students.push(me.id);
      break;
    }
    case "read": {
      check(student && c && c.materials.some((m) => m.id === b.mid));
      const ids = me.read || [];
      me.read = ids.includes(b.mid)
        ? ids.filter((x) => x !== b.mid)
        : [...ids, b.mid];
      break;
    }
    case "register":
    case "login":
    case "state":
      break;
    default:
      check(false);
  }
  return {
    now,
    catalogue: courses
      .filter((x) => x.track)
      .map(({ id, name, level, track }) => ({ id, name, level, track })),
    me: { name: me.name, role: me.role },
    users: users
      .filter(
        (u) =>
          admin ||
          (teacher &&
            courses.some((c) => visible(c) && c.students.includes(u.id))),
      )
      .map(({ hash, read, ...u }) => u),
    courses: courses.filter(visible).map((c) => {
      if (admin) return { ...c, materials: [], tests: [] };
      return {
        id: c.id,
        name: c.name,
        materials: c.materials.map((m) => ({
          ...m,
          read: me.read?.includes(m.id) || false,
        })),
        tests: c.tests
          .filter((t) => teacher || t.published)
          .map((t) => {
            const attempts = t.attempts
              .filter((a) => teacher || a.student === me.id)
              .map((a) =>
                a.done && (teacher || t.released)
                  ? { ...a, ...grade(t, a) }
                  : a,
              );
            return {
              ...t,
              attempts,
              questions:
                teacher || t.released
                  ? t.questions
                  : attempts.length
                    ? t.questions.map(({ text, options }) => ({
                        text,
                        options,
                      }))
                    : [],
            };
          }),
      };
    }),
  };
}
// Serialize transactions on this connection. FOR UPDATE also protects concurrent database writers.
let pending = Promise.resolve();
async function transaction(...args) {
  await query("begin");
  try {
    const data = (
      await query("select data from classroom where id=1 for update")
    ).rows[0].data;
    const output = handle(data, ...args);
    await query("update classroom set data=$1 where id=1", [
      JSON.stringify(data),
    ]);
    await query("commit");
    return output;
  } catch (e) {
    await query("rollback");
    throw e;
  }
}
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.url !== "/api") {
    const [mime, content] =
      req.url === "/app.js"
        ? ["application/javascript", bundle]
        : req.url === "/style.css"
          ? ["text/css", readFileSync("style.css")]
          : ["text/html", readFileSync("index.html")];
    res.setHeader("Content-Type", mime + "; charset=utf-8");
    return res.end(content);
  }
  res.setHeader("Content-Type", "application/json");
  try {
    check(
      req.method === "POST" &&
        req.headers["content-type"] === "application/json",
    );
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      check(raw.length < 100000, "File too large");
    }
    const b = JSON.parse(raw);
    const work = pending.then(() =>
      transaction(
        b,
        req.headers.cookie?.match(/(?:^|; )sid=([^;]+)/)?.[1],
        res,
      ),
    );
    pending = work.catch(() => {});
    res.end(JSON.stringify(await work));
  } catch (e) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: e.message }));
  }
}).listen(env.PORT || 3000, () =>
  console.log("Ready on port", env.PORT || 3000),
);
