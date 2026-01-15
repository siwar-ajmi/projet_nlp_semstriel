"""
Mistral AI Service for CV Analysis
"""
import httpx
import json
import logging
from typing import Dict, Any, List, Optional

from app.config import settings

logger = logging.getLogger(__name__)


class MistralService:
    """Service for interacting with Mistral AI API"""
    
    def __init__(self):
        self.api_key = settings.MISTRAL_API_KEY
        self.base_url = settings.MISTRAL_BASE_URL
        self.model = settings.MISTRAL_MODEL
        
    async def analyze_cv(self, cv_text: str) -> Dict[str, Any]:
        """
        Analyze CV text using Mistral AI to extract structured data
        """
        prompt = f"""Tu es un expert en recrutement technique. Analyse le CV suivant et extrais les informations structurées.

CV à analyser:
{cv_text[:4000]}

Retourne UNIQUEMENT un objet JSON valide avec exactement ces clés :
- skills: (array de strings) compétences techniques détectées (ex: Python, React, SQL, etc). Si aucune, liste vide [].
- education_level: (string) le diplôme le plus élevé normalisé (ex: "Bac+5", "Master", "Licence", "Doctorat"). Si inconnu, "Non spécifié".
- education: {{school: string, specialty: string, year: number}} (la formation la plus pertinente). Si non trouvée, mettre {{"school": "Non détecté", "specialty": "Inconnu", "year": 2024}}.
- experience_years: (number) nombre d'années d'expérience estimation (0 si débutant).
- experience_level: "junior" | "intermediate" | "senior".
- summary: (string) court résumé professionnel du profil (2-3 phrases). Si impossible, générer un résumé générique basé sur les compétences.
- keywords: (array de strings) 10 mots-clés les plus pertinents.
- suggestions: (array de strings) 3 à 5 conseils d'amélioration.
- score: (number) note globale du CV sur 100 (entre 30 et 100).
- confidence: (number) indice de confiance entre 0 et 1.

Réponds directement en JSON valide."""

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": self.model,
                        "messages": [
                            {
                                "role": "system",
                                "content": "Tu es un extracteur de données JSON précis. Tu ne parles pas, tu ne justifies pas, tu ne donnes que du JSON."
                            },
                            {
                                "role": "user",
                                "content": prompt
                            }
                        ],
                        "temperature": 0.1,
                        "response_format": {"type": "json_object"}
                    }
                )
                
                if response.status_code != 200:
                    error_text = response.text
                    logger.error(f"Mistral API error: {response.status_code} - {error_text}")
                    raise Exception(f"Mistral API error: {response.status_code}")
                
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                
                # Clean up JSON response
                content = content.replace("```json", "").replace("```", "").strip()
                
                return json.loads(content)
                
        except httpx.TimeoutException:
            logger.error("Mistral API timeout")
            raise Exception("Mistral API timeout")
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Mistral response: {e}")
            raise Exception(f"Failed to parse Mistral response: {e}")
        except Exception as e:
            logger.error(f"Mistral API Error: {e}")
            raise Exception(f"Error analyzing CV via Mistral: {e}")
    
    async def generate_job_recommendations(
        self, 
        cv_analysis: Dict[str, Any], 
        job_list: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Generate job recommendations based on CV analysis
        """
        prompt = f"""En tant qu'expert en recrutement, compare cette analyse de CV avec la liste d'offres d'emploi fournie.

Analyse du CV:
{json.dumps(cv_analysis, indent=2, ensure_ascii=False)}

Offres d'emploi disponibles:
{json.dumps(job_list[:10], indent=2, ensure_ascii=False)}

Génère un objet JSON contenant une liste de 5 recommandations maximum. Chaque recommandation doit avoir :
- job_id: l'identifiant de l'offre.
- match_score: un score de 0 à 100 basé sur la correspondance des compétences et de l'expérience.
- reasons: (array de strings) pourquoi ce poste correspond au profil.
- suggestions: (array de strings) conseils spécifiques pour postuler à cette offre.

Format JSON uniquement."""

        try:
            result = await self._call_mistral(prompt)
            return result if isinstance(result, list) else result.get("recommendations", [])
        except Exception as e:
            logger.error(f"Error generating job recommendations: {e}")
            return []
    
    async def _call_mistral(
        self, 
        prompt: str, 
        model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generic method to call Mistral API
        """
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": model or self.model,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.3,
                        "response_format": {"type": "json_object"}
                    }
                )
                
                if response.status_code != 200:
                    raise Exception(f"API error: {response.status_code}")
                
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                content = content.replace("```json", "").replace("```", "").strip()
                
                return json.loads(content)
                
        except Exception as e:
            logger.error(f"Mistral Call Error: {e}")
            raise
    
    async def check_health(self) -> bool:
        """Check if Mistral API is available"""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self.base_url}/models",
                    headers={"Authorization": f"Bearer {self.api_key}"}
                )
                return response.status_code == 200
        except Exception:
            return False


# Singleton instance
mistral_service = MistralService()
