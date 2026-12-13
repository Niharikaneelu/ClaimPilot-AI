import json
import os
import logging

from dotenv import load_dotenv
from confluent_kafka import Consumer

from backend.app.services.claim_processor import process_claim

load_dotenv(".env", encoding="utf-8-sig")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger(__name__)


def run_consumer():

    consumer = Consumer({
        "bootstrap.servers": os.getenv(
            "KAFKA_BOOTSTRAP_SERVERS",
            "127.0.0.1:9092"
        ),
        "group.id": "claimpilot-ai-workers",
        "broker.address.family": "v4",
        "auto.offset.reset": "earliest",
        "enable.auto.commit": False,
        "max.poll.interval.ms": 900000
    })

    consumer.subscribe(["claims.submitted"])

    logger.info("ClaimPilot AI worker started")
    logger.info("Waiting for claim events...")

    try:
        while True:

            message = consumer.poll(1.0)

            if message is None:
                continue

            if message.error():
                logger.error("Kafka error: %s", message.error())
                continue

            event = json.loads(
                message.value().decode("utf-8")
            )

            claim_id = event["claim_id"]
            event_type = event["event_type"]

            logger.info(
                "Event %s received for claim %s",
                event_type, claim_id
            )

            if event_type == "CLAIM_SUBMITTED":

                result = process_claim(claim_id)

            elif event_type in [
                "DOCUMENT_ANALYZED",
                "CLAIM_REASSESSMENT_REQUESTED"
            ]:

                result = process_claim(
                    claim_id,
                    force=True
                )

            else:
                logger.warning(
                    "Unknown event type: %s", event_type
                )
                consumer.commit(
                    message=message,
                    asynchronous=False
                )
                continue

            consumer.commit(
                message=message,
                asynchronous=False
            )

            logger.info("Analysis completed: %s", result)

    except KeyboardInterrupt:
        logger.info("Worker stopped")

    except Exception:
        logger.exception("Worker processing failed")
        raise

    finally:
        consumer.close()


if __name__ == "__main__":
    run_consumer()
