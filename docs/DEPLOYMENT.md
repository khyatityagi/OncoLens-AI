# Isolated demonstration deployment

Local startup is verified with SQLite. The Compose path is supplied for staging rehearsal and has not been run on the development machine. Stop the local server before binding the same port.

```sh
test -e .env || printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" > .env
chmod 600 .env
docker compose config --quiet
docker compose up --build -d
docker compose ps
curl -f http://127.0.0.1:8418/api/v1/health
cd frontend && npm ci && npm test
```

Run `docker compose down` from the root to stop. Keep the database on the private network. The application uses SQLAlchemy with PostgreSQL via psycopg. Tables are created at startup. Adopt reviewed schema migrations before evolving a persistent installation.

For a rehearsal, back up with `docker compose exec -T db pg_dump -U onco -Fc onco > sandbox.dump` to an encrypted volume outside the project. In a separate disposable stack, create a fresh restore database, load the archive with pg_restore, compare row counts and expire copied sessions. Never restore active credentials into shared environments. Record recovery time and evidence. These procedures remain untested.

A hosted pilot needs managed secrets, TLS at a trusted ingress, verified forwarded headers, explicit HOSTS, SECURE_COOKIE=1, protected API documentation, central rate limits, encrypted storage, log review and a tested incident process. Restrict ingress to authorized reviewers. Do not expose this public-sample build as a clinical service.

Rollback by restoring the last reviewed application image with its matching model, evaluation and schema. Disable writes if schema compatibility is uncertain. Retire compromised sessions and record the rollback reason.
