import os, json, math, secrets, hashlib, time, io
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from fastapi import FastAPI, Request, Response, Depends, HTTPException, APIRouter
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field, FiniteFloat, ConfigDict
from sqlalchemy import create_engine, text
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor

root = Path(__file__).resolve().parents[1]
if (
    hashlib.sha256((root / "ml/model.json").read_bytes()).hexdigest()
    != "9ebb4e5c4dcfb2a7818f925dab8e1e2334b33fe07ff4dda07db4bb5ea4bdef45"
):
    raise RuntimeError(
        "Unapproved model. Review model export before updating the release digest."
    )
M = json.loads((root / "ml/model.json").read_text())
R = json.loads((root / "ml/evaluation.json").read_text())


def sha(s):
    return hashlib.sha256(s.encode()).hexdigest()


db = create_engine(os.getenv("DATABASE_URL", "sqlite:///onco.db"))
with db.begin() as c:
    for ddl in [
        "sessions (token TEXT PRIMARY KEY, tenant TEXT, expires BIGINT, kind TEXT)",
        "records (id TEXT PRIMARY KEY,tenant TEXT,created TEXT,payload TEXT)",
        "events (tenant TEXT,created TEXT,action TEXT)",
        "requests (id TEXT PRIMARY KEY,created TEXT)",
    ]:
        c.execute(text("CREATE TABLE IF NOT EXISTS " + ddl))
app = FastAPI(title="OncoLens AI • Research sandbox", version="1.0")
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=os.getenv("HOSTS", "localhost,127.0.0.1,testserver").split(","),
)
api = APIRouter(prefix="/api/v1")
hits = defaultdict(deque)


def now():
    return datetime.now(timezone.utc).isoformat()


@app.middleware("http")
async def guard(req: Request, next_call):
    rid = secrets.token_hex(10)
    if req.url.path.startswith("/api/"):
        q = hits[req.client.host]
        while q and q[0] < time.time() - 60:
            q.popleft()
        if len(q) >= 180:
            return JSONResponse({"detail": "Rate limit reached"}, 429)
        q.append(time.time())
        if (
            req.method != "GET"
            and req.headers.get("origin")
            and req.headers["origin"] != str(req.base_url).rstrip("/")
        ):
            return JSONResponse({"detail": "Origin rejected"}, 403)
        if req.method == "POST" and (
            not req.headers.get("content-length", "0").isdigit()
            or int(req.headers.get("content-length", 0)) > 50000
            or "transfer-encoding" in req.headers
        ):
            return JSONResponse({"detail": "Invalid size"}, 413)
    res = await next_call(req)
    res.headers.update(
        {
            "X-Request-ID": rid,
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer",
            "Permissions-Policy": "camera=(), microphone=()",
        }
    )
    if req.url.path not in ("/docs", "/redoc", "/docs/oauth2-redirect"):
        res.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
        )
    if req.url.path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    return res


@app.exception_handler(RequestValidationError)
async def bad(req, exc):
    return JSONResponse(
        {"detail": "Expected exactly 30 finite numeric measurements per sample."}, 422
    )


def tenant(req: Request):
    auth = req.headers.get("authorization")
    token = auth.removeprefix("Bearer ") if auth else req.cookies.get("onco", "")
    with db.connect() as c:
        org = c.scalar(
            text(
                "SELECT tenant FROM sessions WHERE token=:t AND expires>:e AND kind=:k"
            ),
            dict(t=sha(token), e=int(time.time()), k="api" if auth else "web"),
        )
    if not org:
        raise HTTPException(401, "Open a sandbox session first.")
    return org


def web(req: Request, org=Depends(tenant)):
    if req.headers.get("authorization"):
        raise HTTPException(403)
    return org


def issue(org, kind):
    key = secrets.token_urlsafe(32)
    with db.begin() as c:
        c.execute(
            text("DELETE FROM sessions WHERE expires<=:e OR (tenant=:o AND kind=:k)"),
            dict(o=org, k=kind, e=int(time.time())),
        )
        if kind == "web":
            for table in ("events", "records"):
                c.execute(
                    text(
                        f"DELETE FROM {table} WHERE tenant NOT IN (SELECT tenant FROM sessions)"
                    )
                )
        c.execute(
            text("INSERT INTO sessions VALUES (:t,:o,:e,:k)"),
            dict(
                t=sha(key),
                o=org,
                e=int(time.time()) + (3600 if kind == "api" else 28800),
                k=kind,
            ),
        )
    return key


@api.post("/session")
def session(res: Response, req: Request):
    if req.cookies.get("onco"):
        try:
            return {"workspace": web(req, tenant(req))}
        except HTTPException:
            pass
    org = secrets.token_hex(12)
    res.set_cookie(
        "onco",
        issue(org, "web"),
        httponly=True,
        samesite="strict",
        secure=os.getenv("SECURE_COOKIE") == "1",
        max_age=28800,
    )
    return {"workspace": org}


@api.post("/key")
def key(org=Depends(web)):
    return {"key": issue(org, "api")}


@api.delete("/session")
def purge(res: Response, org=Depends(web)):
    with db.begin() as c:
        for table in ("sessions", "records", "events"):
            c.execute(text(f"DELETE FROM {table} WHERE tenant=:o"), {"o": org})
    res.delete_cookie("onco")
    return {"deleted": True}


@api.get("/health")
def health():
    return {"status": "ok", "version": R["version"]}


@api.get("/models")
@api.get("/models/{model}/metrics")
def models(model: str = "wdbc-1.0"):
    if model != R["version"]:
        raise HTTPException(404)
    return R


@api.get("/examples")
def examples(org=Depends(tenant)):
    return M["examples"]


class Sample(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    values: list[FiniteFloat] = Field(min_length=30, max_length=30)


def infer(s):
    start = time.perf_counter()
    if s.values not in M["examples"]:
        raise HTTPException(
            422,
            "Analysis withheld. Only unmodified public sandbox examples are supported.",
        )
    parts = [(v - u) * w for v, u, w in zip(s.values, M["mean"], M["weights"])]
    p = 1 / (1 + math.exp(-M["bias"] - sum(parts)))
    return dict(
        id=secrets.token_hex(8),
        created=now(),
        version=R["version"],
        sample=M["examples"].index(s.values) + 1,
        p=p,
        threshold=M["threshold"],
        label="Malignant" if p >= M["threshold"] else "Benign",
        parts=parts,
        base=M["bias"],
        mean=M["mean"],
        values=s.values,
        ms=(time.perf_counter() - start) * 1000,
    )


def save(rows, org):
    with db.begin() as c:
        for r in rows:
            c.execute(
                text("INSERT INTO records VALUES (:id,:o,:d,:p)"),
                dict(id=r["id"], o=org, d=r["created"], p=json.dumps(r)),
            )
        c.execute(
            text("INSERT INTO events VALUES (:o,:d,:a)"),
            dict(o=org, d=now(), a=f"Analyzed {len(rows)} sample(s)"),
        )
    return rows


@api.post("/predict")
@api.post("/explain")
def predict(s: Sample, org=Depends(tenant)):
    return save([infer(s)], org)[0]


@api.post("/predict/batch")
def batch(samples: list[Sample], org=Depends(tenant)):
    if not 1 <= len(samples) <= 50:
        raise HTTPException(422, "Use 1 to 50 rows.")
    return save([infer(s) for s in samples], org)


@api.get("/cases")
def cases(org=Depends(tenant)):
    with db.connect() as c:
        return [
            json.loads(p)
            for p in c.scalars(
                text(
                    "SELECT payload FROM records WHERE tenant=:o ORDER BY created DESC LIMIT 500"
                ),
                {"o": org},
            )
        ]


@api.get("/usage")
def usage(org=Depends(tenant)):
    with db.connect() as c:
        return dict(
            workspace=org,
            events=c.execute(
                text(
                    "SELECT created,action FROM events WHERE tenant=:o ORDER BY created DESC LIMIT 100"
                ),
                {"o": org},
            )
            .mappings()
            .all(),
        )


@api.delete("/cases/{cid}")
def remove(cid: str, org=Depends(tenant)):
    with db.begin() as c:
        if not c.execute(
            text("DELETE FROM records WHERE id=:i AND tenant=:o"), dict(i=cid, o=org)
        ).rowcount:
            raise HTTPException(404)
        c.execute(
            text("INSERT INTO events VALUES (:o,:d,:a)"),
            dict(o=org, d=now(), a="Deleted case " + cid),
        )
    return {"deleted": True}


@api.get("/reports/{cid}")
def report(cid: str, org=Depends(tenant)):
    with db.connect() as c:
        payload = c.scalar(
            text("SELECT payload FROM records WHERE id=:i AND tenant=:o"),
            dict(i=cid, o=org),
        )
    if not payload:
        raise HTTPException(404)
    r = json.loads(payload)
    buf = io.BytesIO()
    pdf = Canvas(buf, pagesize=(595, 842))

    def line(y, s, size=11, x=42):
        pdf.setFont("Helvetica", size)
        pdf.drawString(x, y, s)

    pdf.setFillColor(HexColor("#10151D"))
    pdf.rect(0, 710, 595, 132, fill=1)
    pdf.setFillColor(HexColor("#B8FF5C"))
    line(781, "OncoLens AI   /   Research report", 26)
    line(745, f"Report R-{cid}    |    Case {cid}    |    {r['created']}", 10)
    pdf.setFillColor(HexColor("#10151D"))
    line(666, f"{r['label']} pattern    /    Malignant probability {r['p']:.2%}", 20)
    line(
        635,
        f"Threshold {r['threshold']:.2%}    |    {r['version']}    |    Public sample {r['sample']}    |    30 measurements",
    )
    line(578, "Largest contributions to malignant log odds", 15)
    for j, i in enumerate(sorted(range(30), key=lambda i: -abs(r["parts"][i]))[:8]):
        y = 540 - 32 * j
        v = r["parts"][i]
        line(y, f"{R['features'][i]}   ({r['values'][i]:g})")
        pdf.setFillColor(HexColor("#218479" if v >= 0 else "#8366bc"))
        pdf.rect(
            365, y, min(118, abs(v) * 22) * (1 if v >= 0 else -1), 10, fill=1, stroke=0
        )
        pdf.setFillColor(HexColor("#10151D"))
        line(y, f"{v:+.3f}", 11, 504)
    line(
        264,
        "Positive contributions raise the score. Associations do not establish causation.",
    )
    line(213, "Research only. Do not use for diagnosis or treatment.", 16)
    line(
        184,
        "Internal benchmark only. Probability does not establish individual clinical risk.",
    )
    line(145, "Wolberg et al. UCI Breast Cancer Wisconsin (Diagnostic). CC BY 4.0.")
    line(124, "doi.org/10.24432/C5DW2B")
    line(60, "Case JSON SHA-256   " + sha(payload), 9)
    pdf.save()
    return Response(
        buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=OncoLens-{cid}.pdf"},
    )


app.include_router(api)
app.mount("/", StaticFiles(directory=root / "frontend/out", html=True, check_dir=False))
