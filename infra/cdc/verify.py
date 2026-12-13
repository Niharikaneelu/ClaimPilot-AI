"""Small, repeatable CDC demonstration using only synthetic records."""

import json
import os
import time
import sys
from uuid import uuid4

import httpx
from sqlalchemy import text
from confluent_kafka import Consumer

from backend.app.core.database import SessionLocal
from backend.app.services.kafka_producer import Event, Receipt
from backend.app.models.claim import Claim
from backend.app.models.analysis import ClaimAnalysis
from register import URL


def check():
    state = httpx.get(URL + "/status", trust_env=False).raise_for_status().json()
    tasks = [task["state"] for task in state["tasks"]]
    print("Debezium:", state["connector"]["state"], "Tasks:", tasks, flush=True)
    if state["connector"]["state"] != "RUNNING" or tasks != ["RUNNING"]:
        raise SystemExit("Connector unavailable")
    for _ in range(50):
        with SessionLocal() as db:
            active = db.scalar(
                text(
                    "SELECT active FROM pg_replication_slots WHERE slot_name='cp_outbox_slot' "
                    "AND plugin='pgoutput' AND database=current_database()"
                )
            )
            if active:
                print(
                    "PostgreSQL logical replication slot active (pgoutput)", flush=True
                )
                return
        time.sleep(2)
    raise SystemExit("Waiting for an active WAL replication slot timed out")


def verify():
    from backend.app.services.kafka_producer import publish_claim_event
    from backend.app.models.policy import Policy
    from datetime import date

    claim_id = str(uuid4())
    consumer = Consumer(
        {
            "bootstrap.servers": "kafka:9092",
            "group.id": "cp-proof-" + claim_id,
            "enable.auto.commit": False,
            "auto.offset.reset": "earliest",
        }
    )
    try:
        consumer.subscribe(["claims.submitted"])
        with SessionLocal() as db:
            cancelled = publish_claim_event(db, claim_id)
            db.flush()
            db.rollback()
        with SessionLocal.begin() as db:
            policy = "CDC-" + claim_id
            db.add(
                Policy(
                    policy_number=policy,
                    policy_type="MOTOR",
                    policyholder_name="Synthetic",
                    coverage_limit=500000,
                    deductible=5000,
                    start_date=date(2026, 1, 1),
                    end_date=date(2026, 12, 31),
                    covered_events=["collision"],
                    exclusions=[],
                    required_documents=["Repair estimate"],
                    is_active=True,
                )
            )
            db.add(
                Claim(
                    id=claim_id,
                    policy_number=policy,
                    claimant_name="Synthetic",
                    claim_type="MOTOR",
                    claim_amount=45000,
                    description="Synthetic collision test with incomplete evidence.",
                    status="SUBMITTED",
                )
            )
            event_id = publish_claim_event(db, claim_id)
        print("Committed synthetic claim and event:", event_id, flush=True)
        deadline = time.monotonic() + 90
        while time.monotonic() < deadline:
            message = consumer.poll(1)
            if message is None or message.error():
                continue
            payload = json.loads(message.value())
            if payload["event_id"] == cancelled:
                raise SystemExit("Rolled-back event appeared in Kafka")
            if payload["event_id"] != event_id:
                continue
            if message.key().decode() != event_id or payload["claim_id"] != claim_id:
                raise SystemExit("Unexpected Kafka key or payload")
            print(
                "Kafka claims.submitted received matching event at offset",
                message.offset(),
                flush=True,
            )
            break
        else:
            raise SystemExit("Timed out waiting for committed Kafka event")
    finally:
        consumer.close()
    for _ in range(45):
        with SessionLocal() as db:
            if db.get(Receipt, event_id):
                row = db.get(Event, event_id)
                assessment = db.get(ClaimAnalysis, claim_id)
                if row.published or db.get(Event, cancelled):
                    raise SystemExit("Unexpected relay activity or rollback failure")
                if (
                    db.get(Claim, claim_id).status != "PENDING_REVIEW"
                    or not assessment.requires_human_review
                ):
                    raise SystemExit("Human review invariant failed")
                print(
                    "PASS: worker receipt saved, PENDING_REVIEW, human review required."
                )
                return
        time.sleep(2)
    raise SystemExit("No worker receipt within 90 seconds")


if __name__ == "__main__":
    if os.getenv("CDC_DEMO") != "1" or os.getenv("DB_NAME") != "cp_demo":
        raise SystemExit("Expected isolated claimpilot-cdc stack")
    check()
    if sys.argv[1:] == ["test"]:
        verify()
