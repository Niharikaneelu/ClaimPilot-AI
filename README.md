# ClaimPilot AI

An insurance claims workbench for policyholders, officers and administrators. The LangGraph workflow produces evidence, cited policy findings and recommendations. An authenticated officer records the binding decision, reason and reviewed assessment version.

## Start a local demo

Use Docker with Linux containers and Compose v2. Run `./start.ps1` in PowerShell or use the equivalent commands below. The script creates a **new** local configuration with random database, signing and dashboard secrets. It refuses to overwrite an existing file.

```powershell
if (!(Test-Path .env)) {
  $config = Get-Content .env.example | ForEach-Object {
    if ($_ -match '^(DB_PASSWORD|JWT_SECRET_KEY|GRAFANA_PASSWORD)=$') {
      $_ + [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    } else { $_ }
  }
  Set-Content -Path .env -Value $config -Encoding ascii
}
docker compose config -q
docker compose up -d --build
docker compose ps
```

Open [ClaimPilot](http://localhost:18080), [Prometheus](http://localhost:9090/alerts) and [Grafana](http://localhost:3000). Grafana uses the admin account and the generated dashboard password. The initialization container should finish with exit code 0. On low-memory laptops use `docker compose --parallel 1 build` first.

**AI configuration** — Set GEMINI_API_KEY, GEMINI_MODEL and GEMINI_EMBEDDING_MODEL in the ignored .env using models available to your account. Recreate the API and worker after changes. Without them, extraction and RAG can return unavailable or incomplete findings. Use synthetic inputs only. Model calls may send supplied content to the provider.

### Demo accounts and policy setup

On a fresh demo instance register a synthetic customer in the browser. Run these commands interactively. Staff passwords and the registered customer email are prompted locally.

```powershell
docker compose exec api python -m backend.app.data.seed_users
docker compose exec api python -m backend.app.data.seed_policies
docker compose exec api python -m backend.app.data.link_demo
docker compose exec api python -m backend.app.data.seed_claim_history
```

The staff accounts are officer@example.com and admin@example.com. The link command assigns unowned demo policies to the selected customer. With Gemini configured, index the supplied policy for cited retrieval.

```powershell
docker compose exec api python -c "from backend.app.services.policy_ingestion import ingest_policy; print(ingest_policy('POL-2026-001','backend/app/data/policies/POL-2026-001.txt'))"
```

Submit a claim, add a synthetic PDF, PNG or JPEG up to 10 MiB, and inspect the evidence checklist. Review the current assessment as the officer. Compare the recorded reason, assessment version and audit history. Processing-time estimates use synthetic data.

## Architecture

```mermaid
flowchart LR
  Browser --> Edge[NGINX]
  Edge --> Shell[Public shell]
  Edge --> Customer
  Edge --> Officer
  Edge --> Admin
  Android --> BFF
  iOS --> BFF
  Edge --> BFF[FastAPI portal BFF]
  BFF --> API[FastAPI REST and RBAC]
  API --> PG[(PostgreSQL)]
  API --> Redis[(Redis)]
  API --> Mongo[(MongoDB)]
  PG --> Relay[Outbox relay]
  Relay --> Kafka
  Kafka --> Worker[LangGraph worker]
  Worker --> Gemini
  Worker --> PG
  Worker --> Mongo
  Worker --> Redis
  Worker --> DLQ[claims.dlq]
  Prometheus --> API
  Prometheus --> BFF
  Prometheus --> Worker
  Prometheus --> Relay
  Prometheus --> Exporter[Kafka exporter]
  Grafana --> Prometheus
```

The web shell and three role portals have independent Vite entry points, images and asset prefixes. Navigation between portals reloads the document on the same origin, retaining the tab's session. Each portal shares UI, API and authentication source. Rebuild one using `docker compose up -d --build --no-deps officer`, then reload the edge if its upstream address changed. The combined build is used for local development and [Capacitor](mobile/README.md).

The BFF forwards the existing /api routes and adds GET /api/workspace for role-aware profile and home data. Authorization is enforced in FastAPI. Compose keeps the API and storage services internal. Local standalone development uses the original Vite → API default on port 8000. To use the BFF locally set VITE_API_BASE_URL to its origin.

## Verification

Use Python 3.12 in a virtual environment and Node 22. The Chromium checks use a temporary loopback server, redirect unauthenticated users and simulate a rejected login.

```powershell
python -m pip install -r requirements.txt
python -m ruff check backend tests
python -m bandit -r backend -ll
python -m pip_audit -r requirements.txt
python -m pytest tests/test_core.py -q
npm ci --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
python -m playwright install chromium
python tests/run_ui.py
npm audit --prefix frontend
npm audit --prefix mobile
```

See [operations and cloud design](docs/operations.md), [verification and evaluation](docs/evaluation.md) and [CI](.github/workflows/verify.yml). Use `docker compose stop` to pause. Keep your volumes, uploads and .env. Never commit a populated environment file or export a real database to this repository.
