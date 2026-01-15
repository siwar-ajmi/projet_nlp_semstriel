"""
CV Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class EducationInfo(BaseModel):
    school: Optional[str] = None
    specialty: Optional[str] = None
    year: Optional[int] = None


class CVBase(BaseModel):
    file_name: str
    file_url: str


class CVCreate(CVBase):
    user_id: str


class CVResponse(CVBase):
    id: str
    summary: Optional[str] = None
    skills: List[str] = []
    experience: Optional[Dict[str, Any]] = None
    education: Optional[Dict[str, Any]] = None
    user_id: str
    created_at: datetime
    
    class Config:
        from_attributes = True


class CVAnalysisRequest(BaseModel):
    cv_text: str = Field(..., min_length=50, description="CV text content to analyze")
    cv_file: Optional[str] = Field(None, description="Base64 encoded CV file")
    user_id: Optional[str] = None
    language: str = "fr"


class CVAnalysisResponse(BaseModel):
    success: bool = True
    data: Dict[str, Any]
    metadata: Optional[Dict[str, Any]] = None


class NLPAnalysisResponse(BaseModel):
    entities: Dict[str, List[str]] = {}
    extracted_skills: List[str] = []
    keywords: List[str] = []
    readability_score: float = 0.0
    sentiment: str = "neutral"
    language: str = "fr"
    word_count: int = 0
    sentence_count: int = 0


class MistralAnalysisResponse(BaseModel):
    skills: List[str] = []
    education_level: Optional[str] = None
    education: Optional[EducationInfo] = None
    experience_years: Optional[int] = None
    experience_level: str = "junior"
    keywords: List[str] = []
    suggestions: List[str] = []
    confidence: float = 0.7


class FullAnalysisResponse(BaseModel):
    skills: List[str] = []
    education: Optional[EducationInfo] = None
    experience_level: str = "beginner"
    suggestions: List[str] = []
    nlp_features: Optional[NLPAnalysisResponse] = None
    confidence: float = 0.7
    processed_at: datetime
