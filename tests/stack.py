"""Run only inside a disposable Compose project, via the api container."""

import time
import secrets
import httpx
from backend.app.core.database import SessionLocal
from backend.app.models.policy import Policy
from backend.app.models.user import User
from backend.app.services.kafka_producer import publish_claim_event

with httpx.Client(base_url="http://edge", timeout=15) as web:
    for attempt in range(60):
        try:
            if web.get("/api/auth/me").status_code == 401:
                break
        except httpx.HTTPError:
            pass
        time.sleep(2)
    else:
        raise RuntimeError("Gateway unavailable")
    for prefix in ["shell", "customer", "officer", "admin"]:
        path = "/" if prefix == "shell" else "/" + prefix
        assert "/static/" + prefix + "/" in web.get(path).text, prefix
    login = {
        "email": secrets.token_hex(8) + "@example.com",
        "password": secrets.token_hex(20),
    }
    web.post(
        "/api/auth/register", json={**login, "full_name": "Synthetic Tester"}
    ).raise_for_status()
    token = (
        web.post("/api/auth/login", json=login)
        .raise_for_status()
        .json()["access_token"]
    )
    web.headers["Authorization"] = "Bearer " + token
    assert web.get("/api/workspace").json()["home"] == "/customer"
    assert web.get("/api/admin/analytics").status_code == 403
    with SessionLocal.begin() as db:
        user = db.query(User).filter_by(email=login["email"]).one()
        policy = db.get(Policy, "POL-2026-001")
        assert policy.owner_id is None
        policy.owner_id = user.id
        publish_claim_event(db, "missing-synthetic-claim")
    assert len(web.get("/api/policies").json()) == 1
    assert len(web.get("/api/policies").json()) == 1
    claim = (
        web.post(
            "/api/claims",
            json={
                "policy_number": "POL-2026-001",
                "claimant_name": "Synthetic Tester",
                "claim_type": "MOTOR",
                "claim_amount": "8000",
                "description": "Synthetic road accident",
            },
        )
        .raise_for_status()
        .json()
    )
    print("Portals, JWT, RBAC, policy access and submission passed", flush=True)
    for _ in range(45):
        time.sleep(2)
        status = web.get("/api/claims/" + claim["id"]).json()["status"]
        assert status not in {"APPROVED", "REJECTED", "SETTLED"}
        metrics = httpx.get("http://worker:9100/metrics").text
        if 'cp_consumed_total{result="dlq"}' in metrics and status == "PENDING_REVIEW":
            print("Kafka DLQ and pending review verified")
            break
    else:
        print([x for x in metrics.splitlines() if x.startswith("cp_consumed_total")])
        raise RuntimeError(status)

    from backend.app.core.security import hash_password

    endpoint = "/api/claims/" + claim["id"]
    decision = {
        "decision": "REJECT",
        "reason": "Synthetic officer test with incomplete evidence",
        "analysis_version": 1,
    }
    assert web.post(endpoint + "/review", json=decision).status_code == 403
    credentials = {"email": "reviewer@example.com", "password": secrets.token_hex(24)}
    with SessionLocal.begin() as db:
        db.add(User(full_name="Synthetic Reviewer", role="OFFICER",
                    email=credentials["email"], password_hash=hash_password(credentials["password"])))
    officer = web.post("/api/auth/login", json=credentials).raise_for_status().json()
    web.headers["Authorization"] = "Bearer " + officer["access_token"]
    current = web.get(endpoint + "/latest-analysis").raise_for_status().json()
    assert current["requires_human_review"] is True
    decision["analysis_version"] = current["analysis_version"] + 1
    assert web.post(endpoint + "/review", json=decision).status_code == 409
    decision["analysis_version"] = current["analysis_version"]
    reviewed = web.post(endpoint + "/review", json=decision).raise_for_status().json()
    assert reviewed["status"] == "REJECTED"
    assert web.post(endpoint + "/review", json=decision).status_code == 409
    assert web.post(endpoint + "/reassess").status_code == 409
    audit = web.get(endpoint + "/audit").raise_for_status().json()
    assert audit[0]["actor_id"] == officer["user_id"]
    assert audit[0]["details"]["analysis_version"] == current["analysis_version"]
    print("Officer authorization, stale review, finality and audit passed")
