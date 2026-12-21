FROM node:26-bookworm-slim AS web
WORKDIR /onco/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit
COPY frontend/ ./
COPY ml/evaluation.json ../ml/evaluation.json
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM python:3.14-slim
WORKDIR /onco
ENV PYTHONDONTWRITEBYTECODE=1
COPY runtime.txt .
RUN pip install --no-cache-dir -r runtime.txt && useradd -m onco
COPY --from=web /onco/frontend/out frontend/out
COPY backend backend
COPY ml/model.json ml/evaluation.json ml/
USER onco
EXPOSE 8418
CMD ["python","-m","uvicorn","backend.main:app","--host","0.0.0.0","--port","8418","--no-access-log"]
