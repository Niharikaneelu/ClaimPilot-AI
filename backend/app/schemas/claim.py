from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class ClaimCreate(BaseModel):
    policy_number: str = Field(min_length=1, max_length=100)
    claimant_name: str = Field(min_length=1, max_length=150)
    claim_type: str = Field(min_length=1, max_length=50)
    claim_amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    description: str = Field(min_length=10, max_length=5000)


class ClaimResponse(ClaimCreate):
    id: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
