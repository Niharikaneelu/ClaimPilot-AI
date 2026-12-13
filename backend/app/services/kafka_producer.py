import json
import os
import uuid

from datetime import datetime, timezone
from dotenv import load_dotenv
from confluent_kafka import Producer

load_dotenv(".env", encoding="utf-8-sig")


def publish_claim_event(
    claim_id: str,
    event_type: str = "CLAIM_SUBMITTED",
    document_id: str | None = None
):

    producer = Producer({
        "bootstrap.servers": os.getenv(
            "KAFKA_BOOTSTRAP_SERVERS",
            "127.0.0.1:9092"
        ),
        "broker.address.family": "v4",
        "acks": "all",
        "enable.idempotence": True,
        "message.timeout.ms": 5000
    })

    errors = []

    def delivery_report(error, message):
        if error:
            errors.append(str(error))

    event = {
        "event_id": str(uuid.uuid4()),
        "event_type": event_type,
        "claim_id": claim_id,
        "document_id": document_id,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

    producer.produce(
        topic="claims.submitted",
        key=claim_id,
        value=json.dumps(event).encode("utf-8"),
        callback=delivery_report
    )

    remaining = producer.flush(6)

    if remaining or errors:
        raise RuntimeError("Kafka event delivery failed")

    return event["event_id"]
