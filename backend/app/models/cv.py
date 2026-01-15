"""
CV Model
"""
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, JSON, ARRAY
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.database import Base


class CV(Base):
    __tablename__ = "cvs"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    file_name = Column(String, nullable=False)
    file_url = Column(String, nullable=False)
    
    # Extracted data
    summary = Column(Text, nullable=True)
    skills = Column(ARRAY(String), default=[])
    experience = Column(JSON, nullable=True)
    education = Column(JSON, nullable=True)
    
    # Relations
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    user = relationship("User", back_populates="cvs")
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Matches
    matches = relationship("Match", back_populates="cv", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<CV {self.file_name}>"


class CVAnalysis(Base):
    __tablename__ = "cv_analyses"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Raw data
    original_text = Column(Text, nullable=True)
    
    # Analysis results
    analysis_result = Column(JSON, nullable=True)
    skills = Column(ARRAY(String), default=[])
    education_level = Column(String, nullable=True)
    experience_years = Column(String, nullable=True)
    experience_level = Column(String, nullable=True)
    
    # NLP features
    entities = Column(JSON, nullable=True)
    keywords = Column(ARRAY(String), default=[])
    sentiment = Column(String, nullable=True)
    readability_score = Column(String, nullable=True)
    
    # Suggestions
    suggestions = Column(ARRAY(String), default=[])
    confidence = Column(String, nullable=True)
    
    # Relations
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    user = relationship("User", back_populates="cv_analyses")
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f"<CVAnalysis {self.id}>"
