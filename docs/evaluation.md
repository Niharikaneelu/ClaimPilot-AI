# Hackathon evidence checklist

The official ten scoring criteria were not supplied. These ten groups map the requested capabilities to repository evidence. They are a proposed rubric for the demo.

| # | Evaluation area | Evidence and limits |
|---|---|---|
| 1 | Cross-platform experience | Combined web build and Android Capacitor sync passed. Android and iOS native projects generated. Device builds and signing remain unverified. |
| 2 | Micro frontends and BFF | Four separate Docker portal images and NGINX routing. Smoke test checks each entry, JWT forwarding and workspace routing. |
| 3 | Agentic processing | Existing eight-node LangGraph flow, fraud rules and recommendations preserved. A synthetic claim reached pending review without a model key. Live Gemini extraction and retrieval remain untested. |
| 4 | Human authority and explainability | Live stack rejected policyholder review and a mismatched version, accepted one synthetic officer rejection, blocked repeat review and reassessment, and verified the audit actor and version. Citation generation needs live model verification. |
| 5 | Polyglot persistence | PostgreSQL operational records, MongoDB assessment history, additive initialization and synthetic demo setup exercised in isolated Docker volumes. Existing production data was not migrated. |
| 6 | Cache and concurrency | Redis policy TTL, generation invalidation, progress fallback and ownership checks. No distributed load or failover test. |
| 7 | Kafka and change capture | Transactional outbox, manual offset commits, durable receipt checks, retries and redacted DLQ. Synthetic missing claim exercised the DLQ. No WAL-level CDC. |
| 8 | Security and quality | Ruff, ESLint, Bandit medium and above, npm audits and pinned-package pip-audit executed locally. CI defines container scanning. Hosted workflow and Trivy results remain unverified. |
| 9 | Monitoring and operations | Compose, worker metrics, exporter configuration, Grafana provisioning and seven promtool-validated alerts. Dashboard rendering and external notifications remain unverified. |
| 10 | Testing and deployment readiness | Backend tests, browser tests at 375 and 1280 px and isolated Compose smoke test. Cloud scaling, regional recovery and Java integration are proposals in operations.md. |

## How to reproduce the stack check

Use an isolated, fresh Compose project on a development machine with an unused WEB_PORT. The test creates synthetic users, links an unowned demo policy and submits a claim. Never run this fixture against existing customer data. The workflow uses an ephemeral GitHub runner. The following PowerShell commands assume a disposable checkout with local .env values, no live Gemini key and Docker running.

```powershell
$project = "cpcheck" + [guid]::NewGuid().ToString("N").Substring(0,8)
docker compose -p $project up -d --build edge worker relay
docker compose -p $project exec -T api python -m backend.app.data.seed_policies
Get-Content tests/stack.py -Raw | docker compose -p $project exec -T api python -
docker compose -p $project run --rm --no-deps --entrypoint promtool prometheus check config /etc/prometheus/prometheus.yml
docker compose -p $project down
```

The last command retains named volumes. The browser tests exercise the combined build with a mocked login failure. The stack check uses live local HTTP, databases, Redis and Kafka. Neither establishes production capacity, model accuracy or regulatory compliance.
