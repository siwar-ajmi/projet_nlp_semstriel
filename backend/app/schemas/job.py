"""
Job Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class SkillBase(BaseModel):
    name: str
    category: str = "technical"


class SkillCreate(SkillBase):
    pass


class SkillResponse(SkillBase):
    id: str
    
    class Config:
        from_attributes = True


class JobBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=20)
    company: str = Field(..., min_length=2)
    location: Optional[str] = None
    job_type: str = "Stage"
    salary_range: Optional[str] = None
    min_experience: int = 0


class JobCreate(JobBase):
    requirements: List[str] = []


class JobUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=20)
    company: Optional[str] = Field(None, min_length=2)
    location: Optional[str] = None
    job_type: Optional[str] = None
    salary_range: Optional[str] = None
    min_experience: Optional[int] = None
    is_active: Optional[bool] = None
    requirements: Optional[List[str]] = None


class JobResponse(JobBase):
    id: str
    is_active: bool
    posted_date: datetime
    expiry_date: datetime
    posted_by_id: str
    required_skills: List[SkillResponse] = []
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class JobListResponse(BaseModel):
    success: bool = True
    data: List[JobResponse]
    pagination: dict
