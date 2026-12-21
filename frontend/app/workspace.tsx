import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  ScanLine,
  Folder,
  Layers,
  FileText,
  ChartColumn,
  Code2,
  Clock,
  Settings,
  ArrowLeft,
  ArrowRight,
  Download,
  Trash,
  SunMoon,
  Activity,
  Search,
  Menu,
  PanelLeft,
  Check,
  ChevronRight,
} from "lucide-react";
import { Brand, percent } from "./shared";
import R from "../../ml/evaluation.json";

type Result = {
  id: string;
  created: string;
  version: string;
  sample: number;
  p: number;
  threshold: number;
  label: string;
  parts: number[];
  base: number;
  values: number[];
  mean: number[];
  ms: number;
};
type Usage = {
  workspace: string;
  events: { created: string; action: string }[];
};
const tabs = [
  "Overview",
  "New analysis",
  "Research cases",
  "Batch analysis",
  "Reports",
  "Model performance",
  process.env.NEXT_PUBLIC_BASE_PATH ? "API guide" : "API management",
  "Activity logs",
  "Settings",
  "Data insights",
];
const icons = [
  LayoutDashboard,
  ScanLine,
  Folder,
  Layers,
  FileText,
  ChartColumn,
  Code2,
  Clock,
  Settings,
  Activity,
];
const demo = !!process.env.NEXT_PUBLIC_BASE_PATH;
const base = "/api/v1/";
async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (demo)
    return (await import("./browser-demo")).local(path, method, body) as T;
  const res = await fetch(base + path, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json();
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "Session expired. Reload to start again."
        : json.detail || "Request failed.",
    );
  return json;
}
function csv(rows: (string | number)[][], name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([rows.map((row) => row.join(",")).join("\n")], {
      type: "text/csv",
    }),
  );
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}
const nameOf = (i: number) =>
  R.features[i].slice(0, -1).replaceAll("_", " ") +
  " · " +
  ["mean", "SE", "worst"][Math.floor(i / 10)];
function Explain({ r }: { r: Result }) {
  const [tech, setTech] = useState(false),
    [all, setAll] = useState(false);
  const sorted = r.parts
    .map((v, i) => ({ v, i }))
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const rows = all
    ? sorted
    : [
        ...sorted.slice(0, 7),
        { i: -1, v: sorted.slice(7).reduce((a, b) => a + b.v, 0) },
      ];
  const sums = [r.base];
  rows.forEach(({ v }) => sums.push(sums.at(-1)! + v));
  const min = Math.min(...sums),
    max = Math.max(...sums),
    pos = (x: number) => (100 * (x - min)) / (max - min || 1);
  return (
    <>
      <div className="grid two">
        <article>
          <div className="eyebrow">
            Sample {r.sample} / {r.version}
          </div>
          <h2>{r.label} pattern</h2>
          <p>Malignant class probability</p>
          <strong>{(r.p * 100).toFixed(3)}%</strong>
          <div className="meter">
            <b style={{ width: percent(r.p) }} />
            <i style={{ left: percent(r.threshold) }} />
          </div>
          <small>
            Decision threshold {percent(r.threshold)} · {r.ms.toFixed(3)} ms
          </small>
          <p>
            <Check size={15} /> All 30 values match a public test sample.
          </p>
          <a
            className="outline"
            href={demo ? "#workspace" : base + "reports/" + r.id}
            onClick={
              demo
                ? (e) => {
                    e.preventDefault();
                    import("./browser-demo").then((m) => m.report(r.id));
                  }
                : undefined
            }
          >
            <Download size={16} /> Download PDF
          </a>
        </article>
        <article>
          <h3>Reading this result</h3>
          <p>
            The score falls {r.p >= r.threshold ? "at or above" : "below"} the
            research threshold. The strongest individual contribution,{" "}
            {nameOf(sorted[0].i)}, {sorted[0].v > 0 ? "raises" : "lowers"} the
            malignant score.
          </p>
          <p>
            These are model associations. They do not establish a cause, a
            diagnosis or a person’s cancer risk. Calibration may change outside
            this dataset.
          </p>
          <small>
            {new Date(r.created).toLocaleString()} · {r.id}
          </small>
        </article>
      </div>
      <article>
        <button className="outline right" onClick={() => setTech(!tech)}>
          {tech ? "Plain language" : "Technical view"}
        </button>
        <h3>Feature contributions</h3>
        <p>
          {tech
            ? "Exact interventional linear SHAP in calibrated log odds, relative to the development mean. Baseline " +
              r.base.toFixed(3) +
              " → final " +
              sums.at(-1)!.toFixed(3)
            : "Follow the bars down. Mint raises the score, purple lowers it. Expand a row to compare the input with the training average."}
        </p>
        {rows.map(({ v, i }, j) => (
          <details key={i}>
            <summary className="water">
              <span>{i < 0 ? "Other 23 features" : nameOf(i)}</span>
              <span className="track">
                <b
                  style={{
                    left: pos(Math.min(sums[j], sums[j + 1])) + "%",
                    width: Math.abs(pos(sums[j]) - pos(sums[j + 1])) + "%",
                    background: v > 0 ? "var(--mint)" : "var(--violet)",
                  }}
                />
              </span>
              <span>
                {v > 0 ? "+" : ""}
                {v.toFixed(3)}
              </span>
            </summary>
            <small>
              {i < 0
                ? "Expand all to inspect the remaining features."
                : "Input " +
                  r.values[i] +
                  " • Training mean " +
                  r.mean[i].toPrecision(4) +
                  " • Change in log odds " +
                  v.toFixed(5)}
            </small>
          </details>
        ))}
        <button className="outline" onClick={() => setAll(!all)}>
          {all ? "Show top features" : "Show all 30"}
        </button>
      </article>
    </>
  );
}
function Performance() {
  const t = R.test;
  return (
    <>
      <p>
        Wolberg et al. · Wisconsin Diagnostic Breast Cancer ·{" "}
        <a href="https://doi.org/10.24432/C5DW2B">UCI, CC BY 4.0 ↗</a>
      </p>
      <div className="grid">
        {[
          ["ROC-AUC", t.auc.toFixed(4)],
          ["Sensitivity", percent(t.sensitivity)],
          ["Specificity", percent(t.specificity)],
        ].map(([k, v]) => (
          <article key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </article>
        ))}
      </div>
      <article>
        <h3>Locked test set · 114 samples</h3>
        <p>
          68 true negatives, 4 false positives, 1 false negative and 41 true
          positives. Internal evaluation only. Intervals are 95% bootstrap
          estimates from 500 resamples.
        </p>
        {R.intervalNames.map((k, i) => (
          <div className="row" key={k}>
            <span>{k.toUpperCase()}</span>
            <span>
              {Number(t[k as keyof typeof t]).toFixed(4)} ·{" "}
              {R.intervals[i].map((v) => v.toFixed(3)).join(" – ")}
            </span>
          </div>
        ))}
      </article>
      <article>
        <h3>Model comparison</h3>
        <p>
          Mean validation ROC-AUC ± fold standard deviation. Logistic regression
          was within one standard error of the highest average. Calibration uses
          a sigmoid.
        </p>
        {Object.entries(R.comparison)
          .sort((a, b) => b[1].auc - a[1].auc)
          .map(([k, s]) => (
            <div key={k} className="row">
              <span>
                {k}
                {k === R.selected ? " • Active" : ""}
              </span>
              <span>
                {s.auc.toFixed(4)} ± {s.sd.toFixed(4)}
              </span>
            </div>
          ))}
        <p>Dataset SHA-256 · {R.sha256}</p>
        <a
          href={
            demo
              ? "https://github.com/khyatityagi/OncoLens-AI/blob/main/ml/evaluation.json"
              : base + "models"
          }
          target="_blank"
          rel="noreferrer"
        >
          Full evaluation JSON ↗
        </a>
      </article>
    </>
  );
}
export default function Workspace({
  close,
  theme,
}: {
  close: () => void;
  theme: () => void;
}) {
  const [command, setCommand] = useState("");
  const [page, go] = useState(0),
    [mobile, setMobile] = useState(false),
    [compact, setCompact] = useState(false),
    [query, search] = useState(""),
    [key, setKey] = useState(""),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [samples, setSamples] = useState<number[][]>([]),
    [which, choose] = useState(3),
    [edit, setEdit] = useState<string[]>([]),
    [history, update] = useState<Result[]>([]),
    [usage, setUsage] = useState<Usage>(),
    [result, show] = useState<Result>(),
    [batch, setBatch] = useState<number[][]>([]);
  const started = useRef(false),
    palette = useRef<HTMLDialogElement>(null);
  function nav(i: number) {
    setBatch([]);
    go(i);
    show(undefined);
    setMobile(false);
    search("");
    fail("");
    palette.current?.close();
    window.scrollTo(0, 0);
  }
  function select(i: number, rows = samples) {
    choose(i);
    setEdit(rows[i].map(String));
  }
  async function run(fn: () => Promise<void>) {
    fail("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      fail(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    update(await api<Result[]>("cases"));
    setUsage(await api<Usage>("usage"));
  }
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      run(async () => {
        await api("session", "POST");
        const rows = await api<number[][]>("examples");
        setSamples(rows);
        select(3, rows);
        await refresh();
      });
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        palette.current?.showModal();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  function open(r: Result) {
    nav(1);
    show(r);
  }
  function analyze() {
    run(async () => {
      if (!samples.some((row) => row.every((v, i) => v === Number(edit[i]))))
        throw Error(
          "Analysis withheld. Restore a public sample before submitting.",
        );
      if (edit.some((s) => !s.trim()))
        throw Error("Complete all measurements.");
      const r = await api<Result>("predict", "POST", {
        values: edit.map(Number),
      });
      open(r);
      await refresh();
    });
  }
  const filtered = history.filter((r) =>
    (r.id + " sample " + r.sample + " " + r.label)
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const malignant = history.filter((r) => r.label === "Malignant").length;
  const list = (
    <article>
      <h3>{page === 0 ? "Recent analyses" : "Saved analyses"}</h3>
      {page !== 0 && (
        <input
          placeholder="Search by sample, ID or pattern"
          aria-label="Search cases"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {!filtered.length && (
        <p>
          {history.length
            ? "No matching cases."
            : "Your first analysis will appear here."}
        </p>
      )}
      {filtered.slice(0, page === 0 ? 5 : 500).map((r) => (
        <div className="row" key={r.id}>
          <button onClick={() => open(r)}>
            Sample {r.sample} <ChevronRight size={14} />
          </button>
          <small>
            {r.label} · {percent(r.p)}
          </small>
          <div className="actions">
            <a
              aria-label="Download report"
              href={demo ? "#workspace" : base + "reports/" + r.id}
              onClick={
                demo
                  ? (e) => {
                      e.preventDefault();
                      import("./browser-demo").then((m) => m.report(r.id));
                    }
                  : undefined
              }
            >
              <Download size={18} />
            </a>
            <button
              aria-label="Delete case"
              onClick={() => {
                if (confirm("Delete this case permanently?"))
                  run(async () => {
                    await api("cases/" + r.id, "DELETE");
                    await refresh();
                  });
              }}
            >
              <Trash size={17} />
            </button>
          </div>
        </div>
      ))}
      {!!filtered.length && (
        <button
          className="outline"
          onClick={() =>
            csv(
              [
                ["id", "sample", "pattern", "probability"],
                ...filtered.map((r) => [r.id, r.sample, r.label, r.p]),
              ],
              "analyses",
            )
          }
        >
          Export CSV
        </button>
      )}
    </article>
  );
  return (
    <div className={"desk " + (compact ? "compact" : "")}>
      <aside className={mobile ? "show" : ""}>
        <Brand />
        {tabs.map((s, i) => {
          const Icon = icons[i];
          return (
            <button
              className={i === page ? "active" : ""}
              key={s}
              onClick={() => nav(i)}
            >
              <Icon size={18} />
              {s}
            </button>
          );
        })}
        <button onClick={close}>
          <ArrowLeft size={17} /> Back to site
        </button>
      </aside>
      <div className="work">
        <div className="bar">
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>
          <button
            className="collapse"
            aria-label="Toggle sidebar"
            onClick={() => setCompact(!compact)}
          >
            <PanelLeft size={19} />
          </button>
          <small>{demo ? "Browser demo" : "Research sandbox"}</small>
          <button
            aria-label="Find a page"
            onClick={() => palette.current?.showModal()}
          >
            <Search size={17} /> ⌘ K
          </button>
          <button aria-label="Change theme" onClick={theme}>
            <SunMoon size={20} />
          </button>
        </div>
        <div className="content">
          <div className="eyebrow">
            <i /> Research only · No clinical use
          </div>
          <h2>{result ? "Analysis results" : tabs[page]}</h2>
          {error && <p role="alert">{error}</p>}
          {!samples.length && !error && <p>Creating workspace…</p>}
          {samples.length > 0 && (
            <>
              {page === 0 && (
                <>
                  <article className="intro">
                    <div className="eyebrow">WDBC / 1.0</div>
                    <h3>Explore a public sample</h3>
                    <p>
                      Start with sample 4 and trace the effect of all 30
                      measurements.
                    </p>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => {
                        select(3);
                        nav(1);
                      }}
                    >
                      New analysis <ArrowRight size={17} />
                    </button>
                  </article>
                  <div className="grid">
                    {[
                      ["Saved analyses", history.length],
                      ["Malignant patterns", malignant],
                      [
                        "Mean inference",
                        history.length
                          ? (
                              history.reduce((a, r) => a + r.ms, 0) /
                              history.length
                            ).toFixed(3) + " ms"
                          : "—",
                      ],
                    ].map(([k, v]) => (
                      <article key={k}>
                        <small>{k}</small>
                        <strong>{v}</strong>
                      </article>
                    ))}
                  </div>
                  {list}
                  <article>
                    <Activity />
                    <h3>Model health · {R.version}</h3>
                    <p>
                      Internal test ROC-AUC {R.test.auc.toFixed(3)} · 114
                      held-out cases
                    </p>
                    <button className="outline" onClick={() => nav(5)}>
                      Review performance
                    </button>
                  </article>
                </>
              )}
              {page === 1 &&
                (result ? (
                  <>
                    <button className="outline" onClick={() => nav(1)}>
                      Analyze another sample
                    </button>
                    <Explain r={result} />
                  </>
                ) : (
                  <article>
                    <label>
                      Public research sample
                      <select
                        value={which}
                        onChange={(e) => select(+e.target.value)}
                      >
                        {samples.map((_, i) => (
                          <option key={i} value={i}>
                            Sample {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>
                      Only exact public sample values are accepted. Never enter
                      patient data.
                    </p>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={analyze}
                    >
                      {busy ? "Analyzing…" : "Run analysis"}{" "}
                      <ArrowRight size={17} />
                    </button>
                    {["Mean", "Standard error", "Worst"].map((s, j) => (
                      <details key={s} open={j === 0}>
                        <summary>{s} measurements</summary>
                        <div className="fields">
                          {edit.slice(j * 10, j * 10 + 10).map((v, k) => (
                            <label key={k}>
                              {nameOf(j * 10 + k).split(" ·")[0]}
                              <input
                                type="number"
                                step="any"
                                value={v}
                                onChange={(e) =>
                                  setEdit(
                                    edit.map((x, i) =>
                                      i === j * 10 + k ? e.target.value : x,
                                    ),
                                  )
                                }
                              />
                            </label>
                          ))}
                        </div>
                      </details>
                    ))}
                  </article>
                ))}
              {(page === 2 || page === 4) && list}
              {page === 3 && (
                <article>
                  <h3>Import a CSV</h3>
                  <p>
                    Use 1–50 public samples. Keep the header and measurements
                    unchanged. Validation runs locally before submission.
                  </p>
                  <button
                    className="outline"
                    onClick={() =>
                      csv(
                        [R.features, ...samples.slice(0, 5)],
                        "public-samples",
                      )
                    }
                  >
                    Download template
                  </button>
                  <input
                    aria-label="CSV file"
                    type="file"
                    accept=".csv"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setBatch([]);
                      if (f)
                        run(async () => {
                          if (f.size > 50000 || !f.name.endsWith(".csv"))
                            throw Error("Select a CSV under 50 KB.");
                          const [header, ...lines] = (await f.text())
                            .trim()
                            .split(/\r?\n/);
                          if (
                            header !== R.features.join(",") ||
                            !lines.length ||
                            lines.length > 50
                          )
                            throw Error("Check the header and row count.");
                          const rows = lines.map((l) =>
                            l
                              .split(",")
                              .map((s) => (s.trim() ? Number(s) : NaN)),
                          );
                          if (
                            rows.some(
                              (row) =>
                                row.length !== 30 ||
                                !samples.some((s) =>
                                  s.every((v, i) => v === row[i]),
                                ),
                            )
                          )
                            throw Error("Only public samples are supported.");
                          setBatch(rows);
                        });
                    }}
                  />
                  <p>{batch.length} valid rows</p>
                  <button
                    className="primary"
                    disabled={!batch.length || busy}
                    onClick={() =>
                      run(async () => {
                        await api(
                          "predict/batch",
                          "POST",
                          batch.map((values) => ({ values })),
                        );
                        await refresh();
                        setBatch([]);
                        nav(2);
                      })
                    }
                  >
                    Analyze batch
                  </button>
                </article>
              )}
              {page === 5 && <Performance />}
              {page === 9 && (
                <Insights
                  samples={samples}
                  inspect={(i) => {
                    select(i);
                    nav(1);
                  }}
                />
              )}
              {page === 6 && demo && (
                <article>
                  <h3>Browser demo</h3>
                  <p>
                    Scores and cases stay in this tab. Run the full application
                    locally to generate API keys.
                  </p>
                  <a href="https://github.com/khyatityagi/OncoLens-AI/blob/main/docs/API_DOCUMENTATION.md">
                    API guide ↗
                  </a>
                </article>
              )}
              {page === 6 && !demo && (
                <article>
                  <h3>Sandbox API</h3>
                  <p>
                    Generating a key invalidates your previous one. Keys last
                    one hour and can access this workspace’s cases.
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      run(async () =>
                        setKey((await api<{ key: string }>("key", "POST")).key),
                      )
                    }
                  >
                    Generate key
                  </button>
                  {key && (
                    <p>
                      <code>{key}</code>
                    </p>
                  )}
                  <p>
                    Send Authorization: Bearer YOUR_KEY with requests. See the{" "}
                    <a href="/docs">API explorer ↗</a>
                  </p>
                </article>
              )}
              {page === 7 && (
                <article>
                  <h3>Latest case events</h3>
                  {!usage?.events.length && <p>No activity yet.</p>}
                  {usage?.events.map((e, i) => (
                    <div className="row" key={i}>
                      {e.action}
                      <small>{new Date(e.created).toLocaleString()}</small>
                    </div>
                  ))}
                </article>
              )}
              {page === 8 && (
                <article>
                  <h3>Guest workspace</h3>
                  <p>{usage?.workspace} · Eight-hour access</p>
                  <p>
                    Delete this sandbox to remove all saved cases, activity and
                    API keys.
                  </p>
                  <button
                    className="outline"
                    onClick={() => {
                      if (confirm("Delete all workspace data?"))
                        run(async () => {
                          await api("session", "DELETE");
                          close();
                        });
                    }}
                  >
                    Delete workspace
                  </button>
                </article>
              )}
            </>
          )}
        </div>
      </div>
      <dialog ref={palette}>
        <button className="right" onClick={() => palette.current?.close()}>
          Close
        </button>
        <h3>Go to</h3>
        <input
          placeholder="Find a page"
          aria-label="Find a page"
          onChange={(e) => setCommand(e.target.value)}
        />
        {tabs.map(
          (s, i) =>
            s.toLowerCase().includes(command.toLowerCase()) && (
              <button className="row" key={s} onClick={() => nav(i)}>
                {s}
              </button>
            ),
        )}
      </dialog>
    </div>
  );
}
function Insights({
  samples,
  inspect,
}: {
  samples: number[][];
  inspect: (i: number) => void;
}) {
  const [feature, set] = useState(0);
  const numbers = samples.map((row) => row[feature]);
  const lo = Math.min(...numbers),
    hi = Math.max(...numbers),
    step = (hi - lo) / 10;
  const counts = Array.from(
    { length: 10 },
    (_, i) =>
      numbers.filter((v) => Math.min(9, Math.floor((v - lo) / step)) === i)
        .length,
  );
  return (
    <>
      <article>
        <h3>Feature distribution</h3>
        <p>
          Explore measurements across the 114 public test samples. Expand the
          table to see its range.
        </p>
        <label>
          Measurement
          <select value={feature} onChange={(e) => set(Number(e.target.value))}>
            {R.features.map((s, i) => (
              <option key={s} value={i}>
                {nameOf(i)}
              </option>
            ))}
          </select>
        </label>
        <div className="hist">
          {counts.map((count, i) => (
            <div
              key={i}
              style={{
                height: Math.max(2, (100 * count) / Math.max(...counts)) + "%",
              }}
              title={String(count) + " samples"}
            >
              <span>{count}</span>
            </div>
          ))}
        </div>
        <small>
          {lo} <span style={{ marginLeft: "auto" }}>{hi}</span>
        </small>
        <details>
          <summary>Bin ranges and counts</summary>
          {counts.map((count, i) => (
            <div key={i} className="row">
              {(lo + i * step).toPrecision(4)} –{" "}
              {(lo + (i + 1) * step).toPrecision(4)}
              <span>{count} samples</span>
            </div>
          ))}
        </details>
      </article>
      <article>
        <h3>Calibration by score range</h3>
        <p>
          Mint shows mean predicted probability. Purple shows the observed
          fraction of malignant labels. The middle bins contain few cases.
        </p>
        {R.calibration[0].map((v, i) => (
          <div key={i} className="cal">
            <small>
              {i * 20}–{i * 20 + 20}% · predicted {percent(R.calibration[1][i])}{" "}
              · observed {percent(v)}
            </small>
            <progress
              aria-label="Mean prediction"
              value={R.calibration[1][i]}
            />
            <progress aria-label="Observed fraction" value={v} />
          </div>
        ))}
      </article>
      <article>
        <h3>Error review</h3>
        <p>
          Explore the five held-out cases where the model disagreed with the
          source label. Select one to load its original measurements.
        </p>
        {R.errors.map((i) => (
          <button className="row" key={i} onClick={() => inspect(i)}>
            Sample {i + 1}{" "}
            <small>{i === 16 ? "False negative" : "False positive"}</small>
            <ArrowRight size={16} />
          </button>
        ))}
      </article>
    </>
  );
}
