from langgraph.graph import StateGraph, START, END

from backend.app.workflows.state import ClaimState

from backend.app.agents.extraction_agent import extraction_agent
from backend.app.agents.evidence_agent import evidence_agent
from backend.app.agents.policy_agent import policy_agent
from backend.app.agents.fraud_agent import fraud_agent
from backend.app.agents.decision_agent import decision_agent
from backend.app.agents.policyholder_advisor import policyholder_advisor
from backend.app.agents.officer_assistant import officer_assistant
from backend.app.agents.policy_intelligence_agent import (
    policy_intelligence_agent
)


def route_after_extraction(state):

    if state.get("errors"):
        return "decision"

    return "evidence"


def route_after_intelligence(state):

    if state.get("policy_result", {}).get("issues"):
        return "decision"

    return "fraud"


builder = StateGraph(ClaimState)

builder.add_node("extraction", extraction_agent)
builder.add_node("evidence", evidence_agent)
builder.add_node("policy", policy_agent)
builder.add_node("policy_intelligence", policy_intelligence_agent)
builder.add_node("fraud", fraud_agent)
builder.add_node("decision", decision_agent)
builder.add_node("policyholder_advisor", policyholder_advisor)
builder.add_node("officer_assistant", officer_assistant)

builder.add_edge(START, "extraction")

builder.add_edge("extraction", "evidence")

builder.add_edge("evidence", "policy")
builder.add_edge("policy", "policy_intelligence")

builder.add_conditional_edges(
    "policy_intelligence",
    route_after_intelligence,
    {
        "fraud": "fraud",
        "decision": "decision"
    }
)

builder.add_edge("fraud", "decision")

builder.add_edge("decision", "policyholder_advisor")
builder.add_edge("decision", "officer_assistant")

builder.add_edge("policyholder_advisor", END)
builder.add_edge("officer_assistant", END)

claim_workflow = builder.compile()
