from decimal import Decimal, ROUND_HALF_UP


def money(value):
    return Decimal(str(value))


def rounded(value):
    return float(
        value.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        )
    )


def calculate_claim_benefit(analysis, scenario):

    policy = analysis.get("policy_result", {})
    evidence = analysis.get("evidence_result", {})
    claim = analysis.get("policyholder_recommendation", {})

    estimated = policy.get("estimated_payable")
    repair_cost = evidence.get("reference_amount")

    if repair_cost is None:
        repair_cost = claim.get("estimated_repair_cost")

    if estimated is None or policy.get("issues"):

        return {
            "status": "COVERAGE_REVIEW_REQUIRED",
            "message": "Insufficient information for benefit comparison."
        }

    if repair_cost is None:

        return {
            "status": "REPAIR_ESTIMATE_REQUIRED"
        }

    reimbursement = money(estimated)
    repair = money(repair_cost)

    additional_cost = money(
        scenario.claim_related_cost
    )

    ncb_loss = money(
        scenario.potential_ncb_loss
    )
    delay_days = scenario.additional_claim_delay_days

    if delay_days is None and scenario.additional_daily_waiting_cost > 0:
        return {
            "status": "DELAY_DURATION_REQUIRED",
            "message": "Provide additional waiting days to calculate waiting costs."
        }

    waiting_cost = (
        money(scenario.additional_daily_waiting_cost)
        * (delay_days or 0)
    )
    self_funded_cost = repair

    claim_route_cost = (
        max(Decimal("0"), repair - reimbursement)
        + additional_cost
        + ncb_loss
        + waiting_cost
    )

    net_benefit = self_funded_cost - claim_route_cost

    if net_benefit > 0:

        category = "POSITIVE_ESTIMATED_BENEFIT"

        recommendation = (
            "The claim has a positive estimated financial benefit. "
            "Confirm eligibility, inspection and repair authorization."
        )

    elif net_benefit == 0:

        category = "BREAK_EVEN"

        recommendation = (
            "The estimated financial costs are similar. "
            "Consider convenience, urgency and policy conditions."
        )

    else:

        category = "LOW_OR_NEGATIVE_BENEFIT"

        recommendation = (
            "Self-funded repair may cost less under the entered "
            "assumptions. Confirm claim reporting and inspection "
            "requirements before deciding."
        )

    return {
        "status": "CALCULATED",
        "category": category,
        "repair_cost": rounded(repair),
        "potential_reimbursement": rounded(reimbursement),
        "claim_related_cost": rounded(additional_cost),
        "potential_ncb_loss": rounded(ncb_loss),
        "self_funded_cost": rounded(self_funded_cost),
        "claim_route_cost": rounded(claim_route_cost),
        "net_claim_benefit": rounded(net_benefit),
        "recommendation": recommendation,
        "provisional": True,
        "additional_claim_delay_days": delay_days,
        "additional_waiting_cost": rounded(waiting_cost),
        "disclaimer": (
            "Scenario comparison only. Actual reimbursement depends "
            "on insurer verification and applicable policy terms."
        )
    }


def compare_transport(scenario):

    if scenario.transport_days is None:

        return {
            "status": "DURATION_REQUIRED",
            "options": []
        }

    days = scenario.transport_days
    options = []

    costs = {
        "TAXI": scenario.taxi_daily_cost,
        "RENTAL_VEHICLE": scenario.rental_daily_cost,
        "PUBLIC_TRANSPORT": scenario.public_transport_daily_cost
    }

    for name, daily_cost in costs.items():

        if daily_cost is not None:

            options.append({
                "option": name,
                "daily_cost": rounded(daily_cost),
                "days": days,
                "total_cost": rounded(daily_cost * days)
            })

    options.sort(key=lambda item: item["total_cost"])

    return {
        "status": "CALCULATED" if options else "COST_INPUT_REQUIRED",
        "options": options,
        "lowest_cost_option": (
            options[0]["option"] if options else None
        ),
        "note": (
            "Comparison uses customer-provided costs and duration. "
            "Availability and suitability must be considered separately."
        )
    }


def generate_advanced_advice(analysis, scenario):

    return {
        "claim_benefit": calculate_claim_benefit(
            analysis, scenario
        ),
        "transport_comparison": compare_transport(
            scenario
        ),
        "assumptions": scenario.model_dump(mode="json"),
        "processing_time_guaranteed": False
    }
