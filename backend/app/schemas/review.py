from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator, ConfigDict


class ReviewRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    decision: Literal[
        "APPROVE",
        "REJECT",
        "REQUEST_INFORMATION",
        "ESCALATE"
    ]

    reason: str = Field(
        min_length=10,
        max_length=5000
    )

    analysis_version: int = Field(gt=0)

    approved_amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=14,
        decimal_places=2
    )

    @model_validator(mode="after")
    def validate_amount(self):

        if self.decision == "APPROVE" and self.approved_amount is None:
            raise ValueError(
                "Approved amount is required for approval"
            )

        if self.decision != "APPROVE" and self.approved_amount is not None:
            raise ValueError(
                "Approved amount is only permitted for approval"
            )

        return self
