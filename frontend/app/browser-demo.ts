import model from "../../ml/model.json";
import metadata from "../../ml/evaluation.json";
const storage = "oncolens.wdbc.v1";
function score({ values }: { values: number[] }) {
  const start = performance.now();
  const index = model.examples.findIndex(
    (row) =>
      values.length === row.length && row.every((x, i) => x === values[i]),
  );
  if (index < 0) throw Error("Only public examples are supported.");
  const { mean, weights, bias, threshold } = model;
  const parts = values.map((v, i) => (v - mean[i]) * weights[i]);
  const p = 1 / (1 + Math.exp(-parts.reduce((a, b) => a + b, bias)));
  if (Math.abs(p - model.expected[index]) > 1e-10)
    throw Error("Model version mismatch");
  return {
    values,
    parts,
    mean,
    p,
    threshold,
    base: bias,
    sample: index + 1,
    id: crypto.randomUUID(),
    created: new Date().toISOString(),
    version: metadata.version,
    label: p >= threshold ? "Malignant" : "Benign",
    ms: performance.now() - start,
  };
}
type State = {
  rows: ReturnType<typeof score>[];
  events: { created: string; action: string }[];
  expires: number;
};
export function local(path: string, method: string, body: unknown) {
  let state: State = JSON.parse(sessionStorage.getItem(storage) || "null");
  if (!state || state.expires < Date.now()) {
    state = { rows: [], events: [], expires: Date.now() + 28800000 };
    sessionStorage.setItem(storage, JSON.stringify(state));
  }
  if (path === "session") {
    if (method === "DELETE") sessionStorage.removeItem(storage);
    return {};
  }
  if (path === "examples") return model.examples;
  if (path === "cases") return state.rows;
  if (path === "usage")
    return { events: state.events, workspace: "Local browser tab" };
  const remove = path.startsWith("cases/");
  if (!remove && path !== "predict" && path !== "predict/batch")
    throw Error("Requires the self-hosted API");
  const added = remove ? [] : (Array.isArray(body) ? body : [body]).map(score);
  state.rows = remove
    ? state.rows.filter((r) => r.id !== path.slice(6))
    : [...added, ...state.rows].slice(0, 500);
  state.events.unshift({
    created: new Date().toISOString(),
    action: remove ? "Deleted case" : "Analyzed " + added.length + " sample(s)",
  });
  state.events.length = Math.min(100, state.events.length);
  sessionStorage.setItem(storage, JSON.stringify(state));
  return path === "predict" ? added[0] : added;
}
export async function report(id: string) {
  const r = (local("cases", "GET", null) as State["rows"]).find(
    (row) => row.id === id,
  );
  if (!r) {
    alert("This case has expired.");
    return;
  }
  const { PDFDocument, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create(),
    page = pdf.addPage([595, 842]);
  page.drawRectangle({
    x: 0,
    y: 740,
    width: 595,
    height: 102,
    color: rgb(0.04, 0.08, 0.1),
  });
  page.drawText("OncoLens AI   /   Research report", {
    x: 36,
    y: 780,
    size: 24,
    color: rgb(0.72, 1, 0.36),
  });
  const line = (s: string, y: number, size = 11, x = 36) =>
    page.drawText(s, { x, y, size });
  line("Sample " + r.sample + "   /   " + r.label + " pattern", 695, 20);
  line(
    "Malignant score " +
      (100 * r.p).toFixed(3) +
      "%   /   Threshold " +
      (100 * r.threshold).toFixed(2) +
      "%   /   " +
      r.version,
    667,
  );
  line(r.created + "   /   " + r.id, 645, 10);
  line("Contributions to malignant log odds", 600, 16);
  r.parts.forEach((v, i) =>
    line(
      metadata.features[i] +
        "  (" +
        r.values[i] +
        ")   " +
        (v > 0 ? "+" : "") +
        v.toFixed(4),
      565 - (i % 15) * 26,
      10,
      i < 15 ? 36 : 300,
    ),
  );
  line("Research only. Do not use for diagnosis or treatment.", 135, 15);
  line(
    "Internal benchmark only. Feature contributions do not establish causation.",
    108,
  );
  line(
    "Wolberg et al. UCI Breast Cancer Wisconsin (Diagnostic). CC BY 4.0.",
    76,
  );
  line("doi.org/10.24432/C5DW2B", 55);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }),
  );
  a.download = "OncoLens-" + id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
