export function seed(hash, password) {
  const users = ["Admin", "Instructor", "Student", "Meera", "Ravi"].map(
    (name, i) => ({
      id: String(i),
      name,
      email: name.toLowerCase() + "@demo.test",
      role: i < 2 ? name : "Student",
      hash: hash(password),
    }),
  );
  const courses = [
    "Database foundations",
    "Web development",
    "Computer networks",
  ].map((name, i) => ({
    name,
    id: String(i),
    teacher: "1",
    students: i === 2 ? ["3"] : ["2", "3", "4"],
    materials: [],
    tests: [],
  }));
  const readings = [
    [
      "SQL",
      "SELECT retrieves rows from a table. WHERE filters records before aggregation. HAVING filters grouped results. JOIN combines records across related tables. ORDER BY sorts output rows.",
    ],
    [
      "Keys",
      "Primary keys uniquely identify records. Foreign keys reference rows in related tables. Composite keys contain multiple columns. Unique constraints prevent duplicate values.",
    ],
    [
      "HTML",
      "HTML describes the structure of web pages. Anchors create links between documents. Forms collect information from visitors. Headings give sections meaningful titles.",
    ],
    [
      "CSS",
      "CSS controls presentation in the browser. Flexbox arranges items along a single axis. Grid supports two dimensional layouts. Media queries adapt styles to screen sizes.",
    ],
    [
      "DNS",
      "DNS resolves domain names into network addresses. Resolvers query authoritative servers. Caching reduces repeated requests. Records expire after a configured lifetime.",
    ],
  ];
  for (const [i, [topic, body]] of readings.entries())
    courses[Math.floor(i / 2)].materials.push({ topic, body, id: String(i) });
  for (const c of courses.slice(0, 2)) {
    const qs = c.materials.flatMap((m) =>
      m.body
        .split(". ")
        .slice(0, 2)
        .map((s) => {
          let [first, ...rest] = s.split(" ");
          let options = [
            first,
            ...["DELETE", "Padding", "Router", "Index"]
              .filter((x) => x !== first)
              .slice(0, 3),
          ];
          return {
            topic: m.topic,
            text: "____ " + rest.join(" "),
            options,
            correct: 0,
            approved: true,
            level: "Easy",
          };
        }),
    );
    qs.forEach((q, i) => {
      q.options.unshift(...q.options.splice(4 - i));
      q.correct = i;
    });
    c.tests = ["Baseline", "Practice"].map((title, i) => ({
      id: c.id + title,
      title,
      minutes: 10,
      pass: 60,
      questions: structuredClone(qs),
      published: true,
      released: !i,
      attempts: i
        ? []
        : c.students.map((student, j) => ({
            student,
            end: Date.now(),
            done: true,
            answers:
              j === 0 && c.id === "0"
                ? [1, 2, 2, 3]
                : j === 1
                  ? [0, 1, 2, 3]
                  : [0, 1, 3, 3],
          })),
    }));
  }
  return { users, courses };
}
