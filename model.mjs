import { Matrix, SingularValueDecomposition } from "ml-matrix";
// Fit a sentence-level TF-IDF model on each reading, then mask a salient term.
export function generate(source, topic, level) {
  const words = (s) => s.toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) || [];
  const sentences = source
    .split(/[.!?\n]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 18)
    .slice(0, 60);
  const corpus = sentences.map((s) =>
    words(s).filter(
      (w) =>
        !"the and from that this into with for can are has have its their these which when each used using also one than"
          .split(" ")
          .includes(w),
    ),
  );
  const vocab = [...new Set(corpus.flat())];
  if (vocab.length < 5)
    throw Error("Add more explanatory text to this reading.");
  const frequency = new Map(
    vocab.map((w) => [w, corpus.filter((d) => d.includes(w)).length]),
  );
  const weight = (doc, w) =>
    doc.filter((t) => t === w).length *
    (1 + Math.log((1 + corpus.length) / (1 + frequency.get(w))));
  // Learn latent concept vectors from term-by-sentence weights.
  const matrix = new Matrix(
    vocab.map((w) => corpus.map((doc) => weight(doc, w))),
  );
  const svd = new SingularValueDecomposition(matrix, { autoTranspose: true });
  const vectors = svd.leftSingularVectors
    .to2DArray()
    .map((row) =>
      row
        .slice(0, Math.min(8, Math.ceil(corpus.length * 0.65)))
        .map((x, i) => x * svd.diagonal[i]),
    );
  const vector = new Map(vocab.map((w, i) => [w, vectors[i]]));
  function similarity(a, b) {
    const x = vector.get(a),
      y = vector.get(b);
    return (
      x.reduce((sum, n, i) => sum + n * y[i], 0) /
      (Math.hypot(...x) * Math.hypot(...y) || 1)
    );
  }
  const query = words(topic).filter((w) => vector.has(w));
  const rank = corpus
    .map((doc, i) => ({
      i,
      doc,
      score: query.reduce((n, w) => n + weight(doc, w), 0),
    }))
    .sort((a, b) => b.score - a.score);
  let result = [];
  for (const { i, doc } of rank) {
    const importance = (w) =>
      weight(doc, w) +
      Math.min(w.length, 12) * 0.12 +
      (query.includes(w) ? 3 : 0);
    const answer = [...doc].sort((a, b) => importance(b) - importance(a))[0];
    if (!answer) continue;
    const pool = vocab.filter((w) => !doc.includes(w));
    const distance = (w) =>
      Math.abs(w.length - answer.length) / 30 - similarity(w, answer);
    pool.sort((a, b) =>
      level === "Hard"
        ? distance(a) - distance(b)
        : level === "Easy"
          ? distance(b) - distance(a)
          : 0,
    );
    if (pool.length < 3) continue;
    const options = pool.slice(0, 3),
      correct = Math.floor(Math.random() * 4);
    options.splice(correct, 0, answer);
    result.push({
      text:
        "Complete the statement • " +
        sentences[i].replace(new RegExp("\\b" + answer + "\\b", "gi"), "____"),
      options,
      correct,
      topic,
      level,
      approved: false,
    });
    if (result.length === 4) break;
  }
  if (!result.length)
    throw Error("Use several sentences with distinct vocabulary.");
  return result;
}
