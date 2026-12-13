# ClaimPilot AI log-based CDC demo

## Verified on the existing demo broker and database

On 13 December 2026, a temporary Debezium 3.2 standalone Kafka Connect worker captured a synthetic PostgreSQL insert on the existing ClaimPilot demo infrastructure. The test used a private schema and an insert-only publication. With data snapshots disabled, the consumer observed the committed marker at offset 0 on `claimpilot_test.cpcheck_5a8b28bbd9.events` (WAL LSN 27293992). The earlier rolled-back marker did not appear before it. The test topic has a 24-hour retention setting for records, so this evidence is a run record, not a permanent live feed.

The test removed its connector container, role, table, schema, publication and slot. PostgreSQL returned to its original `replica` WAL setting. Fingerprints of all public table contents matched before and after. The customer portal returned 200 and an unauthenticated profile request returned 401. Normal claims continue through the existing polling relay. No live claims were sent through Debezium.

The optional host runner is `python infra/cdc/probe_live.py --preflight` for a plugin check only. The `--verify-with-restarts` option is for a reserved maintenance window on this specific local demo project. It creates a private pg_dump archive in the database volume and briefly restarts PostgreSQL twice when switching from the default replica setting and back. Do not run during a demo, on production, or concurrently with another run. An interrupted run may require manual cleanup. Keep backups private.

## Separate experimental stack (not verified end to end)

The normal web application uses a polling relay. This separate Compose project replaces that relay with Debezium 3.2 and Kafka Connect. It uses its own PostgreSQL 16 database, Kafka broker, worker, Redis, MongoDB and API. No host ports, live Gemini credentials, customer documents or original database volumes are required.

## Run from PowerShell in the repository root

```powershell
.\cdc.ps1 start
.\cdc.ps1 check
.\cdc.ps1 test
```

In Command Prompt use `powershell -NoProfile -File .\cdc.ps1 test` after starting the project with the same command ending in `start`. The first start generates private credentials in the Git-ignored file `.env.cdc`. Keep it with the local volumes. Do not commit it or show it on screen.

Use `.\cdc.ps1 stop` when finished. This stops only the isolated project and retains its data. Use `.\cdc.ps1 start` to resume. The public web demo continues to run on its existing port.

## What to show

1. Run `.\cdc.ps1 check`. Both the connector and task should be RUNNING, with an active PostgreSQL replication slot.
2. Run `.\cdc.ps1 test`. The check creates synthetic data. It compares a committed outbox event with the actual record consumed from Kafka and checks the worker receipt, assessment and pending review state.
3. Explain why this matters. The application saves a claim and an event in one SQL transaction. Debezium reads committed inserts in the PostgreSQL write-ahead log (WAL). The API does not need to publish directly to Kafka.

```mermaid
flowchart LR
  A[Claim transaction] --> B[(PostgreSQL cp_outbox)]
  B -->|WAL via pgoutput| C[Debezium on Kafka Connect]
  C -->|claims.submitted| D[Kafka]
  D --> E[ClaimPilot worker]
  E --> F[(SQL receipt and pending review)]
  E --> G[(MongoDB assessment history)]
```

## Scope and trade-offs

The publication allows inserts on public.cp_outbox only. The capture role has replication privileges and SELECT on that table. It has no business need to stream claim descriptions, documents or user rows. Kafka Connect extracts the JSON payload and uses the event ID as key. This demo uses a single broker and the default single partition. A deployment with multiple partitions should use a claim-based key for ordering. The worker uses persistent receipts to handle redelivery.

The first connector run can snapshot the isolated table. Subsequent committed inserts stream from the replication slot. Connect stores source offsets in Kafka. The polling relay is absent, so its published timestamp stays empty. Check the connector, Kafka offsets and worker receipts instead. The bounded WAL retention setting protects disk space but a long outage can invalidate the slot. Reconcile events before resnapshotting.

Never start both publication paths on the same outbox. Migrating the live project would require a backup, planned database restart with logical decoding, a coordinated relay cutover and reconciliation of existing records. This demo does not perform that migration.
