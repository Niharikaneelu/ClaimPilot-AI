from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class AdviceScenario(BaseModel):

    model_config = ConfigDict(extra="forbid")

    claim_related_cost: Decimal = Field(
        default=0, ge=0, max_digits=14, decimal_places=2
    )

    potential_ncb_loss: Decimal = Field(
        default=0, ge=0, max_digits=14, decimal_places=2
    )

    additional_claim_delay_days: int | None = Field(
        default=None, ge=0, le=3650
    )

    additional_daily_waiting_cost: Decimal = Field(
        default=0, ge=0, max_digits=10, decimal_places=2
    )

    transport_days: int | None = Field(
        default=None, ge=0, le=3650
    )

    taxi_daily_cost: Decimal | None = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )

    rental_daily_cost: Decimal | None = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )

    public_transport_daily_cost: Decimal | None = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )

    use_demo_processing_estimate: bool = False
