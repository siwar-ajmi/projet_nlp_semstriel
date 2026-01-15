"""
User Model
"""
from sqlalchemy import Column, String, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.database import Base


class UserRole(str, enum.Enum):
    STUDENT = "STUDENT"
    RECRUITER = "RECRUITER"
    ADMIN = "ADMIN"


class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, nullable=False, index=True)
    password = Column(String, nullable=False)
    name = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.STUDENT)
    school = Column(String, nullable=True)
    specialty = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    cvs = relationship("CV", back_populates="user", cascade="all, delete-orphan")
    cv_analyses = relationship("CVAnalysis", back_populates="user", cascade="all, delete-orphan")
    posted_jobs = relationship("Job", back_populates="posted_by", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<User {self.email}>"
