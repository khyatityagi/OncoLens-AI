# Architecture

```mermaid
flowchart LR
  Browser[Next.js and Three.js] -->|same origin| API[FastAPI]
  Client[Bearer API client] --> API
  API --> DB[(SQLite or PostgreSQL)]
  API --> Guard[Exact public sample check]
  Guard --> Model[Calibrated linear inference]
  Model --> Effects[Log odds and exact linear SHAP]
  Effects --> DB
  DB --> PDF[ReportLab]
  PDF --> Browser
```

```mermaid
erDiagram
  WORKSPACE ||--o{ sessions : grants
  WORKSPACE ||--o{ records : owns
  WORKSPACE ||--o{ events : logs
  sessions { string token PK string tenant int expires string kind }
  records { string id PK string tenant string created string payload }
  events { string tenant string created string action }
```

Workspace is a logical tenant identifier. Every case query includes it. Browser and API tokens are separate. Inference runs synchronously and batches are atomic. Stored JSON includes the original public values, contributions and release metadata. Reports are streamed on demand.

```mermaid
flowchart TD
  UCI --> Checksum --> Split
  Split --> Development455 --> NestedCV --> Selection
  Selection --> Calibration --> Threshold --> Freeze
  Split --> Holdout114 --> Evaluation
  Freeze --> Evaluation --> Review
  Review --> Digest --> Deployment
```

The release uses JSON artifacts without unpickling in the API. Rebuild and redeploy the UI and API together. No live learning or model promotion occurs.
