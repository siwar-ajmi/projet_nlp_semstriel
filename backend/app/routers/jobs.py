"""
Jobs Router
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime
from typing import Optional, List
import logging

from app.database import get_db
from app.models.user import User
from app.models.job import Job, Skill
from app.schemas.job import (
    JobCreate, JobUpdate, JobResponse, JobListResponse
)
from app.services.security import get_current_user, require_roles

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])
logger = logging.getLogger(__name__)


@router.get("", response_model=JobListResponse)
async def list_jobs(
    location: Optional[str] = Query(None, description="Filter by location"),
    skill: Optional[str] = Query(None, description="Filter by skill"),
    job_type: Optional[str] = Query(None, description="Filter by job type"),
    limit: int = Query(20, ge=1, le=100),
    page: int = Query(1, ge=1),
    db: Session = Depends(get_db)
):
    """
    List all active job offers with optional filters
    """
    skip = (page - 1) * limit
    
    # Base query
    query = db.query(Job).filter(
        Job.is_active == True,
        Job.expiry_date > datetime.utcnow()
    )
    
    # Apply filters
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    
    if job_type:
        query = query.filter(Job.job_type.ilike(f"%{job_type}%"))
    
    if skill:
        query = query.join(Job.required_skills).filter(
            Skill.name.ilike(f"%{skill}%")
        )
    
    # Count total
    total = query.count()
    
    # Get jobs
    jobs = query.order_by(Job.posted_date.desc()).offset(skip).limit(limit).all()
    
    return JobListResponse(
        success=True,
        data=[JobResponse.model_validate(job) for job in jobs],
        pagination={
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit
        }
    )


@router.get("/{job_id}", response_model=dict)
async def get_job(
    job_id: str,
    db: Session = Depends(get_db)
):
    """
    Get a specific job by ID
    """
    job = db.query(Job).filter(Job.id == job_id).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    return {
        "success": True,
        "data": JobResponse.model_validate(job)
    }


@router.post("", response_model=dict)
async def create_job(
    job_data: JobCreate,
    current_user: User = Depends(require_roles(["RECRUITER", "ADMIN"])),
    db: Session = Depends(get_db)
):
    """
    Create a new job offer (Recruiter/Admin only)
    """
    try:
        # Create or find skills
        skills = []
        for skill_name in job_data.requirements:
            skill = db.query(Skill).filter(
                Skill.name == skill_name.lower()
            ).first()
            
            if not skill:
                skill = Skill(name=skill_name.lower(), category="technical")
                db.add(skill)
            
            skills.append(skill)
        
        # Create job
        job = Job(
            title=job_data.title,
            description=job_data.description,
            company=job_data.company,
            location=job_data.location,
            job_type=job_data.job_type,
            salary_range=job_data.salary_range,
            min_experience=job_data.min_experience,
            posted_by_id=current_user.id,
            required_skills=skills
        )
        
        db.add(job)
        db.commit()
        db.refresh(job)
        
        return {
            "success": True,
            "message": "Job offer created successfully",
            "data": JobResponse.model_validate(job)
        }
        
    except Exception as e:
        logger.error(f"Error creating job: {e}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create job offer"
        )


@router.put("/{job_id}", response_model=dict)
async def update_job(
    job_id: str,
    job_update: JobUpdate,
    current_user: User = Depends(require_roles(["RECRUITER", "ADMIN"])),
    db: Session = Depends(get_db)
):
    """
    Update a job offer (Owner or Admin only)
    """
    job = db.query(Job).filter(Job.id == job_id).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    # Check ownership (unless admin)
    if current_user.role.value != "ADMIN" and job.posted_by_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this job"
        )
    
    # Update fields
    update_data = job_update.model_dump(exclude_unset=True)
    
    # Handle skills separately
    if 'requirements' in update_data:
        skills = []
        for skill_name in update_data.pop('requirements'):
            skill = db.query(Skill).filter(
                Skill.name == skill_name.lower()
            ).first()
            
            if not skill:
                skill = Skill(name=skill_name.lower(), category="technical")
                db.add(skill)
            
            skills.append(skill)
        job.required_skills = skills
    
    for field, value in update_data.items():
        setattr(job, field, value)
    
    db.commit()
    db.refresh(job)
    
    return {
        "success": True,
        "message": "Job offer updated successfully",
        "data": JobResponse.model_validate(job)
    }


@router.delete("/{job_id}")
async def delete_job(
    job_id: str,
    current_user: User = Depends(require_roles(["RECRUITER", "ADMIN"])),
    db: Session = Depends(get_db)
):
    """
    Delete a job offer (Owner or Admin only)
    """
    job = db.query(Job).filter(Job.id == job_id).first()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    # Check ownership (unless admin)
    if current_user.role.value != "ADMIN" and job.posted_by_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this job"
        )
    
    db.delete(job)
    db.commit()
    
    return {
        "success": True,
        "message": "Job offer deleted successfully"
    }


@router.get("/my/posted")
async def get_my_jobs(
    current_user: User = Depends(require_roles(["RECRUITER", "ADMIN"])),
    db: Session = Depends(get_db),
    limit: int = 20,
    page: int = 1
):
    """
    Get jobs posted by the current user
    """
    skip = (page - 1) * limit
    
    total = db.query(Job).filter(Job.posted_by_id == current_user.id).count()
    
    jobs = db.query(Job).filter(
        Job.posted_by_id == current_user.id
    ).order_by(
        Job.created_at.desc()
    ).offset(skip).limit(limit).all()
    
    return {
        "success": True,
        "data": [JobResponse.model_validate(job) for job in jobs],
        "pagination": {
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit
        }
    }
