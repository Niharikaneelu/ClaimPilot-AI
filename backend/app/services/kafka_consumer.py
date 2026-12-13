import json
import time
import os
import hashlib
from confluent_kafka import Consumer
from prometheus_client import Counter, Gauge, start_http_server
from backend.app.services.claim_processor import process_claim
from backend.app.services.kafka_producer import kafka, send

events = Counter("cp_consumed", "Worker outcomes", ["result"])
heartbeat = Gauge("cp_poll_timestamp", "Last poll time")


def handle(message, producer):
    raw = message.value() or b""
    for attempt in range(3):
        try:
            event = json.loads(raw)
            kind = event["event_type"]
            if kind not in {
                "CLAIM_SUBMITTED",
                "DOCUMENT_ANALYZED",
                "CLAIM_REASSESSMENT_REQUESTED",
            }:
                raise ValueError("Unknown event")
            if not all(
                isinstance(event[k], str) and 0 < len(event[k]) <= 36
                for k in ("claim_id", "event_id")
            ):
                raise ValueError("Invalid identifiers")
            result = process_claim(
                event["claim_id"],
                force=kind != "CLAIM_SUBMITTED",
                event_id=event["event_id"],
            )
            events.labels(result["status"]).inc()
            return
        except Exception as exc:
            reason = type(exc).__name__
            if attempt < 2:
                events.labels("retry").inc()
                time.sleep(2**attempt)
    key = hashlib.sha256(raw).hexdigest()
    send(
        producer,
        "claims.dlq",
        key,
        {
            "digest": key,
            "reason": reason,
            "topic": message.topic(),
            "partition": message.partition(),
            "offset": message.offset(),
        },
    )
    events.labels("dlq").inc()


def run_consumer():
    start_http_server(9100)
    consumer = Consumer(
        {
            "bootstrap.servers": os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
            "group.id": "claimpilot-ai-workers",
            "enable.auto.commit": False,
            "auto.offset.reset": "earliest",
            "max.poll.interval.ms": 2700000,
        }
    )
    producer = kafka()
    consumer.subscribe(["claims.submitted"])
    try:
        while True:
            message = consumer.poll(1)
            heartbeat.set_to_current_time()
            if message is None:
                continue
            if message.error():
                events.labels("broker_error").inc()
                continue
            handle(message, producer)
            consumer.commit(message=message, asynchronous=False)
    finally:
        consumer.close()


if __name__ == "__main__":
    run_consumer()
