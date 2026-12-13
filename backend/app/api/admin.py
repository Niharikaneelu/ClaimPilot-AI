from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from backend.app.core.auth import require_roles
from backend.app.core.database import get_db
from backend.app.core.mongodb import mongo_db, mongo_client
from backend.app.core.redis_client import redis_client

from backend.app.models.claim import Claim
from backend.app.models.user import User
from backend.app.models.policy import Policy
from backend.app.models.decision import ClaimDecision


router = APIRouter(
    prefix="/api/admin",
    tags=["Administration"]
)


@router.get("/analytics")
def get_admin_analytics(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("ADMIN"))
):

    total_claims = db.query(
        func.count(Claim.id)
    ).scalar() or 0

    status_distribution = [
        {
            "status": status,
            "count": count
        }
        for status, count in db.query(
            Claim.status,
            func.count(Claim.id)
        ).group_by(Claim.status).all()
    ]

    status_counts = {
        item["status"]: item["count"]
        for item in status_distribution
    }

    claim_type_distribution = [
        {
            "claim_type": claim_type,
            "count": count
        }
        for claim_type, count in db.query(
            Claim.claim_type,
            func.count(Claim.id)
        ).group_by(Claim.claim_type).all()
    ]

    total_users = db.query(
        func.count(User.id)
    ).scalar() or 0

    active_users = db.query(
        func.count(User.id)
    ).filter(
        User.is_active.is_(True)
    ).scalar() or 0

    user_distribution = [
        {
            "role": role,
            "count": count
        }
        for role, count in db.query(
            User.role,
            func.count(User.id)
        ).group_by(User.role).all()
    ]

    total_policies = db.query(
        func.count(Policy.policy_number)
    ).scalar() or 0

    total_decisions = db.query(
        func.count(ClaimDecision.id)
    ).scalar() or 0

    total_submitted_amount = db.query(
        func.sum(Claim.claim_amount)
    ).scalar() or 0

    total_approved_amount = db.query(
        func.sum(ClaimDecision.approved_amount)
    ).filter(
        ClaimDecision.decision == "APPROVE"
    ).scalar() or 0

    decision_distribution = [
        {
            "decision": decision,
            "count": count
        }
        for decision, count in db.query(
            ClaimDecision.decision,
            func.count(ClaimDecision.id)
        ).group_by(ClaimDecision.decision).all()
    ]

    start_date = (
        datetime.now(timezone.utc)
        .replace(hour=0, minute=0, second=0, microsecond=0)
        - timedelta(days=29)
    )

    daily_claims = db.query(
        func.date(
            func.timezone("UTC", Claim.created_at)
        ),
        func.count(Claim.id)
    ).filter(
        Claim.created_at >= start_date
    ).group_by(
        func.date(
            func.timezone("UTC", Claim.created_at)
        )
    ).all()

    daily_counts = {
        str(day): count
        for day, count in daily_claims
    }

    claim_volume = []

    for offset in range(30):

        day = (
            start_date + timedelta(days=offset)
        ).date().isoformat()

        claim_volume.append({
            "date": day,
            "count": daily_counts.get(day, 0)
        })

    officer_activity = []

    officers = db.query(User).filter(
        User.role == "OFFICER"
    ).all()

    officer_decisions = dict(
        db.query(
            ClaimDecision.reviewer_id,
            func.count(ClaimDecision.id)
        ).group_by(
            ClaimDecision.reviewer_id
        ).all()
    )

    for officer in officers:

        officer_activity.append({
            "officer_id": officer.id,
            "officer_name": officer.full_name,
            "decisions_recorded": officer_decisions.get(
                officer.id, 0
            ),
            "is_active": officer.is_active
        })

    officer_activity.sort(
        key=lambda item: item["decisions_recorded"],
        reverse=True
    )

    return {
        "generated_at": datetime.now(timezone.utc),

        "summary": {
            "total_claims": total_claims,
            "pending_reviews": status_counts.get(
                "PENDING_REVIEW", 0
            ),
            "information_required": status_counts.get(
                "INFORMATION_REQUIRED", 0
            ),
            "escalated_claims": status_counts.get(
                "ESCALATED", 0
            ),
            "approved_claims": status_counts.get(
                "APPROVED", 0
            ),
            "rejected_claims": status_counts.get(
                "REJECTED", 0
            ),
            "settled_claims": status_counts.get(
                "SETTLED", 0
            ),
            "total_users": total_users,
            "active_users": active_users,
            "total_policies": total_policies,
            "total_decisions": total_decisions,
            "total_submitted_amount": float(
                total_submitted_amount
            ),
            "total_approved_amount": float(
                total_approved_amount
            )
        },

        "status_distribution": status_distribution,
        "claim_type_distribution": claim_type_distribution,
        "user_distribution": user_distribution,
        "decision_distribution": decision_distribution,
        "claim_volume": claim_volume,
        "officer_activity": officer_activity
    }


@router.get("/ai-analytics")
def get_ai_analytics(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("ADMIN"))
):

    claim_ids = [
        claim_id
        for (claim_id,) in db.query(Claim.id).all()
    ]

    collection = mongo_db.claim_analysis_history

    pipeline = [
        {
            "$match": {
                "claim_id": {"$in": claim_ids}
            }
        },
        {
            "$sort": {
                "claim_id": 1,
                "analysis_version": -1
            }
        },
        {
            "$group": {
                "_id": "$claim_id",
                "latest": {"$first": "$$ROOT"}
            }
        },
        {
            "$replaceRoot": {
                "newRoot": "$latest"
            }
        }
    ]

    latest_analyses = list(
        collection.aggregate(pipeline)
    )

    risk_counts = {}
    recommendation_counts = {}

    scores = []
    flagged_claims = 0
    manual_reviews = 0
    successful_policy_analyses = 0
    document_count = 0

    estimated_payable_total = 0

    for analysis in latest_analyses:

        fraud = analysis.get("fraud_result") or {}
        evidence = analysis.get("evidence_result") or {}
        policy = analysis.get("policy_result") or {}
        intelligence = analysis.get("policy_intelligence") or {}

        risk_level = fraud.get(
            "risk_level"
        ) or "UNKNOWN"

        risk_counts[risk_level] = (
            risk_counts.get(risk_level, 0) + 1
        )

        recommendation = analysis.get(
            "recommendation"
        ) or "UNKNOWN"

        recommendation_counts[recommendation] = (
            recommendation_counts.get(
                recommendation, 0
            ) + 1
        )

        risk_score = analysis.get("risk_score")

        if isinstance(risk_score, (int, float)):
            scores.append(float(risk_score))

        if (
            risk_level in {"HIGH", "MEDIUM"}
            or recommendation == "FRAUD_REVIEW"
        ):
            flagged_claims += 1

        if analysis.get("requires_human_review"):
            manual_reviews += 1

        if intelligence.get("status") == "ANALYZED":
            successful_policy_analyses += 1

        document_count += evidence.get(
            "document_count"
        ) or 0

        payable = policy.get("estimated_payable")

        if isinstance(payable, (int, float)):
            estimated_payable_total += payable

    total_analysis_versions = collection.count_documents({
        "claim_id": {"$in": claim_ids}
    })

    return {
        "generated_at": datetime.now(timezone.utc),

        "summary": {
            "analyzed_claims": len(latest_analyses),
            "unanalyzed_claims": (
                len(claim_ids) - len(latest_analyses)
            ),
            "total_analysis_versions": total_analysis_versions,
            "flagged_claims": flagged_claims,
            "manual_reviews_required": manual_reviews,
            "successful_policy_analyses": successful_policy_analyses,
            "average_risk_score": (
                round(sum(scores) / len(scores), 4)
                if scores else None
            ),
            "documents_in_latest_assessments": document_count,
            "estimated_payable_total": round(
                estimated_payable_total, 2
            )
        },

        "risk_distribution": [
            {
                "risk_level": level,
                "count": count
            }
            for level, count in risk_counts.items()
        ],

        "recommendation_distribution": [
            {
                "recommendation": recommendation,
                "count": count
            }
            for recommendation, count
            in recommendation_counts.items()
        ],

        "method": "LATEST_ANALYSIS_PER_CLAIM",

        "disclaimer": (
            "Risk screening indicators are not confirmed fraud. "
            "Estimated payable amounts are provisional and "
            "do not represent approved payments."
        )
    }


@router.get("/system-health")
def get_system_health(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("ADMIN"))
):

    services = {
        "fastapi": "HEALTHY"
    }

    try:

        db.execute(text("SELECT 1"))
        services["postgresql"] = "HEALTHY"

    except Exception:

        db.rollback()
        services["postgresql"] = "UNAVAILABLE"

    try:

        mongo_client.admin.command("ping")
        services["mongodb"] = "HEALTHY"

    except Exception:

        services["mongodb"] = "UNAVAILABLE"

    try:

        services["redis"] = (
            "HEALTHY"
            if redis_client.ping()
            else "UNAVAILABLE"
        )

    except Exception:

        services["redis"] = "UNAVAILABLE"

    overall_status = (
        "HEALTHY"
        if all(
            status == "HEALTHY"
            for status in services.values()
        )
        else "DEGRADED"
    )

    return {
        "status": overall_status,
        "checked_at": datetime.now(timezone.utc),
        "services": services,
        "note": (
            "These checks verify basic database connectivity. "
            "See the ClaimPilot AI Grafana dashboard for Kafka lag and worker outcomes."
        )
    }
