"""Executed inside the demo API by probe_live.py."""

import hashlib
import json
import os
import re
import sys
import time
import httpx
import psycopg2
from psycopg2 import sql

n = os.environ["CP_PROBE_NAME"]
if not re.fullmatch("cpcheck_[0-9a-f]{10}", n):
    raise SystemExit("Invalid identifier")
url = "http://" + n.replace("_", "-") + ":8083"
plugin = "io.debezium.connector.postgresql.PostgresConnector"
action = sys.argv[1]
client = httpx.Client(timeout=10, trust_env=False)
if action == "check":
    for attempt in range(85):
        try:
            plugins = client.get(url + "/connector-plugins").raise_for_status().json()
            if any(p["class"] == plugin for p in plugins):
                print("Debezium PostgreSQL plugin ready")
                sys.exit(0)
            raise SystemExit("Missing PostgreSQL plugin")
        except httpx.HTTPError as error:
            if attempt in {10, 40, 80}:
                print("Waiting for Connect:", str(error)[:140], file=sys.stderr, flush=True)
            time.sleep(1)
    raise SystemExit("Connect unavailable")

conn = psycopg2.connect(
    host="postgres",
    dbname=os.environ["DB_NAME"],
    user=os.environ["DB_USER"],
    password=os.environ["DB_PASSWORD"],
    connect_timeout=8,
)
conn.autocommit = True
cur = conn.cursor()
cur.execute("SET lock_timeout='4s'")


def one(q, args=None):
    cur.execute(q, args)
    return cur.fetchone()[0]


if action == "digest":
    h = hashlib.sha256()
    cur.execute("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1")
    for (table,) in cur.fetchall():
        h.update(table.encode())
        cur.execute(
            sql.SQL(
                "SELECT md5(row_to_json(t)::text) FROM public.{} t ORDER BY 1"
            ).format(sql.Identifier(table))
        )
        for (row,) in cur:
            h.update(row.encode())
    print(h.hexdigest())
elif action == "settings":
    print(one("SHOW wal_level"))
elif action == "enable":
    checks = [
        "SELECT source='default' AND setting='replica' FROM pg_settings WHERE name='wal_level'",
        "SELECT NOT EXISTS(SELECT FROM pg_replication_slots)",
        "SELECT NOT EXISTS(SELECT FROM cp_outbox WHERE published IS NULL)",
        "SELECT NOT EXISTS(SELECT FROM claims WHERE status='PROCESSING')",
        "SELECT NOT EXISTS(SELECT FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND state IN ('active','idle in transaction'))",
    ]
    if not all(one(q) for q in checks):
        raise SystemExit("Busy or unexpected configuration. No restart.")
    cur.execute("ALTER SYSTEM SET wal_level='logical'")
elif action == "restore":
    if one("SELECT count(*) FROM pg_replication_slots WHERE slot_type='logical'"):
        raise SystemExit("Cannot reset while a logical slot exists")
    cur.execute("ALTER SYSTEM RESET wal_level")
elif action == "cleanup":
    if one("SELECT count(*) FROM pg_replication_slots WHERE slot_name=%s", (n,)):
        cur.execute("SELECT pg_drop_replication_slot(%s)", (n,))
    cur.execute(f"DROP PUBLICATION IF EXISTS {n}")
    cur.execute(f"DROP TABLE IF EXISTS {n}.events")
    cur.execute(f"DROP SCHEMA IF EXISTS {n}")
    cur.execute(f"DROP ROLE IF EXISTS {n}")
    print("Temporary slot, publication, table, schema and role removed")
elif action == "topic":
    from confluent_kafka.admin import AdminClient, NewTopic

    topic = f"claimpilot_test.{n}.events"
    broker = {"bootstrap.servers": "kafka:9092"}
    spec = NewTopic(
        topic,
        num_partitions=1,
        replication_factor=1,
        config={"retention.ms": "86400000", "segment.ms": "3600000"},
    )
    admin = AdminClient(broker)
    admin.create_topics([spec])[topic].result(timeout=20)
    print("Created separate test topic:", topic)
elif action == "verify":
    from confluent_kafka import Consumer
    if one("SHOW wal_level") != "logical":
        raise SystemExit("Logical decoding unavailable")
    topic = f"claimpilot_test.{n}.events"
    broker = {"bootstrap.servers": "kafka:9092"}
    secret = os.environ["CP_PROBE_PASSWORD"]
    conn.autocommit = False
    with conn:
        cur.execute(f"CREATE SCHEMA {n}")
        cur.execute(
            f"CREATE TABLE {n}.events(id int PRIMARY KEY, marker text NOT NULL)"
        )
        expiry = one("SELECT (now()+interval '10 minutes')::text")
        cur.execute(
            f"CREATE ROLE {n} LOGIN REPLICATION VALID UNTIL %s PASSWORD %s",
            (expiry, secret),
        )
        cur.execute(f"GRANT USAGE ON SCHEMA {n} TO {n}")
        cur.execute(f"GRANT SELECT ON {n}.events TO {n}")
        cur.execute(
            f"CREATE PUBLICATION {n} FOR TABLE {n}.events WITH (publish='insert')"
        )
    conn.autocommit = True
    cfg = {
        "connector.class": plugin,
        "tasks.max": "1",
        "database.hostname": "postgres",
        "database.port": "5432",
        "database.dbname": os.environ["DB_NAME"],
        "database.user": n,
        "database.password": "${env:CP_PROBE_PASSWORD}",
        "plugin.name": "pgoutput",
        "slot.name": n,
        "publication.name": n,
        "publication.autocreate.mode": "disabled",
        "table.include.list": n + r"\.events",
        "topic.prefix": "claimpilot_test",
        "snapshot.mode": "no_data",
        "slot.drop.on.stop": "true",
        "max.queue.size": "256",
        "max.batch.size": "64",
    }
    endpoint = url + "/connectors/" + n
    resp = client.put(endpoint + "/config", json=cfg, timeout=35)
    if not resp.is_success:
        raise SystemExit(
            "Registration failed: "
            + str(resp.status_code)
            + " "
            + resp.text.replace(secret, "***")[:350]
        )
    for _ in range(35):
        state = client.get(endpoint + "/status").raise_for_status().json()
        tasks = [t["state"] for t in state["tasks"]]
        if "FAILED" in tasks:
            raise SystemExit(
                state["tasks"][0].get("trace", "").replace(secret, "***")[:450]
            )
        if tasks == ["RUNNING"] and one(
            "SELECT EXISTS(SELECT FROM pg_replication_slots WHERE slot_name=%s AND active AND plugin='pgoutput')",
            (n,),
        ):
            break
        time.sleep(1)
    else:
        raise SystemExit("No active pgoutput stream")
    print("Debezium RUNNING, active pgoutput slot, snapshots disabled", flush=True)
    conn.autocommit = False
    cur.execute(f"INSERT INTO {n}.events VALUES (1,'rollback')")
    conn.rollback()
    cur.execute(f"INSERT INTO {n}.events VALUES (2,'committed')")
    conn.commit()
    consumer = Consumer(
        {
            **broker,
            "group.id": n,
            "enable.auto.commit": False,
            "auto.offset.reset": "earliest",
        }
    )
    try:
        consumer.subscribe([topic])
        until = time.monotonic() + 35
        while time.monotonic() < until:
            msg = consumer.poll(1)
            if not msg or msg.error():
                continue
            event = json.loads(msg.value())
            if (
                event["op"] != "c"
                or event["after"] != {"id": 2, "marker": "committed"}
                or event["source"]["schema"] != n
                or not event["source"]["lsn"]
            ):
                raise SystemExit("Unexpected change event")
            print(
                "PASS",
                topic,
                "offset",
                msg.offset(),
                "WAL LSN",
                event["source"]["lsn"],
                "committed insert captured, rolled-back insert absent",
            )
            break
        else:
            raise SystemExit("No change captured before timeout")
    finally:
        consumer.close()
