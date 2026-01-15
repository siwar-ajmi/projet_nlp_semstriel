"""
Match Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class MatchFilters(BaseModel):
    location: Optional[str] = None
    min_salary: Optional[str] = None
    max_distance: Optional[float] = None
    min_score: int = 30


class CVAnalysisInput(BaseModel):
    skills: List[str] = []
    experience_level: str = "beginner"
    education: Optional[Dict[str, Any]] = None
    experience_years: Optional[int] = None


class MatchRequest(BaseModel):
    cv_analysis: CVAnalysisInput
    filters: Optional[MatchFilters] = None


class MatchResult(BaseModel):
    job: Dict[str, Any]
    match_score: int
    matching_skills: List[str] = []
    missing_skills: List[str] = []
    reasons: List[str] = []
    suggestions: List[str] = []


class MatchResponse(BaseModel):
    success: bool = True
    data: Dict[str, Any]


class MatchResultsData(BaseModel):
    matches: List[MatchResult]
    total_jobs: int
    matched_jobs: int
    average_score: int


# Prediction schemas (for ML-based matching)
class PredictionRequest(BaseModel):
    cv_features: Dict[str, Any]
    job_features: Dict[str, Any]


class PredictionResponse(BaseModel):
    match_probability: float
    recommendation: str
    feature_importance: Dict[str, float]
