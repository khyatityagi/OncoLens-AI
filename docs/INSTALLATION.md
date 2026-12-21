# Local installation

Use Python 3.14 and Node 26. From the project root run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r runtime.txt pytest httpx
cd frontend
npm ci
npm run build
cd ..
.venv/bin/python -m pytest -q tests
.venv/bin/python -m uvicorn backend.main:app --port 8418 --no-access-log
```

In another terminal run `cd frontend && npm test` with Google Chrome installed. Use the root FastAPI server for the complete application. The default SQLite file is created in the working directory.

## Training

Use an isolated checkout for experiments. Install the full requirements and an OpenMP runtime for your platform if required by LightGBM or XGBoost.

```sh
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python ml/fetch.py
.venv/bin/python ml/train.py
```

The pinned snapshot is bundled, so fetching is optional. Training rewrites the evaluation and descriptive CSVs, and exports the calibrated logistic model only when selected. Other winners need an explicit serving adapter and explanation parity tests. Never mix releases. Compare source, split, configuration, scores and full probability vectors before changing the approved digest in backend/main.py. Rebuild the frontend, restart the server and run all tests. Wall times and serialized estimator sizes can vary by platform.
