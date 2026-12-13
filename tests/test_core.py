from types import SimpleNamespace
from unittest.mock import MagicMock, patch
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.core.auth import get_current_user
from backend.app.core.permissions import check_claim_access
from backend.app.services.kafka_producer import Event, publish_claim_event, send
from backend.app.services import kafka_consumer as worker
from backend.app.services import claim_processor as processor
from backend.app.schemas.review import ReviewRequest
from fastapi import HTTPException


def test_owner():
    with pytest.raises(HTTPException) as caught:
        check_claim_access(
            SimpleNamespace(owner_id="a"), SimpleNamespace(role="POLICYHOLDER", id="b")
        )
    assert caught.value.status_code == 404


@pytest.mark.parametrize("role", ["ADMIN", "POLICYHOLDER"])
def test_officer_only(role):
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(role=role)
    try:
        response = TestClient(app).post(
            "/api/claims/1/review",
            json={
                "decision": "REJECT",
                "reason": "missing evidence",
                "analysis_version": 1,
            },
        )
        assert response.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_no_amount():
    with pytest.raises(ValueError):
        ReviewRequest(decision="APPROVE", reason="review completed", analysis_version=1)


def test_outbox_transaction():
    engine = create_engine("sqlite://")
    Event.__table__.create(engine)
    with Session(engine) as db:
        publish_claim_event(db, "a")
        db.flush()
        db.rollback()
        assert db.query(Event).count() == 0
        key = publish_claim_event(db, "b")
        db.commit()
        assert db.get(Event, key).payload["claim_id"] == "b"


def test_replay_skips_model():
    with (
        patch.object(processor, "SessionLocal") as session,
        patch.object(processor, "redis_client"),
        patch.object(processor, "claim_workflow") as graph,
    ):
        db = session.return_value.__enter__.return_value
        db.get.side_effect = [SimpleNamespace(status="PENDING_REVIEW"), object()]
        assert processor.process_claim("c", True, "delivered")["status"] == "DUPLICATE"
        graph.invoke.assert_not_called()


def test_no_ack():
    broker = MagicMock()
    broker.flush.return_value = 1
    with pytest.raises(RuntimeError):
        send(broker, "test", "key", {})


def test_dlq():
    msg = MagicMock()
    msg.value.return_value = b"invalid"
    with (
        patch.object(worker.time, "sleep") as sleep,
        patch.object(worker, "send") as send_mock,
    ):
        worker.handle(msg, None)
        assert sleep.call_count == 2
        assert send_mock.call_args.args[1] == "claims.dlq"
        assert "invalid" not in str(send_mock.call_args)


@pytest.mark.parametrize("status", ["APPROVED", "REJECTED", "SETTLED"])
def test_final_immutable(status):
    with (
        patch.object(processor, "SessionLocal") as session,
        patch.object(processor, "redis_client"),
        patch.object(processor, "claim_workflow") as graph,
    ):
        db = session.return_value.__enter__.return_value
        db.get.return_value.status = status
        assert processor.process_claim("c", True)["status"] == "FINALIZED"
        graph.invoke.assert_not_called()
        db.commit.assert_not_called()


def test_ai_recommendation_nonbinding():
    with (
        patch.object(processor, "SessionLocal") as session,
        patch.object(processor, "redis_client"),
        patch.object(processor, "claim_workflow") as graph,
        patch.object(processor, "set_claim_progress"),
        patch.object(processor, "save_analysis_history"),
    ):
        db = session.return_value.__enter__.return_value
        claim = db.get.return_value
        claim.status = "SUBMITTED"
        graph.invoke.return_value = {"recommendation": "APPROVED"}
        processor.process_claim("c", True)
        assert claim.status == "PENDING_REVIEW"
        assert db.merge.call_args.args[0].requires_human_review is True
