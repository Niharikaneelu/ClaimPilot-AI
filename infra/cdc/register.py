"""Configure the isolated demo. Never run against the polling database."""

import json
import os
import time
from pathlib import Path

import httpx
import psycopg2

URL = "http://connect:8083/connectors/claimpilot-outbox"


def setup():
    if os.environ.get("CDC_DEMO") != "1" or os.environ["DB_NAME"] != "cp_demo":
        raise SystemExit("Expected isolated CDC database")
    with (
        psycopg2.connect(
            host="postgres",
            dbname="cp_demo",
            user="cp_demo",
            password=os.environ["DB_PASSWORD"],
        ) as conn,
        conn.cursor() as cur,
    ):
        cur.execute("SHOW wal_level")
        if cur.fetchone()[0] != "logical":
            raise SystemExit("Logical decoding is not enabled")
        cur.execute("SELECT 1 FROM pg_roles WHERE rolname='cp_capture'")
        if not cur.fetchone():
            cur.execute(
                "CREATE ROLE cp_capture LOGIN REPLICATION PASSWORD %s",
                (os.environ["CDC_READER_PASSWORD"],),
            )
        cur.execute("GRANT USAGE ON SCHEMA public TO cp_capture")
        cur.execute("GRANT SELECT ON public.cp_outbox TO cp_capture")
        cur.execute("SELECT 1 FROM pg_publication WHERE pubname='cp_outbox_inserts'")
        if not cur.fetchone():
            cur.execute(
                "CREATE PUBLICATION cp_outbox_inserts FOR TABLE public.cp_outbox "
                "WITH (publish='insert')"
            )
    config = json.loads(Path(__file__).with_name("connector.json").read_text())
    with httpx.Client(trust_env=False, timeout=12) as client:
        deadline = time.monotonic() + 180
        while time.monotonic() < deadline:
            try:
                result = client.put(URL + "/config", json=config)
                if result.is_success:
                    break
                if result.status_code == 400:
                    raise SystemExit(
                        "Invalid connector configuration. Check Connect logs locally."
                    )
            except httpx.TransportError:
                pass
            time.sleep(3)
        else:
            raise SystemExit("Kafka Connect was not ready in time")
        for _ in range(60):
            response = client.get(URL + "/status")
            if response.is_success:
                state = response.json()
                tasks = [t["state"] for t in state["tasks"]]
                if "FAILED" in tasks or state["connector"]["state"] == "FAILED":
                    raise SystemExit(
                        "Debezium failed to start. Check Connect logs locally."
                    )
                if tasks == ["RUNNING"] and state["connector"]["state"] == "RUNNING":
                    print("Debezium PostgreSQL connector and task running")
                    return
            time.sleep(2)
    raise SystemExit("Connector has no running task")


if __name__ == "__main__":
    setup()
