"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Pause,
  Play,
  BookOpen,
  Menu,
  X,
  Database,
  Activity,
  ScanLine,
  Layers,
  ShieldCheck,
  Code2,
  Plus,
  Sun,
  Moon,
  Microscope,
} from "lucide-react";
import evaluation from "../../ml/evaluation.json";
import Workspace from "./workspace";
import { Brand, percent } from "./shared";
function Cell() {
  const ref = useRef<HTMLCanvasElement>(null),
    stop = useRef(false);
  const [paused, set] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let dispose: (() => void) | undefined,
      active = true;
    const small = matchMedia("(max-width:650px)").matches;
    stop.current =
      matchMedia("(prefers-reduced-motion:reduce)").matches || small;
    set(stop.current);
    import("./cell")
      .then(({ renderCell }) => {
        if (active && ref.current) {
          dispose = renderCell(ref.current, () => stop.current);
          ref.current.style.background = "none";
        }
      })
      .catch(() => setUnavailable(true));
    return () => {
      active = false;
      dispose?.();
    };
  }, []);
  return (
    <div className="art">
      <canvas aria-label="Illustrative three-dimensional cell" ref={ref} />
      <div className="tag membrane">Cell membrane</div>
      <div className="tag nucleus">Nucleus</div>
      <div className="scale">Illustration</div>
      {!unavailable && (
        <button
          className="round"
          aria-label={paused ? "Play illustration" : "Pause illustration"}
          onClick={() => {
            stop.current = !paused;
            set(!paused);
          }}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      )}
    </div>
  );
}
const links = [
  "Platform",
  "How It Works",
  "Research",
  "Developers",
  "Security",
  "Pricing",
];
const id = (s: string) => s.toLowerCase().replaceAll(" ", "-");
export default function Home() {
  const [workspace, setWork] = useState(false),
    [menu, setMenu] = useState(false),
    [light, setLight] = useState(false),
    [modal, setModal] = useState("");
  useEffect(() => {
    const change = () => setWork(location.hash === "#workspace");
    change();
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  function demo() {
    location.hash = "workspace";
    setMenu(false);
    window.scrollTo(0, 0);
  }
  const t = evaluation.test;
  return (
    <main className={light ? "light" : ""}>
      {workspace ? (
        <Workspace
          close={() => {
            location.hash = "";
            setWork(false);
          }}
          theme={() => setLight(!light)}
        />
      ) : (
        <>
          <header>
            <div className="wrap nav">
              <Brand />
              <nav className={menu ? "show" : ""}>
                {links.map((l) => (
                  <a key={l} onClick={() => setMenu(false)} href={"#" + id(l)}>
                    {l}
                  </a>
                ))}
              </nav>
              <div className="actions">
                <button className="plain" onClick={() => setModal("sign")}>
                  Sign In
                </button>
                <button className="outline" onClick={() => setModal("demo")}>
                  Request Demo <ArrowUpRight size={16} />
                </button>
                <button
                  className="plain mobile"
                  aria-label="Navigation"
                  onClick={() => setMenu(!menu)}
                >
                  {menu ? <X /> : <Menu />}
                </button>
              </div>
            </div>
          </header>
          <div className="hero">
            <div className="wrap stage">
              <div className="copy">
                <div className="eyebrow">
                  <i /> AI-powered oncology intelligence
                </div>
                <h1>
                  Clarity in
                  <br />
                  <em>every cell.</em>
                </h1>
                <p>
                  Explore breast cancer research with explainable machine
                  learning, interactive cellular analytics, and transparent
                  model evaluation.
                </p>
                <div className="buttons">
                  <button className="primary" onClick={demo}>
                    Explore Live Demo <ArrowRight size={19} />
                  </button>
                  <a className="outline" href="#research">
                    <BookOpen size={18} /> View Research
                  </a>
                </div>
                <small>
                  <ShieldCheck size={15} /> For research use only. Not for
                  clinical diagnosis.
                </small>
              </div>
              <Cell />
            </div>
          </div>
          <div className="wrap">
            <div className="stats">
              {[
                [Database, "569", "Public samples"],
                [ScanLine, "30", "Cellular features"],
                [Layers, "11", "Models compared"],
                [Activity, t.auc.toFixed(3), "Test ROC-AUC"],
              ].map(([Icon, v, l]) => {
                const Symbol = Icon as typeof Database;
                return (
                  <div key={String(l)}>
                    <Symbol />
                    <div>
                      <strong>{String(v)}</strong>
                      <small>{String(l)}</small>
                    </div>
                  </div>
                );
              })}
            </div>
            <section id="platform">
              <div className="eyebrow">Platform</div>
              <h2>From sample to explanation.</h2>
              <div className="grid" id="how-it-works">
                {[
                  "Choose a sample",
                  "Run the analysis",
                  "Explore the evidence",
                ].map((s, i) => (
                  <article key={s}>
                    <em>0{i + 1} /</em>
                    <h3>{s}</h3>
                    <p>
                      {
                        [
                          "Choose from 114 public cases or import matching measurements in a CSV.",
                          "Compare the calibrated score with a threshold selected on development data.",
                          "Inspect individual feature effects and download a PDF of your findings.",
                        ][i]
                      }
                    </p>
                  </article>
                ))}
              </div>
              <button onClick={demo} className="primary">
                Open interactive workspace <ArrowUpRight size={17} />
              </button>
            </section>
            <section id="research">
              <div className="eyebrow">Research / WDBC 1.0</div>
              <h2>Inside the benchmark.</h2>
              <div className="grid">
                <article>
                  <Microscope />
                  <h3>Calibrated logistic regression</h3>
                  <p>
                    We compared 11 models using repeated nested cross-validation
                    on 455 samples. A simpler model scored within one standard
                    error of the leader.
                  </p>
                  <a href="https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic">
                    Wolberg et al. · UCI · CC BY 4.0 ↗
                  </a>
                </article>
                <article>
                  <h3>114 held-out cases</h3>
                  {Object.entries({
                    Sensitivity: t.sensitivity,
                    Specificity: t.specificity,
                    "Average precision": t.ap,
                  }).map(([k, v]) => (
                    <div key={k}>
                      {k} · {percent(v)}
                      <progress value={v} />
                    </div>
                  ))}
                  <small>1 false negative · 4 false positives</small>
                </article>
                <article>
                  <h3>What moved the score?</h3>
                  <p>
                    Each measurement contributes to the model’s log odds. Try
                    the interactive waterfall to see how these add up for a
                    sample.
                  </p>
                  <button className="outline" onClick={demo}>
                    Try a sample <ArrowRight size={16} />
                  </button>
                </article>
              </div>
              <p>
                These results come from one public dataset. Performance at other
                sites and in clinical care remains unknown.
              </p>
            </section>
            <div className="grid">
              <article id="developers">
                <Code2 />
                <h3>Developers</h3>
                <code>POST /api/v1/predict</code>
                <p>
                  Self-host the API to issue one-hour keys. Use JSON batches of
                  up to 50 samples.
                </p>
                <a
                  href={
                    process.env.NEXT_PUBLIC_BASE_PATH
                      ? "https://github.com/khyatityagi/OncoLens-AI/blob/main/docs/API_DOCUMENTATION.md"
                      : "/docs"
                  }
                >
                  API documentation ↗
                </a>
              </article>
              <article id="security">
                <ShieldCheck />
                <h3>Sandbox privacy</h3>
                <p>
                  Each browser session has a separate workspace. Only exact
                  public samples are accepted. Never submit personal or patient
                  information.
                </p>
              </article>
              <article id="pricing">
                <Layers />
                <h3>Free research sandbox</h3>
                <p>
                  Explore the full benchmark at no charge. Professional and
                  enterprise pilots are available for discussion. Hospital
                  integrations are planned.
                </p>
                <button className="outline" onClick={() => setModal("demo")}>
                  Request Demo <ArrowUpRight size={16} />
                </button>
              </article>
            </div>
            <section>
              <h2>Questions, answered.</h2>
              {[
                "Can I upload medical images?",
                "Can I use this for diagnosis?",
                "Where do the measurements come from?",
              ].map((q, i) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus />
                  </summary>
                  <p>
                    {
                      [
                        "Only numeric CSV files matching the supplied template and public cases are supported.",
                        "No. This is an internal research benchmark with no external clinical validation.",
                        "The UCI dataset contains numerical descriptions of cell nuclei from digitized breast mass fine needle aspirates.",
                      ][i]
                    }
                  </p>
                </details>
              ))}
              <button className="primary" onClick={demo}>
                Explore Live Demo <ArrowRight />
              </button>
            </section>
            <footer>
              <Brand />
              <button className="plain" onClick={() => setLight(!light)}>
                {light ? <Moon /> : <Sun />} Theme
              </button>
              <a
                href={
                  process.env.NEXT_PUBLIC_BASE_PATH
                    ? "https://github.com/khyatityagi/OncoLens-AI/blob/main/docs/API_DOCUMENTATION.md"
                    : "/docs"
                }
              >
                API docs
              </a>
              <small>Research use only</small>
            </footer>
          </div>
          {modal && (
            <dialog
              open
              ref={(el) => {
                if (el && !el.matches(":modal")) {
                  el.close();
                  el.showModal();
                }
              }}
              onCancel={() => setModal("")}
            >
              <button
                aria-label="Close"
                className="plain right"
                onClick={() => setModal("")}
              >
                <X />
              </button>
              <h3>{modal === "sign" ? "Sandbox access" : "Request a demo"}</h3>
              {modal === "sign" ? (
                <>
                  <p>
                    Resume this browser’s private sandbox or start a new
                    eight-hour guest session. Organization sign-in is
                    unavailable in this build.
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      setModal("");
                      demo();
                    }}
                  >
                    Continue as guest
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const url = URL.createObjectURL(
                      new Blob(
                        [String(new FormData(e.currentTarget).get("scope"))],
                        { type: "text/plain" },
                      ),
                    );
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "OncoLens-pilot-request.txt";
                    a.click();
                    URL.revokeObjectURL(url);
                    setModal("");
                  }}
                >
                  <p>
                    Prepare a request to share with your project lead. This
                    local demo has no sales inbox.
                  </p>
                  <label>
                    Pilot interest
                    <select name="scope">
                      {[
                        "Research workspace walkthrough",
                        "API integration review",
                        "Enterprise security review",
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <button className="primary">Download pilot request</button>
                </form>
              )}
            </dialog>
          )}
        </>
      )}
    </main>
  );
}
