"""
CV Analysis Router
"""
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from sqlalchemy.orm import Session
from datetime import datetime
import logging
import io
import pypdf
import docx

from app.database import get_db
from typing import Optional

from app.models.user import User
from app.models.cv import CVAnalysis
from app.schemas.cv import (
    CVAnalysisRequest, CVAnalysisResponse, NLPAnalysisResponse
)
from app.services.mistral import mistral_service
from app.services.nlp import nlp_service
from app.services.security import get_current_user

router = APIRouter(prefix="/api/cv", tags=["CV Analysis"])
logger = logging.getLogger(__name__)


@router.post("/analyze", response_model=CVAnalysisResponse)
async def analyze_cv(
    cv: Optional[UploadFile] = File(None),
    cv_text: Optional[str] = Form(None),
    language: str = Form("fr"),
    current_user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Analyze a CV using Mistral AI and NLP techniques. 
    Accepts specific form fields for file upload or raw text.
    """
    start_time = datetime.now()
    
    try:
        text_to_analyze = cv_text
        
        # Handle File Upload if provided
        if cv:
            content = await cv.read()
            filename = cv.filename.lower()
            
            if filename.endswith('.pdf'):
                try:
                    pdf_reader = pypdf.PdfReader(io.BytesIO(content))
                    extracted_text = ""
                    for page in pdf_reader.pages:
                        extracted_text += page.extract_text() + "\n"
                    text_to_analyze = extracted_text
                except Exception as e:
                    logger.error(f"PDF extraction failed: {e}")
                    raise HTTPException(status_code=400, detail="Failed to read PDF file")
                
            elif filename.endswith(('.doc', '.docx')):
                try:
                    doc = docx.Document(io.BytesIO(content))
                    extracted_text = "\n".join([para.text for para in doc.paragraphs])
                    text_to_analyze = extracted_text
                except Exception as e:
                    logger.error(f"Word extraction failed: {e}")
                    raise HTTPException(status_code=400, detail="Failed to read Word file")
            else:
                # Try to decode as text
                try:
                    text_to_analyze = content.decode('utf-8')
                except:
                    text_to_analyze = ""
        
        if not text_to_analyze or len(text_to_analyze) < 10:
             raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CV content could not be extracted or is too short."
            )
        
        logger.info(f"Analyzing CV for user {current_user.id if current_user else 'anonymous'}, length: {len(text_to_analyze)} chars")
        logger.info(f"Text preview: {text_to_analyze[:100]}...")
        
        # 1. Analyze with Mistral AI
        try:
            mistral_analysis = await mistral_service.analyze_cv(text_to_analyze)
            logger.info(f"Raw Mistral Response: {mistral_analysis}")
            logger.info(f"Mistral analysis success: {len(mistral_analysis.get('skills', []))} skills found")
        except Exception as e:
            logger.error(f"Mistral analysis failed: {e}")
            mistral_analysis = {
                "skills": [],
                "education_level": None,
                "education": {"school": "Non détecté", "specialty": "", "year": datetime.now().year},
                "experience_years": 0,
                "experience_level": "beginner",
                "keywords": [],
                "suggestions": [],
                "confidence": 0.5,
                "score": 0
            }
        
        # 2. Enrich with NLP analysis
        try:
            nlp_analysis = nlp_service.analyze(text_to_analyze, language)
            logger.info(f"NLP analysis success: {len(nlp_analysis.get('extracted_skills', []))} skills found")
        except Exception as e:
            logger.warning(f"NLP analysis failed: {e}")
            nlp_analysis = {
                "entities": {},
                "extracted_skills": [],
                "keywords": [],
                "readability_score": 0,
                "sentiment": "neutral",
                "language": language,
                "word_count": 0,
                "sentence_count": 0
            }
        
        # 3. Merge analyses
        all_skills = list(set(
            mistral_analysis.get('skills', []) + 
            nlp_analysis.get('extracted_skills', [])
        ))
        
        # Determine experience
        experience_years = mistral_analysis.get('experience_years') 
        if experience_years is None:
             experience_years = nlp_analysis.get('experience_years', 0)
             
        # Determine level
        experience_level = mistral_analysis.get('experience_level')
        if not experience_level or experience_level == 'beginner':
            if experience_years >= 5: experience_level = 'senior'
            elif experience_years >= 2: experience_level = 'intermediate'
            else: experience_level = 'beginner'
            
        # Hardened Score Calculation
        score = mistral_analysis.get('score')
        if not score: # Handles 0, None, False
            # Simple heuristic score fallback
            skill_score = min(len(all_skills) * 5, 50) # Up to 50 pts for skills
            readability = nlp_analysis.get('readability_score', 50)
            readability_part = (readability / 100) * 30 # Up to 30 pts
            experience_part = min(experience_years * 5, 20) # Up to 20 pts
            score = int(skill_score + readability_part + experience_part)
            if score < 20 and len(text_to_analyze) > 200: score = 45 # Default baseline
        
        # Hardened Summary
        summary = mistral_analysis.get('summary')
        if not summary:
            skills_str = ", ".join(all_skills[:3])
            summary = f"Profil {experience_level} avec {experience_years} ans d'expérience. Compétences principales: {skills_str}."

        # Hardened Education
        education = mistral_analysis.get('education')
        if not education or education.get('school') == "Non détecté":
             # Try to find education from NLP entities
             edu_entities = nlp_analysis.get('entities', {}).get('ORG', []) + nlp_analysis.get('entities', {}).get('EDUCATION', [])
             if edu_entities:
                 education = {
                     "school": edu_entities[0], 
                     "specialty": "Formation détectée via NLP", 
                     "year": datetime.now().year
                 }
             else:
                 education = {
                    "school": "Non détecté",
                    "specialty": "",
                    "year": datetime.now().year
                }

        analysis = {
            "skills": all_skills,
            "education": education,
            "education_level": mistral_analysis.get('education_level'),
            "experience_years": experience_years,
            "experience_level": experience_level,
            "score": score,
            "summary": summary,
            "keywords": list(set(
                mistral_analysis.get('keywords', []) + 
                nlp_analysis.get('keywords', [])
            ))[:15],
            "suggestions": mistral_analysis.get('suggestions', []),
            "nlp_features": nlp_analysis,
            "confidence": mistral_analysis.get('confidence', 0.5 if not mistral_analysis.get('skills') else 0.8),
            "processed_at": datetime.now().isoformat()
        }
        
        logger.info(f"Final Analysis Result: Score={score}, Exp={experience_years}, Skills={len(all_skills)}")
        
        # 4. Save to database if user is authenticated
        if current_user:
            cv_analysis = CVAnalysis(
                user_id=current_user.id,
                original_text=text_to_analyze[:5000],
                analysis_result=analysis,
                skills=all_skills,
                education_level=analysis['education'].get('specialty', ''),
                experience_level=analysis['experience_level'],
                experience_years=str(analysis.get('experience_years', 0)),
                entities=nlp_analysis.get('entities'),
                keywords=analysis['keywords'],
                sentiment=nlp_analysis.get('sentiment'),
                suggestions=analysis['suggestions'],
                confidence=str(analysis['confidence'])
            )
            db.add(cv_analysis)
            db.commit()
            db.refresh(cv_analysis)
            analysis['analysis_id'] = cv_analysis.id
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        return CVAnalysisResponse(
            success=True,
            data=analysis,
            metadata={
                "processing_time_seconds": processing_time,
                "text_length": len(text_to_analyze),
                "nlp_available": bool(nlp_analysis.get('entities')),
                "mistral_available": bool(mistral_analysis.get('skills'))
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"CV Analysis error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to analyze CV: {str(e)}"
        )


@router.post("/nlp-analyze", response_model=NLPAnalysisResponse)
async def nlp_analyze(
    request: CVAnalysisRequest
):
    """
    Analyze CV using only NLP techniques (without Mistral AI)
    """
    try:
        if not request.cv_text or len(request.cv_text) < 50:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CV text must be at least 50 characters"
            )
        
        result = nlp_service.analyze(request.cv_text, request.language)
        return NLPAnalysisResponse(**result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"NLP Analysis error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"NLP Analysis error: {str(e)}"
        )


@router.get("/analyses")
async def get_user_analyses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 10,
    offset: int = 0
):
    """
    Get all CV analyses for the current user
    """
    analyses = db.query(CVAnalysis).filter(
        CVAnalysis.user_id == current_user.id
    ).order_by(
        CVAnalysis.created_at.desc()
    ).offset(offset).limit(limit).all()
    
    total = db.query(CVAnalysis).filter(
        CVAnalysis.user_id == current_user.id
    ).count()
    
    return {
        "success": True,
        "data": [
            {
                "id": a.id,
                "skills": a.skills,
                "experience_level": a.experience_level,
                "created_at": a.created_at
            }
            for a in analyses
        ],
        "pagination": {
            "total": total,
            "limit": limit,
            "offset": offset
        }
    }


@router.get("/analyses/{analysis_id}")
async def get_analysis(
    analysis_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a specific CV analysis
    """
    analysis = db.query(CVAnalysis).filter(
        CVAnalysis.id == analysis_id,
        CVAnalysis.user_id == current_user.id
    ).first()
    
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found"
        )
    
    # Merge structured data with the JSON blob to ensure all fields (score, summary, education) are present
    data = {
        "id": analysis.id,
        "skills": analysis.skills,
        "experience_level": analysis.experience_level,
        "experience_years": analysis.experience_years,
        "education_level": analysis.education_level,
        "keywords": analysis.keywords,
        "sentiment": analysis.sentiment,
        "suggestions": analysis.suggestions,
        "confidence": analysis.confidence,
        "created_at": analysis.created_at
    }
    
    if analysis.analysis_result:
        # Update with fields like score, summary, education, etc.
        data.update(analysis.analysis_result)
        # Ensure ID is preserved
        data["id"] = analysis.id

    # Fallbacks for legacy data (Repair on Read)
    if not data.get('score'):
        skills_count = len(data.get('skills') or [])
        try:
            exp_years = float(data.get('experience_years', 0) or 0)
        except:
            exp_years = 0
        data['score'] = min(int(skills_count * 5 + exp_years * 5 + 30), 85)
        
    if not data.get('summary'):
        skills_summary = ", ".join((data.get('skills') or [])[:3])
        data['summary'] = f"Profil analysé automatiquement. Compétences détectées: {skills_summary}."
        
    if not data.get('education') or (isinstance(data.get('education'), dict) and data.get('education').get('school') == "Non détecté"):
         # Try to be helpful even if empty
         data['education'] = {
             "school": "Non spécifié",
             "specialty": data.get('education_level', 'Formation non détectée'),
             "year": ""
         }

    return {
        "success": True,
        "data": data
    }
