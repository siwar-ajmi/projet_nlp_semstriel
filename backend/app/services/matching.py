"""
Matching Service for CV-Job matching
"""
from typing import Dict, List, Any, Optional
from sqlalchemy.orm import Session
import logging

from app.models.job import Job, Skill
from app.services.nlp import nlp_service

logger = logging.getLogger(__name__)


class MatchingService:
    """Service for matching CVs with job offers"""
    
    def calculate_match_score(
        self,
        cv_skills: List[str],
        job_skills: List[str],
        cv_experience_level: str,
        job_min_experience: int = 0
    ) -> Dict[str, Any]:
        """
        Calculate match score between CV and job
        """
        # Normalize skills to lowercase
        cv_skills_set = set(s.lower() for s in cv_skills)
        job_skills_set = set(s.lower() for s in job_skills)
        
        # Calculate Jaccard-like similarity
        intersection = cv_skills_set & job_skills_set
        union = cv_skills_set | job_skills_set
        skill_score = len(intersection) / len(union) if union else 0
        
        # Experience score
        experience_map = {
            'beginner': 0,
            'junior': 1,
            'intermediate': 3,
            'senior': 5
        }
        cv_years = experience_map.get(cv_experience_level.lower(), 1)
        
        if job_min_experience == 0:
            experience_score = 1.0
        elif cv_years >= job_min_experience:
            experience_score = 1.0
        else:
            experience_score = cv_years / job_min_experience
        
        # Final weighted score
        final_score = (skill_score * 0.6) + (experience_score * 0.4)
        
        return {
            "match_score": round(final_score * 100),
            "skill_score": round(skill_score * 100),
            "experience_score": round(experience_score * 100),
            "matching_skills": list(intersection),
            "missing_skills": list(job_skills_set - cv_skills_set)
        }
    
    def match_cv_with_jobs(
        self,
        cv_analysis: Dict[str, Any],
        jobs: List[Job],
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Match a CV analysis with a list of jobs
        """
        filters = filters or {}
        min_score = filters.get('min_score', 30)
        
        cv_skills = cv_analysis.get('skills', [])
        cv_experience = cv_analysis.get('experience_level', 'beginner')
        
        matches = []
        
        for job in jobs:
            # Get job skills
            job_skills = [skill.name for skill in job.required_skills]
            
            # Calculate match
            match_data = self.calculate_match_score(
                cv_skills=cv_skills,
                job_skills=job_skills,
                cv_experience_level=cv_experience,
                job_min_experience=job.min_experience or 0
            )
            
            if match_data['match_score'] >= min_score:
                matches.append({
                    "job": {
                        "id": job.id,
                        "title": job.title,
                        "company": job.company,
                        "location": job.location,
                        "job_type": job.job_type,
                        "salary_range": job.salary_range,
                        "required_skills": job_skills
                    },
                    "match_score": match_data['match_score'],
                    "matching_skills": match_data['matching_skills'],
                    "missing_skills": match_data['missing_skills'],
                    "reasons": [
                        f"{len(match_data['matching_skills'])} compétences correspondantes",
                        f"Niveau d'expérience: {cv_experience}"
                    ],
                    "suggestions": [
                        "Personnalisez votre lettre de motivation",
                        "Mettez en avant vos projets similaires"
                    ]
                })
        
        # Sort by score descending
        matches.sort(key=lambda x: x['match_score'], reverse=True)
        
        # Calculate stats
        avg_score = (
            round(sum(m['match_score'] for m in matches) / len(matches))
            if matches else 0
        )
        
        return {
            "matches": matches,
            "total_jobs": len(jobs),
            "matched_jobs": len(matches),
            "average_score": avg_score
        }
    
    def get_match_reasons(
        self,
        matching_skills: List[str],
        experience_level: str
    ) -> List[str]:
        """Generate human-readable match reasons"""
        reasons = []
        
        if matching_skills:
            reasons.append(f"{len(matching_skills)} compétences correspondantes: {', '.join(matching_skills[:5])}")
        
        reasons.append(f"Niveau d'expérience: {experience_level}")
        
        return reasons
    
    def get_improvement_suggestions(
        self,
        missing_skills: List[str]
    ) -> List[str]:
        """Generate suggestions for improving match"""
        suggestions = [
            "Personnalisez votre lettre de motivation",
            "Mettez en avant vos projets similaires"
        ]
        
        if missing_skills:
            top_missing = missing_skills[:3]
            suggestions.append(f"Développez ces compétences: {', '.join(top_missing)}")
        
        return suggestions


# Singleton instance
matching_service = MatchingService()
