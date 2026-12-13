"""Run once with Python on the Docker host. Requires a quiet restart window."""

import os
import secrets
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PG = "claimpilot-demo-postgres-1"
API = "claimpilot-demo-api-1"
NAME = "cpcheck_" + secrets.token_hex(5)
ENV = dict(os.environ, CP_PROBE_NAME=NAME, CP_PROBE_PASSWORD=secrets.token_hex(32))


def docker(*args, data=None, limit=90):
    proc = subprocess.run(
        ["docker", *args],
        input=data,
        env=ENV,
        timeout=limit,
        check=True,
        stdout=subprocess.PIPE,
        text=True,
        encoding="utf8",
        errors="replace",
    )
    return proc.stdout.strip()


def api(action):
    return docker(
        "exec",
        "-i",
        "-e",
        "CP_PROBE_PASSWORD",
        "-e",
        "CP_PROBE_NAME",
        API,
        "python",
        "-",
        action,
        data=(HERE / "probe_inside.py").read_text(encoding="utf8"),
        limit=145,
    )


def restart():
    docker("restart", "-t", "45", PG)
    for _ in range(45):
        try:
            docker("exec", PG, "pg_isready", "-q")
            return
        except subprocess.CalledProcessError:
            pass
        time.sleep(1)
    raise RuntimeError("PostgreSQL not ready")


def main():
    print("Temporary test identifier:", NAME, flush=True)
    docker(
        "run",
        "--rm",
        "-d",
        "--name",
        NAME,
        "--network",
        "claimpilot-demo_default",
        "--network-alias",
        NAME.replace("_", "-"),
        "--memory=352m",
        "--memory-swap=352m",
        "--cpus=0.8",
        "--pids-limit=160",
        "--tmpfs",
        "/tmp:rw,size=32m,mode=1777",
        "-e",
        "CP_PROBE_PASSWORD",
        "--entrypoint",
        "/bin/bash",
        "quay.io/debezium/connect:3.2",
        "-c",
        (HERE / "probe_worker.sh").read_text(encoding="utf8"),
    )
    changed = False
    prepared = False
    try:
        time.sleep(12)
        diagnostic = subprocess.run(
            ["docker", "logs", "--tail", "8", NAME],
            capture_output=True, text=True, errors="replace", timeout=12,
        )
        for line in (diagnostic.stdout + diagnostic.stderr).splitlines():
            if "password" not in line.lower():
                print(line.replace(ENV["CP_PROBE_PASSWORD"], "***")[:190], flush=True)
        if docker("inspect", "-f", "{{.State.Running}}", NAME) != "true":
            raise RuntimeError("Temporary Connect process exited")
        print(api("check"), flush=True)
        if "--preflight" in sys.argv:
            return
        if sys.argv[1:] != ["--verify-with-restarts"]:
            raise SystemExit("Explicit --verify-with-restarts required")
        print(api("topic"), flush=True)
        before = api("digest")
        backup = docker(
            "exec",
            PG,
            "sh",
            "-ec",
            'umask 077; file="$PGDATA/$1.dump"; test ! -e "$file"; '
            'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f "$file"; '
            'pg_restore -l "$file" >/dev/null; echo "$file"',
            "sh",
            NAME,
        )
        print("Private archive verified inside postgres volume:", backup, flush=True)
        mode = api("settings")
        if mode == "replica":
            api("enable")
            changed = True
            restart()
        elif mode != "logical":
            raise RuntimeError("Unexpected WAL configuration")
        prepared = True
        print(api("verify"), flush=True)
    except Exception:
        logs = subprocess.run(["docker", "logs", "--tail", "120", NAME],
                              capture_output=True, text=True, errors="replace", timeout=12)
        lines = (logs.stdout + logs.stderr).splitlines()
        for line in [s for s in lines if "ERROR" in s or "Exception" in s or "Caused by" in s or "WARN" in s][-8:]+lines[-4:]:
            if "password" not in line.lower():
                print(line.replace(ENV["CP_PROBE_PASSWORD"], "***")[:230], flush=True)
        raise
    finally:
        try:
            docker("stop", "-t", "12", NAME)
        except subprocess.CalledProcessError:
            print("Check temporary container state:", NAME)
        if prepared:
            print(api("cleanup"), flush=True)
        if changed:
            api("restore")
            restart()
            if api("settings") != "replica":
                raise RuntimeError("Verify WAL configuration")
            print("Original WAL configuration restored.", flush=True)
        if prepared:
            if before != api("digest"):
                raise RuntimeError("Application records changed during verification")
            print("Original public table contents match before and after.", flush=True)


if __name__ == "__main__":
    main()
