"""
Matching Router
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional
import logging

from app.database import get_db
from app.models.job import Job
from app.models.user import User
from app.schemas.match import (
    MatchRequest, MatchResponse, PredictionRequest, PredictionResponse
)
from app.services.matching import matching_service
from app.services.nlp import nlp_service
from app.services.security import get_current_user

router = APIRouter(prefix="/api/matching", tags=["Matching"])
logger = logging.getLogger(__name__)


@router.post("/match", response_model=MatchResponse)
async def match_cv_with_jobs(
    request: MatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Match CV analysis with available job offers
    """
    try:
        cv_analysis = request.cv_analysis
        filters = request.filters or {}
        
        if not cv_analysis:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CV analysis data is required"
            )
            
        if not cv_analysis.skills:
            logger.warning("Matching requested for CV with no skills. Results may be limited.")
        
        # Build job query
        query = db.query(Job).filter(
            Job.is_active == True,
            Job.expiry_date > datetime.utcnow()
        )
        
        # Apply location filter
        if filters.location:
            query = query.filter(Job.location.ilike(f"%{filters.location}%"))
        
        # Get jobs (limit to 50 for performance)
        jobs = query.limit(50).all()
        
        # If no jobs found, use Mock Data (Simulation mode for development)
        if not jobs:
            logger.info("No jobs in DB, using mock jobs for demonstration")
            
            class MockSkill:
                def __init__(self, name):
                    self.name = name

            class MockJob:
                def __init__(self, id, title, company, location, required_skills, min_experience=1):
                    self.id = id
                    self.title = title
                    self.company = company
                    self.location = location
                    self.required_skills = [MockSkill(s) for s in required_skills]
                    self.min_experience = min_experience
                    self.job_type = "CDI"
                    self.salary_range = "40k-60k"
            
            jobs = [
                MockJob("mock-1", "Développeur Fullstack React/Python", "TechCorp", "Paris", ["React", "Python", "Docker", "SQL"], 2),
                MockJob("mock-2", "Data Scientist", "DataAI", "Lyon", ["Python", "Machine Learning", "SQL", "Pandas"], 3),
                MockJob("mock-3", "DevOps Engineer", "CloudSystems", "Remote", ["AWS", "Docker", "Kubernetes", "CI/CD"], 3),
                MockJob("mock-4", "Développeur Java Spring", "BankSoft", "Paris", ["Java", "Spring", "SQL", "Microservices"], 2),
                MockJob("mock-5", "Frontend Developer", "WebAgency", "Bordeaux", ["Javascript", "React", "CSS", "HTML"], 1)
            ]
        
        # Calculate matches
        result = matching_service.match_cv_with_jobs(
            cv_analysis=cv_analysis.model_dump(),
            jobs=jobs,
            filters=filters.model_dump() if filters else {}
        )
        
        return MatchResponse(
            success=True,
            data=result
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Matching error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to match CV with jobs: {str(e)}"
        )


@router.post("/predict", response_model=PredictionResponse)
async def predict_match(
    request: PredictionRequest
):
    """
    Predict match probability between CV and job features using ML
    """
    try:
        result = nlp_service.predict_match(
            cv_features=request.cv_features,
            job_features=request.job_features
        )
        
        return PredictionResponse(**result)
        
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction error: {str(e)}"
        )


@router.get("/recommendations")
async def get_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 10
):
    """
    Get job recommendations based on user's latest CV analysis
    """
    try:
        # Get user's latest CV analysis
        from app.models.cv import CVAnalysis
        
        latest_analysis = db.query(CVAnalysis).filter(
            CVAnalysis.user_id == current_user.id
        ).order_by(CVAnalysis.created_at.desc()).first()
        
        if not latest_analysis:
            return {
                "success": True,
                "data": {
                    "matches": [],
                    "message": "No CV analysis found. Please analyze your CV first."
                }
            }
        
        # Get active jobs
        jobs = db.query(Job).filter(
            Job.is_active == True,
            Job.expiry_date > datetime.utcnow()
        ).limit(50).all()
        
        # Calculate matches
        cv_data = {
            "skills": latest_analysis.skills or [],
            "experience_level": latest_analysis.experience_level or "beginner"
        }
        
        result = matching_service.match_cv_with_jobs(
            cv_analysis=cv_data,
            jobs=jobs
        )
        
        # Limit results
        result["matches"] = result["matches"][:limit]
        
        return {
            "success": True,
            "data": result
        }
        
    except Exception as e:
        logger.error(f"Recommendations error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get recommendations: {str(e)}"
        )
