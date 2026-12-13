from sqlalchemy import Column, String, Numeric, Date, JSON, Boolean

from backend.app.core.database import Base


class Policy(Base):
    __tablename__ = "policies"

    policy_number = Column(String(100), primary_key=True)
    policyholder_name = Column(String(150), nullable=False)
    policy_type = Column(String(50), nullable=False)

    coverage_limit = Column(Numeric(14, 2), nullable=False)
    deductible = Column(Numeric(14, 2), nullable=False)

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    covered_events = Column(JSON, nullable=False)
    exclusions = Column(JSON, nullable=False)
    required_documents = Column(JSON, nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)
    owner_id = Column(String(36), nullable=True)
