# Operations and deployment design

## Implemented delivery path

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant SQL
  participant Relay
  participant Kafka
  participant Worker
  participant Mongo
  Client->>API: Submit claim
  API->>SQL: Commit claim and cp_outbox together
  Relay->>SQL: Lock pending row with SKIP LOCKED
  Relay->>Kafka: Publish keyed event
  Kafka-->>Relay: Delivery acknowledgement
  Relay->>SQL: Mark published
  Kafka->>Worker: Poll event
  Worker->>SQL: Check receipt and claim state
  Worker->>Mongo: Save version by event id
  Worker->>SQL: Commit assessment, pending review and receipt
  Worker->>Kafka: Commit offset
  Client->>API: Officer submits reason and reviewed version
  API->>SQL: Lock claim and commit decision with audit
```

This is application-level change capture through a transactional polling outbox. New submissions, analyzed documents and reassessment requests emit events. Arbitrary SQL changes and legacy writes are outside its scope. There is no Debezium or WAL reader. Publisher retries use capped exponential delay. A crash between Kafka acknowledgement and SQL update can redeliver. Receipt keys suppress duplicate assessment commits. Mongo history reuses the event ID on retry. PostgreSQL and MongoDB do not share a transaction. Abandoned versions and partial agent side effects need reconciliation.

The consumer retries twice after the first failure, then publishes a digest, source coordinates and error class to claims.dlq. It commits only after success or DLQ delivery. Inspect original offsets before Kafka retention expires. For a valid failed claim, fix the cause and request reassessment as officer or admin. Avoid replaying invalid records. Retain receipts beyond the replay horizon. Monitor growth of both SQL tables. The broker is single-node for local use.

Redis provides per-claim leases. SQL row locks, state checks and lease ownership guard the writes. The worker lease is ten minutes. Long model runs can lose it. Policy responses use a 30-second role/user/generation key. Demo writes increment policies:generation. External policy updates should increment that key after commit. Progress is advisory and compared with the SQL status. Redis outages can block review and worker processing.

## Existing installations

Back up and restore-test PostgreSQL, MongoDB and uploads before upgrading. Compose uses separate named volumes and will not import existing local data. Keep original JWT and connection settings when upgrading in place. Run `python -m backend.init` against a staging copy first. SQLAlchemy creates absent tables, including cp_outbox and cp_receipts, and the Mongo initializer creates indexes. Existing columns are not altered. Check duplicate Mongo keys if index creation fails. Existing DISPATCH_PENDING rows need reconciliation and authorized requeue. Do not run demo seeds on customer data. Roll back by restoring application images and retaining the additive tables. Drain pending events before disabling the relay.

## Troubleshooting

| Symptom | Check |
|---|---|
| Cannot bind the web port | Set WEB_PORT to a free loopback port and recreate edge. |
| 502 after startup | Check `docker compose ps -a` and `docker compose logs --tail 50 init api bff`. Restart edge after replacing upstream containers. |
| No customer policies | Verify the account used by link_demo and the policy owner. Check expiry and generation in Redis. |
| No assessment | Inspect cp_pending, cp_publish_errors_total, worker poll time and consumer lag. Check broker health, Redis availability and the DLQ. |
| Missing citations | Verify the embedding model, ingest the matching policy number and inspect active document hashes. Never infer coverage from missing evidence. |
| Review conflict | Reload the latest history and verify the current version and claim status before deciding. |
| No graphs | Check Prometheus targets and the provisioned Grafana datasource. Exporter metrics require a broker and an active group. |

Prometheus evaluates the supplied rules. External paging requires an Alertmanager and receiver configuration. Treat logs as sensitive. The local stack uses internal plaintext connections and assumes a trusted host.

## Proposed production architecture

Deploy the four static bundles to versioned object storage behind a CDN. Route API requests through TLS termination, a WAF and rate limits to private BFF and API replicas. Use managed PostgreSQL with synchronous zone replicas and point-in-time recovery, a Mongo replica set, encrypted Redis, replicated Kafka with ACLs, and encrypted object storage with malware scanning and short-lived access for evidence. Split database identities by service, isolate the officer decision writer and use a secrets manager. Add MFA, retention policies, redacted telemetry and immutable audit exports before production use.

Scale API replicas by latency and saturation. Size database pools across replicas. Partition Kafka by claim ID and scale workers to partition count using consumer lag. Cap model concurrency, apply backpressure and measure provider quotas. Test burst traffic, broker loss, expired locks, replay and slow model calls with synthetic data before committing to capacity targets.

Use a single write region per claim. Replicate backups, encrypted evidence and permitted event streams to a standby region subject to data residency controls. Fence the old primary before promotion, reconcile outbox and receipts, validate evidence and audit versions, then redirect traffic. Establish recovery objectives from tested restores.

A Java or Spring integration can consume versioned Kafka contracts through a schema registry, or call a private REST adapter with mTLS and scoped service credentials. Map external policy and claim IDs to internal IDs in an idempotent inbox. Reject incompatible schemas and route failures to quarantine. Require officer-approved audited records for settlement export. Add a decision outbox event in the same transaction before enabling that export. No Java adapter or cloud resources are deployed here.
