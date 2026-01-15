"""
Match Model
"""
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.database import Base


class Match(Base):
    __tablename__ = "matches"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    score = Column(Float, nullable=False)  # Score de similarité (0-100)
    
    # Relations
    cv_id = Column(String, ForeignKey("cvs.id"), nullable=False)
    cv = relationship("CV", back_populates="matches")
    
    job_id = Column(String, ForeignKey("jobs.id"), nullable=False)
    job = relationship("Job", back_populates="matches")
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Unique constraint to avoid duplicate matches
    __table_args__ = (
        UniqueConstraint("cv_id", "job_id", name="unique_cv_job_match"),
    )
    
    def __repr__(self):
        return f"<Match CV:{self.cv_id} Job:{self.job_id} Score:{self.score}>"
