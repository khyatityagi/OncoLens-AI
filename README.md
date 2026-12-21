# OncoLens AI

**[Launch the live demo ↗](https://khyatityagi.github.io/OncoLens-AI/)**

Run a public sample and download its report directly in your browser. Case history stays in the current tab for up to eight hours.

**Maintainer** · [Khyati Tyagi](https://github.com/khyatityagi)  
**Application** · Breast mass classification and model interpretation  
**Release** · Research sandbox 1.0

[![Sandbox checks](https://github.com/khyatityagi/OncoLens-AI/actions/workflows/checks.yml/badge.svg)](https://github.com/khyatityagi/OncoLens-AI/actions/workflows/checks.yml)

OncoLens AI is a research workspace for exploring how a breast mass classifier arrives at a prediction. Choose a public sample, trace all 30 measurements through an interactive contribution chart, and export a [PDF report](docs/Sample-report.pdf).

**Research use only.** The app accepts only the 114 bundled public test examples. It cannot interpret images, screen patients, or estimate an individual’s future cancer risk.

![OncoLens AI desktop landing page with a three-dimensional cell illustration](docs/Desktop.png)

[Mobile preview](docs/Mobile.png) · [Five-minute walkthrough](docs/DEMO.md) · [Model evaluation](docs/MODEL_EVALUATION.md) · [API guide](docs/API_DOCUMENTATION.md)

## What you can explore

- Compare the performance of eleven classifiers and review all five errors in the held-out sample.
- Inspect how a measurement changes the model score relative to its training average.
- Analyze a CSV of public examples, review saved cases and download a PDF report.

The default local setup runs both the dashboard and FastAPI. An optional [browser edition](docs/BROWSER_DEMO.md) runs inference locally in the visitor’s tab. It has its own publishing workflow and requires no external API.

## Run locally

Use Python 3.14 and Node.js 26 on macOS or Linux. The trained model is included. No retraining, external API key, or database server is needed for the SQLite setup.

```sh
git clone https://github.com/khyatityagi/OncoLens-AI.git
cd OncoLens-AI
python3 -m venv .venv
.venv/bin/python -m pip install -r runtime.txt pytest httpx
npm --prefix frontend ci
npm --prefix frontend run build
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8418 --no-access-log
```

Open [the app](http://127.0.0.1:8418) or [interactive API docs](http://127.0.0.1:8418/docs). Rebuild the frontend after changing the UI or evaluation data. See [installation and retraining](docs/INSTALLATION.md) for details.

### Try the demo

1. Choose **Explore Live Demo → New analysis → Run analysis**. Sample 4 shows how individual measurements push the score in opposite directions.
2. Expand a feature to compare it with its training mean. Switch to technical view for the contribution in log odds.
3. Open **Data insights** and select sample 17. This is the malignant case the model missed.
4. Download the CSV template under **Batch analysis** and reimport it. Review the saved cases and export a report.
5. Use **Settings → Delete workspace** to clear the session, saved cases and API keys.

## Benchmark results

The bundled evaluation records a comparison of 11 model families using 455 development samples using repeated nested cross-validation. Stacking had the highest mean validation ROC-AUC. Calibrated logistic regression fell within one estimated standard error of that score and was selected for interpretability.

| Held-out metric | Result |
|---|---:|
| Correct classifications | 109 / 114 |
| Sensitivity | 41 / 42 (97.62%) |
| Specificity | 68 / 72 (94.44%) |
| ROC-AUC | 0.9960 |
| False negatives / false positives | 1 / 4 |

These are internal results from one historical dataset. The holdout is now visible to users and cannot serve as fresh evidence for future models. See the [full comparison and confidence intervals](docs/MODEL_EVALUATION.md) and [external validation plan](docs/CLINICAL_VALIDATION_PLAN.md).

## Tests

Run from the repository root. Browser tests require a running local server and Google Chrome.

```sh
.venv/bin/python -m pytest -q tests
npm --prefix frontend test
```

The backend tests cover model parity, access isolation, session and key rotation, and concurrent batch requests. Playwright checks the desktop workflow, mobile navigation, PDF download and automated landing-page accessibility.

## Repository guide

| Path | Contents |
|---|---|
| [frontend](frontend) | Next.js static export, TypeScript, Three.js illustration and Playwright tests |
| [backend](backend) | FastAPI, SQLAlchemy, session handling, inference and ReportLab exports |
| [ml](ml) | Pinned data, training pipeline, model weights, feature statistics and evaluation artifacts |
| [tests](tests) | Python API and model verification |
| [docs](docs) | Engineering, research, governance and pilot materials |

## Deployment and security

Local instances use anonymous guest sessions and SQLite. The [Docker Compose guide](docs/DEPLOYMENT.md) supplies a PostgreSQL staging configuration. Keep deployments on loopback until access controls and security have been reviewed. Do not enter patient information or place secrets in version control.

- [Architecture](docs/ARCHITECTURE.md) · [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md) · [Threat model](docs/THREAT_MODEL.md)
- [Model card](docs/MODEL_CARD.md) · [Dataset card](docs/DATASET_CARD.md) · [Risk register](docs/RISK_MANAGEMENT.md)
- [Research pilot proposal](docs/PILOT.md) · [Release checklist](docs/COMMERCIAL_READINESS.md) · [Roadmap](docs/ROADMAP.md)
- [Contributing](CONTRIBUTING.md) · [Change log](CHANGELOG.md) · [Third-party licensing](docs/THIRD_PARTY_LICENSES.md)

## Data attribution

Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The application drops source identifiers from model inputs, splits and reorders examples, and computes scores and contributions. The dataset license applies to the source data. No open-source license has been selected for the application code.
