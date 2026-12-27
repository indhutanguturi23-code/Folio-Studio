// Track, class, key idea, example, exercise. Three successive levels per track.
const content = `Quality assurance|Manual testing|A test case specifies a starting condition, actions and an observable expected result. A scenario describes the behaviour under test.|For an empty email field, submit the form and expect a required-field message with no login.|Write positive and negative cases for student registration.
Quality assurance|Boundary value analysis|Boundary testing checks values around the edges of a valid range. Equivalence partitioning groups inputs that should behave alike.|For a one to 180 minute timer, test 0, 1, 2, 179, 180 and 181 minutes.|Design tests for a recommendation threshold strictly below 50 percent.
Quality assurance|Risk-based test strategy|Risk combines the likelihood of failure with its impact. Prioritise workflows where a defect could corrupt many results.|Two simultaneous submissions may double-count one attempt. Verify the final stored count as well as both responses.|Rank duplicate grading, delayed email and a colour mismatch by risk and justify your order.
Automation|Browser automation|A locator identifies a control on the page. An assertion compares observed behaviour with the intended outcome.|Find the Sign in button by role and accessible name. After clicking, wait for the dashboard heading.|Describe a browser test that signs in and verifies the displayed user role.
Automation|Playwright workflows|Auto-waiting lets actions wait for a control to become usable. Retrying assertions handle delayed changes after an action.|After choosing an answer, wait for the saved count to change before reloading. A fixed sleep may fail on slow devices.|Design a refresh test that verifies both selection and remaining time.
Automation|Parallel test architecture|Isolation prevents one test from changing another test's starting state. Independent accounts and fixtures make concurrent runs reproducible.|Two workers sharing one exam account compete for a single attempt. Give each worker its own student and assessment.|Plan setup and cleanup for four simultaneous test workers.
Java|Core Java|A class defines fields and methods. An object is an instance of a class with its own state.|A Student object holds a name and marks. A method can compute a percentage from earned and available points.|Design a Student class with two fields and a pass decision method.
Java|Collections and generics|A List retains order and permits duplicates. A Set stores unique elements while a Map associates keys with values.|A Map from student ID to score allows lookup by ID. Replacing a value updates that student's score.|Choose collections for ordered questions, unique enrolments and topic totals.
Java|Java concurrency|A race condition occurs when timing affects a shared result. Synchronization can protect a compound operation within one process.|Two threads reading the same counter may overwrite one increment. An atomic counter preserves both increments.|Explain why a database constraint is still useful across several servers.
Python|Python essentials|A function groups reusable operations and returns a value. A list stores an ordered collection.|The expression sum(scores) / len(scores) computes the mean for a nonempty list. Empty input needs a separate branch.|Write a function that returns the mean or None for an empty list.
Python|Iterators and generators|An iterator supplies one item at a time. A generator pauses at yield and resumes on the next request.|A generator can read a marks file line by line without building a list of all records.|Sketch a generator that yields only scores below 50.
Python|Asynchronous Python|A coroutine can suspend while waiting for input or output. An event loop can run other ready tasks during the wait.|Concurrent downloads can overlap waiting time. A semaphore bounds how many requests run at once.|Plan a batch downloader with five concurrent requests and individual error reporting.
Data structures|Arrays and stacks|An array supports indexed access. A stack removes the most recently added item first.|An undo history pushes each edit and pops the last edit when Undo is pressed.|Trace the stack after pushing A and B, popping once and pushing C.
Data structures|Trees and graphs|A graph connects vertices through edges. Breadth-first search explores neighbouring vertices before moving to greater distances.|A queue visits courses one prerequisite step away before those two steps away. A visited set prevents repeated processing.|Draw a five-node graph and trace the queue from one starting node.
Data structures|Dynamic programming|Dynamic programming stores solutions to overlapping subproblems. A recurrence relates each state to smaller states.|For stairs climbed one or two at a time, ways(n) equals ways(n-1) plus ways(n-2). Set ways(0) and ways(1) to one.|Build the table through six steps and explain how to keep only two previous values.
Web development|HTML and CSS|Semantic HTML describes page structure. CSS controls spacing, typography and layout.|A label attached to an input provides an accessible name. A grid can switch from two columns to one on narrow screens.|Design a responsive sign-in form with labelled controls.
Web development|JavaScript and React|React components render a view from props and state. State changes schedule an updated render.|A quiz component stores the active question index. A Next button increases the index until the final question.|Design a Previous button that is disabled on the first question.
Web development|React performance|Memoization reuses calculations when inputs remain unchanged. Profiling helps identify which work is expensive.|Filtering thousands of reports on every clock tick wastes work. Separate the timer and cache filtering by search and records.|Describe a before-and-after performance measurement for a large dashboard.
Backend systems|REST APIs|HTTP methods express the intended operation. A response status communicates the outcome.|A GET request can retrieve a course. A successful creation can return status 201 and the new resource identifier.|Specify a request and response for creating a draft assessment.
Backend systems|Spring Boot services|A controller handles incoming requests. A service applies business rules and a repository reads or writes records.|A grading service checks the deadline before saving an attempt. The controller converts the outcome into an HTTP response.|Separate course enrolment responsibilities into three layers.
Backend systems|Distributed systems|Idempotency means repeating an operation has the same intended effect. A durable request identifier helps recognise retries.|A client retries after a timeout. A unique submission key lets the service return the previous receipt without grading twice.|Diagram a retry after a successful database write and a lost response.
Databases|SQL essentials|SELECT chooses output columns and WHERE restricts rows. ORDER BY specifies the output order.|SELECT name FROM students WHERE score < 50 ORDER BY name returns an alphabetical review list.|Write a query listing scores of at least 80 in descending order.
Databases|Joins and aggregation|A left join retains unmatched rows from the left table. GROUP BY creates groups for aggregate functions.|Join courses to attempts and count attempt IDs per course. Counting IDs gives zero for courses without attempts.|Write a report that includes courses with zero submissions.
Databases|PostgreSQL transactions|A transaction commits related changes together or rolls them back. A row lock coordinates competing updates.|A grader locks an attempt, checks its status and saves a score. A second writer waits before checking the updated status.|Trace the sequence when two submissions arrive together.
Data analytics|Spreadsheet analysis|A pivot table groups records and summarises numeric values. Filters narrow the included records.|Place course names in rows and score in values. Select average to compare mean scores by course.|Create a five-row example and check one average manually.
Data analytics|Power BI modelling|A fact table stores observations while dimensions describe them. Relationships let filters flow from dimensions to facts.|One attempt row links to student and course dimensions. A course slicer restricts the visible attempts.|Sketch a star schema for a learning dashboard.
Data analytics|Statistical experiments|Random assignment helps balance confounders across groups. A confidence interval expresses uncertainty in an estimated effect.|Compare two study formats using the same final assessment. A small observed improvement may be compatible with no effect.|Define an outcome, assignment method and stopping rule before comparing two formats.
Artificial intelligence|Machine learning|Supervised learning fits patterns from labelled examples. A held-out test set measures generalisation to unseen data.|Train a classifier on past labelled feedback. Reserve separate messages to estimate prediction quality.|Identify input features and a target label for sorting support tickets.
Artificial intelligence|NLP and text retrieval|TF-IDF weights terms by their frequency in one document and rarity across a collection. Cosine similarity compares vector directions.|A query about queues should favour a passage discussing breadth-first search over unrelated CSS notes.|Compare the top results for two queries and explain a missed synonym.
Artificial intelligence|Generative AI evaluation|Retrieval supplies source passages to a generator. Groundedness measures whether the response is supported by those passages.|A tutor claiming a deadline absent from the course notes makes an unsupported claim. A source reference helps reviewers check it.|Design three supported questions and two questions the tutor should decline.
Cloud and DevOps|Git and GitHub|A commit records a project snapshot. A branch lets changes develop separately from the main line.|A developer creates a feature branch and opens a pull request. Reviewers inspect changes before merging.|Plan a small feature using a branch, review and merge.
Cloud and DevOps|Docker and CI|An image packages application dependencies. A container runs an instance of that image while continuous integration checks changes.|A pipeline installs locked dependencies and runs tests before building an image. A failed test stops the release.|Draw a build pipeline that blocks deployment on failing tests.
Cloud and DevOps|Kubernetes reliability|A deployment manages replicas. Readiness checks determine when a pod is eligible to receive traffic.|During a rolling update, new pods must become ready before all old replicas disappear. A stalled rollout warrants investigation.|Plan how to detect a failed rollout and restore the previous version.
Computer science|Operating systems|A process has its own address space. Threads in a process share memory and can coordinate work.|A web browser can isolate tabs in separate processes. Worker threads can share tasks within one process.|Compare memory sharing and failure isolation for processes and threads.
Computer science|Network protocols|DNS maps hostnames to records. TCP provides ordered delivery of bytes between connected endpoints.|A browser resolves a host before opening a new TCP connection for an HTTP/1.1 request. Reusing a connection avoids repeated setup.|Trace a page request from hostname lookup to response.
Computer science|System design|A cache stores reusable results close to readers. Invalidation removes outdated copies when the source changes.|A dashboard cache reduces repeated aggregation. Releasing new results should invalidate the affected course summary.|Design cache keys and invalidation rules for student and instructor reports.`;
export const catalogue = content.split("\n").map((line, i) => {
  const [track, name, idea, example, task] = line.split("|");
  return {
    id: "path-" + i,
    track,
    name,
    level: ["Beginner", "Intermediate", "Advanced"][i % 3],
    idea,
    example,
    task,
  };
});
export function install(data) {
  for (const { id, track, name, level, idea, example, task } of catalogue) {
    if (data.courses.some((c) => c.id === id)) continue;
    data.courses.push({
      id,
      track,
      name,
      level,
      teacher: "1",
      students: [],
      tests: [],
      materials: [
        {
          id: id + "-lesson",
          topic: name,
          body: idea + "\n" + example + "\nPractice • " + task,
        },
      ],
    });
  }
}
