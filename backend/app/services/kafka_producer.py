import json
import os
import time
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, JSON, DateTime, Integer, func
from confluent_kafka import Producer
from prometheus_client import Counter, Gauge, start_http_server
from backend.app.core.database import Base, SessionLocal


# Only identifiers and routing metadata belong in this durable queue.
class Event(Base):
    __tablename__ = "cp_outbox"
    id = Column(String(36), primary_key=True)
    payload = Column(JSON, nullable=False)
    created = Column(DateTime(timezone=True), server_default=func.now())
    published = Column(DateTime(timezone=True), index=True)
    attempts = Column(Integer, default=0)
    topic = Column(String(80), nullable=False)


class Receipt(Base):
    __tablename__ = "cp_receipts"
    id = Column(String(100), primary_key=True)
    processed = Column(DateTime(timezone=True), server_default=func.now())


def publish_claim_event(db, claim_id, event_type="CLAIM_SUBMITTED", document_id=None):
    key = str(uuid.uuid4())
    db.add(
        Event(
            id=key,
            topic="claims.submitted",
            payload={
                "event_id": key,
                "claim_id": claim_id,
                "event_type": event_type,
                "document_id": document_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )
    )
    return key


def send(producer, topic, key, payload):
    errors = []
    producer.produce(
        topic,
        key=key,
        value=json.dumps(payload).encode(),
        callback=lambda err, msg: errors.append(err) if err else None,
    )
    if producer.flush(7) or errors:
        raise RuntimeError("Kafka delivery unconfirmed")


def kafka():
    return Producer(
        {
            "bootstrap.servers": os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
            "enable.idempotence": True,
            "acks": "all",
            "message.timeout.ms": 5000,
        }
    )


def relay():
    producer = kafka()
    backlog = Gauge("cp_pending", "Unpublished events")
    failures = Counter("cp_publish_errors", "Delivery errors")
    start_http_server(9101)
    while True:
        delay = 1
        with SessionLocal.begin() as db:
            pending = db.query(Event).filter(Event.published.is_(None))
            backlog.set(pending.count())
            row = (
                pending.order_by(Event.created, Event.id)
                .with_for_update(skip_locked=True)
                .first()
            )
            if row:
                try:
                    send(producer, row.topic, row.payload["claim_id"], row.payload)
                    row.published = datetime.now(timezone.utc)
                    delay = 0
                except Exception:
                    failures.inc()
                    row.attempts += 1
                    delay = 2 ** min(5, row.attempts)
        time.sleep(delay)
