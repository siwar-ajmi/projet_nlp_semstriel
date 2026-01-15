"""
NLP Service for CV Analysis
"""
import spacy
import nltk
from nltk.tokenize import sent_tokenize, word_tokenize
from nltk.corpus import stopwords
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from typing import Dict, List, Any, Set
import logging
import re
import sys

from app.config import settings

logger = logging.getLogger(__name__)

# Download NLTK resources
try:
    nltk.download('punkt', quiet=True)
    nltk.download('stopwords', quiet=True)
    nltk.download('punkt_tab', quiet=True)
except Exception as e:
    logger.warning(f"Failed to download NLTK resources: {e}")


class NLPService:
    """Service for NLP-based CV analysis"""
    
    def __init__(self):
        self.nlp = None
        self.french_stopwords: Set[str] = set()
        self._initialized = False
        
    def _ensure_initialized(self):
        """Lazy initialization of NLP models"""
        if self._initialized:
            return
            
        try:
            self.nlp = spacy.load(settings.SPACY_MODEL)
            logger.info(f"Loaded spaCy model: {settings.SPACY_MODEL}")
        except OSError:
            logger.warning(f"spaCy model {settings.SPACY_MODEL} not found, downloading...")
            import subprocess
            try:
                subprocess.run([sys.executable, "-m", "spacy", "download", settings.SPACY_MODEL], check=True)
                self.nlp = spacy.load(settings.SPACY_MODEL)
            except Exception as e:
                logger.error(f"Failed to download spaCy model: {e}")
                # Fallback: create a blank language class or simple tokenizer
                self.nlp = None

        try:
            self.french_stopwords = set(stopwords.words('french'))
        except Exception:
            self.french_stopwords = set()
            
        self._initialized = True
    
    # Technical skills database
    TECH_KEYWORDS = {
        'python', 'java', 'javascript', 'typescript', 'react', 'angular', 'vue',
        'node', 'nodejs', 'django', 'flask', 'fastapi', 'spring', 'docker', 'kubernetes',
        'aws', 'azure', 'gcp', 'sql', 'mongodb', 'postgresql', 'mysql', 'redis',
        'git', 'github', 'gitlab', 'linux', 'html', 'css', 'sass', 'scss',
        'rest', 'graphql', 'api', 'machine learning', 'deep learning', 'nlp',
        'data science', 'big data', 'spark', 'hadoop', 'tensorflow', 'pytorch',
        'keras', 'pandas', 'numpy', 'scikit-learn', 'sklearn', 'jupyter',
        'agile', 'scrum', 'devops', 'ci/cd', 'jenkins', 'ansible', 'terraform',
        'php', 'laravel', 'symfony', 'ruby', 'rails', 'go', 'golang', 'rust',
        'c++', 'c#', '.net', 'swift', 'kotlin', 'flutter', 'react native',
        'excel', 'powerbi', 'tableau', 'power bi', 'figma', 'photoshop'
    }

    def analyze(self, text: str, language: str = "fr") -> Dict[str, Any]:
        """
        Analyze CV text using NLP techniques
        """
        self._ensure_initialized()
        
        extracted_skills = []
        entities = {}
        keywords = []
        
        try:
            # Normalize text
            text_lower = text.lower()
            
            # Process with spaCy if available
            if self.nlp:
                doc = self.nlp(text)
                entities = self._extract_entities(doc)
                extracted_skills = self._extract_skills(doc, text)
            else:
                # Fallback extraction without spaCy
                logger.warning("Using fallback analysis (spaCy not available)")
                extracted_skills = self._extract_skills_fallback(text)
            
            # Extract keywords using TF-IDF
            keywords = self._extract_keywords(text)
            
            # Calculate readability
            try:
                sentences = sent_tokenize(text, language='french' if language == 'fr' else 'english')
                words = word_tokenize(text, language='french' if language == 'fr' else 'english')
                readability = self._calculate_readability(len(words), len(sentences))
                word_count = len(words)
                sentence_count = len(sentences)
            except:
                # Tokenizer fallback
                words = text.split()
                sentences = text.split('.')
                readability = 50.0
                word_count = len(words)
                sentence_count = len(sentences)
            
            # Basic sentiment analysis
            sentiment = self._analyze_sentiment(words)
            
            # Extract experience years (basic regex)
            experience_years = self._extract_experience(text)
            
            return {
                "entities": entities,
                "extracted_skills": list(set(extracted_skills)),
                "keywords": keywords[:10],
                "readability_score": readability,
                "sentiment": sentiment,
                "language": language,
                "word_count": word_count,
                "sentence_count": sentence_count,
                "experience_years": experience_years
            }
            
        except Exception as e:
            logger.error(f"NLP Analysis error: {e}")
            # Return basic structure on error
            return {
                "entities": {},
                "extracted_skills": [],
                "keywords": [],
                "readability_score": 0,
                "sentiment": "neutral",
                "language": language,
                "word_count": 0,
                "sentence_count": 0,
                "experience_years": 0
            }

    def _extract_experience(self, text: str) -> int:
        """Extract experience years using regex"""
        import re
        try:
            # Look for patterns like "5 ans d'expérience" or "5 years experience"
            # Matches: "5 ans", "10 années", "5 years" followed by experience/d'expérience
            matches = re.findall(r'(\d+)\s+(?:ans|années|years)\s+(?:d\'|of\s+)?exp', text.lower())
            if matches:
                # Return the maximum number found (often the summary has the total)
                return max([int(m) for m in matches])
            return 0
        except:
            return 0

    def _extract_skills_fallback(self, text: str) -> List[str]:
        """Extract skills using simple string matching (fallback)"""
        extracted = []
        text_lower = text.lower()
        
        # Simple whole word matching regex
        import re
        words = set(re.findall(r'\b\w+\b', text_lower))
        
        for skill in self.TECH_KEYWORDS:
            # Handle multi-word skills
            if ' ' in skill:
                if skill in text_lower:
                    extracted.append(skill)
            # Handle single word skills
            elif skill in words:
                extracted.append(skill)
                
        return extracted

    def _extract_entities(self, doc) -> Dict[str, List[str]]:
        """Extract named entities from spaCy doc"""
        entities = {
            "PERSON": [],
            "ORG": [],
            "GPE": [],
            "DATE": [],
            "EDUCATION": []
        }
        
        if not doc: return entities
        
        for ent in doc.ents:
            if ent.label_ in entities:
                if ent.text not in entities[ent.label_]:
                    entities[ent.label_].append(ent.text)
                    
        return entities
    
    def _extract_skills(self, doc, text: str) -> List[str]:
        """Extract technical skills from text"""
        extracted = []
        text_lower = text.lower()
        
        # Check each token
        for token in doc:
            token_lower = token.text.lower()
            if token_lower in self.TECH_KEYWORDS:
                extracted.append(token_lower)
        
        # Also check for multi-word skills
        for skill in self.TECH_KEYWORDS:
            if ' ' in skill and skill in text_lower:
                extracted.append(skill)
                
        return extracted
    
    def _extract_keywords(self, text: str) -> List[str]:
        """Extract keywords using TF-IDF"""
        try:
            stopwords_list = list(self.french_stopwords) if self.french_stopwords else None
            vectorizer = TfidfVectorizer(
                stop_words=stopwords_list,
                max_features=20,
                ngram_range=(1, 2)
            )
            vectorizer.fit_transform([text])
            return vectorizer.get_feature_names_out().tolist()
        except Exception as e:
            logger.warning(f"TF-IDF extraction failed: {e}")
            return []
    
    def _calculate_readability(self, word_count: int, sentence_count: int) -> float:
        """Calculate simplified readability score"""
        if sentence_count == 0:
            return 0.0
        words_per_sentence = word_count / sentence_count
        return max(0.0, min(100.0, 100.0 - (words_per_sentence * 2)))
    
    def _analyze_sentiment(self, words: List[str]) -> str:
        """Basic sentiment analysis"""
        positive_words = {
            'excellent', 'expérience', 'compétence', 'projet', 'réussi',
            'succès', 'performance', 'expert', 'maîtrise', 'innovation',
            'leader', 'responsable', 'autonome', 'passionné'
        }
        negative_words = {
            'difficulté', 'problème', 'limité', 'faible', 'échec',
            'manque', 'insuffisant'
        }
        
        positive_count = sum(1 for word in words if word.lower() in positive_words)
        negative_count = sum(1 for word in words if word.lower() in negative_words)
        
        if positive_count > negative_count:
            return "positive"
        elif negative_count > positive_count:
            return "negative"
        return "neutral"
    
    def predict_match(
        self,
        cv_features: Dict[str, Any],
        job_features: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Predict match probability between CV and job using cosine similarity
        """
        try:
            # Get skills lists
            cv_skills = [s.lower() for s in cv_features.get('skills', [])]
            job_skills = [s.lower() for s in job_features.get('required_skills', [])]
            
            # Create skill vectors
            all_skills = list(set(cv_skills + job_skills))
            
            if not all_skills:
                return {
                    "match_probability": 0.0,
                    "recommendation": "Pas assez de données pour calculer la correspondance.",
                    "feature_importance": {
                        "skills_similarity": 0.0,
                        "experience_match": 0.0,
                        "education_match": 0.0
                    }
                }
            
            cv_vector = [[1 if skill in cv_skills else 0 for skill in all_skills]]
            job_vector = [[1 if skill in job_skills else 0 for skill in all_skills]]
            
            # Calculate cosine similarity
            if sum(cv_vector[0]) > 0 and sum(job_vector[0]) > 0:
                similarity = cosine_similarity(cv_vector, job_vector)[0][0]
            else:
                similarity = 0.0
            
            # Experience matching
            cv_experience = cv_features.get('experience_years', 0)
            job_min_experience = max(job_features.get('min_experience', 1), 1)
            experience_match = min(cv_experience / job_min_experience, 1.0)
            
            # Final score
            match_probability = (similarity * 0.6) + (experience_match * 0.4)
            
            # Generate recommendation
            if match_probability >= 0.8:
                recommendation = "Excellent match! Postulez immédiatement."
            elif match_probability >= 0.6:
                recommendation = "Bon match. Postulez en personnalisant votre candidature."
            elif match_probability >= 0.4:
                recommendation = "Match moyen. Améliorez vos compétences manquantes."
            else:
                recommendation = "Match faible. Cherchez des offres plus adaptées."
            
            return {
                "match_probability": float(match_probability),
                "recommendation": recommendation,
                "feature_importance": {
                    "skills_similarity": float(similarity),
                    "experience_match": float(experience_match),
                    "education_match": 0.7  # Placeholder
                }
            }
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            raise


# Singleton instance
nlp_service = NLPService()
