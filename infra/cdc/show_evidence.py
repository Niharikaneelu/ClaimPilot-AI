"""Display one historical synthetic Debezium event. No writes to Kafka or SQL."""

import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

TOPIC = "claimpilot_test.cpcheck_5a8b28bbd9.events"


def read_event():
    from confluent_kafka import Consumer, TopicPartition

    consumer = Consumer({
        "bootstrap.servers": "kafka:9092",
        "group.id": "cp-evidence-readonly",
        "enable.auto.commit": False,
        "enable.auto.offset.store": False,
        "allow.auto.create.topics": False,
        "auto.offset.reset": "error",
    })
    try:
        partition = TopicPartition(TOPIC, 0, 0)
        low, high = consumer.get_watermark_offsets(partition, timeout=6)
        if low != 0 or high < 1:
            raise SystemExit("Original record unavailable. Use the saved test evidence.")
        consumer.assign([partition])
        msg = consumer.poll(6)
        if msg is None or msg.error() or msg.offset() != 0:
            raise SystemExit("Cannot read test offset 0. No result verified.")
        return json.loads(msg.value()), high
    finally:
        consumer.close()


def show(event, high, origin):
    src = event["source"]
    if not (
        src["connector"] == "postgresql"
        and src["schema"] == "cpcheck_5a8b28bbd9"
        and src["table"] == "events"
        and src["lsn"] == 27293992
        and event["op"] == "c"
        and event["after"] == {"id": 2, "marker": "committed"}
        and str(src.get("snapshot")).lower() == "false"
    ):
        raise SystemExit("Unexpected event. No verification claimed.")
    when = datetime.fromtimestamp(src["ts_ms"] / 1000, timezone.utc)
    print("ClaimPilot AI   /   PostgreSQL change data capture")
    print("Source:", origin)
    print("Historical test event. Connector stopped after verification.")
    print()
    print("Kafka topic       ", TOPIC)
    print("Partition / offset 0 / 0")
    print("Connector          Debezium", src["version"], "for PostgreSQL")
    print("Source time       ", when.isoformat(timespec="seconds"))
    print("WAL position (LSN)", src["lsn"])
    print("Snapshot          ", src["snapshot"])
    print("Operation         ", event["op"], "(INSERT)")
    print("Row after insert  ", json.dumps(event["after"]))
    if high == 1:
        print("Only record at capture: committed row 2. No rolled-back row 1.")


if __name__ == "__main__":
    if sys.argv[1:] == ["--read"] and sys.argv[0] == "-":
        event, high = read_event()
        print(json.dumps({"event": event, "end_offset": high}))
    else:
        archive = Path(__file__).with_name("test-event.json")
        if sys.argv[1:] == ["--offline"]:
            data = json.loads(archive.read_text(encoding="utf8"))
            show(data["event"], data["end_offset"], "Saved Kafka excerpt (offline)")
        else:
            result = subprocess.run(
                ["docker", "exec", "-i", "claimpilot-demo-api-1", "python", "-", "--read"],
                input=Path(__file__).read_bytes(), stdout=subprocess.PIPE, timeout=25,
            )
            if result.returncode:
                raise SystemExit("Kafka read failed. Try --offline for the saved excerpt.")
            data = json.loads(result.stdout)
            event = data["event"]
            show(event, data["end_offset"], "Kafka (read-only, original test topic)")
            if sys.argv[1:] == ["--save"]:
                keys = ("connector", "schema", "table", "lsn", "ts_ms", "version", "snapshot")
                excerpt = {
                    "event": {"source": {k: event["source"][k] for k in keys},
                              "op": event["op"], "after": event["after"]},
                    "end_offset": data["end_offset"],
                }
                with archive.open("x", encoding="utf8") as file:
                    json.dump(excerpt, file, indent=2)
