"""
Job Model
"""
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Boolean, Integer, Table
from sqlalchemy.orm import relationship
from datetime import datetime, timedelta
import uuid

from app.database import Base

# Many-to-Many relationship table for jobs and skills
job_skills = Table(
    "job_skills",
    Base.metadata,
    Column("job_id", String, ForeignKey("jobs.id"), primary_key=True),
    Column("skill_id", String, ForeignKey("skills.id"), primary_key=True)
)


class Skill(Base):
    __tablename__ = "skills"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, unique=True, nullable=False, index=True)
    category = Column(String, default="technical")
    
    # Relationship
    jobs = relationship("Job", secondary=job_skills, back_populates="required_skills")
    
    def __repr__(self):
        return f"<Skill {self.name}>"


class Job(Base):
    __tablename__ = "jobs"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    company = Column(String, nullable=False)
    location = Column(String, nullable=True)
    job_type = Column(String, default="Stage")  # Stage, PFE, CDI
    salary_range = Column(String, nullable=True)
    min_experience = Column(Integer, default=0)
    
    is_active = Column(Boolean, default=True)
    posted_date = Column(DateTime, default=datetime.utcnow)
    expiry_date = Column(DateTime, default=lambda: datetime.utcnow() + timedelta(days=90))
    
    # Relations
    posted_by_id = Column(String, ForeignKey("users.id"), nullable=False)
    posted_by = relationship("User", back_populates="posted_jobs")
    
    required_skills = relationship("Skill", secondary=job_skills, back_populates="jobs")
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Matches
    matches = relationship("Match", back_populates="job", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Job {self.title}>"
