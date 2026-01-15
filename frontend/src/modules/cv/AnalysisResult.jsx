import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { cvService, matchingService } from '../../services/api';
import {
  ArrowLeftIcon,
  ChartBarIcon,
  BriefcaseIcon,
  AcademicCapIcon,
  StarIcon,
  LightBulbIcon,
  DocumentMagnifyingGlassIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import {
  StarIcon as StarIconSolid,
  LightBulbIcon as LightBulbIconSolid
} from '@heroicons/react/24/solid';

const AnalysisResult = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState(null);
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const fetchAnalysis = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await cvService.getAnalysis(id);

      // Adaptation selon la structure de ta réponse API
      const data = response.data.success ? response.data.data : response.data;

      if (data) {
        setAnalysis(data);
        fetchMatches(data);
      } else {
        setError('Analyse introuvable');
      }
    } catch (err) {
      console.error('Error fetching analysis:', err);
      setError('Impossible de charger l\'analyse');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const fetchMatches = async (analysisData) => {
    try {
      // Préparation des données pour l'endpoint de matching
      const matchPayload = {
        skills: analysisData.skills || [],
        experience_level: analysisData.experience_level || 'beginner',
        education: analysisData.education ? (Array.isArray(analysisData.education) ? analysisData.education[0] : analysisData.education) : null,
        experience_years: analysisData.experience_years ? parseInt(analysisData.experience_years) : 0
      };

      const response = await matchingService.matchCV(matchPayload, {
        min_score: 30,
        limit: 10
      });

      const data = response.data.success ? response.data.data : response.data;
      if (data) {
        setMatches(data.matches || []);
      }
    } catch (err) {
      console.error('Error fetching matches:', err);
      // Fallback vide si erreur
      setMatches([]);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [fetchAnalysis]);

  const getExperienceIcon = (level) => {
    switch (level?.toLowerCase()) {
      case 'junior': return '👶';
      case 'intermediate': return '👨‍💻';
      case 'senior': return '👴';
      default: return '👤';
    }
  };

  const getMatchColor = (score) => {
    if (score >= 80) return 'bg-green-100 text-green-800';
    if (score >= 60) return 'bg-blue-100 text-blue-800';
    if (score >= 40) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date inconnue';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Analyse du CV en cours...</p>
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <button onClick={() => navigate('/dashboard')} className="flex items-center text-blue-600 mb-6">
          <ArrowLeftIcon className="h-5 w-5 mr-2" /> Retour au Dashboard
        </button>
        <div className="bg-red-50 border-l-4 border-red-400 p-4 text-red-700">{error}</div>
      </div>
    );
  }

  // --- Mapping des données aligné sur ton backend ---
  // --- Mapping des données aligné sur ton backend ---
  const experience = {
    years: analysis.experience_years ?? analysis.experience?.years ?? 0,
    level: analysis.experience_level ?? analysis.experience?.level,
    summary: analysis.summary ?? analysis.experience?.summary
  };
  const education = Array.isArray(analysis.education) ? analysis.education : [analysis.education];
  const skills = analysis.skills || [];
  const recommendations = analysis.suggestions || analysis.recommendations || [];

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <button onClick={() => navigate('/dashboard')} className="flex items-center text-blue-600 hover:text-blue-800 mb-4">
          <ArrowLeftIcon className="h-5 w-5 mr-2" /> Retour au Dashboard
        </button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Résultats de l'Analyse</h1>
            <p className="text-gray-600 mt-1">Fichier : {analysis.fileName} • {formatDate(analysis.createdAt)}</p>
          </div>
          <div className="flex space-x-3">
            <button onClick={() => window.print()} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Imprimer</button>
            <button onClick={() => navigate('/cv/analyze')} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Nouvelle Analyse</button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="flex space-x-8">
          {['overview', 'skills', 'matches', 'insights'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${activeTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
            >
              {tab === 'overview' ? 'Vue Générale' : tab === 'matches' ? 'Offres Matchées' : tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg border shadow-sm">
                <p className="text-sm text-gray-500">Expérience</p>
                <p className="text-lg font-semibold capitalize">{getExperienceIcon(experience.level)} {experience.level || 'N/A'}</p>
              </div>
              <div className="bg-white p-4 rounded-lg border shadow-sm">
                <p className="text-sm text-gray-500">Compétences</p>
                <p className="text-lg font-semibold">{skills.length}</p>
              </div>
              <div className="bg-white p-4 rounded-lg border shadow-sm">
                <p className="text-sm text-gray-500">Score Global</p>
                <p className="text-lg font-semibold text-blue-600">{analysis.score || 0}/100</p>
              </div>
              <div className="bg-white p-4 rounded-lg border shadow-sm">
                <p className="text-sm text-gray-500">Années exp.</p>
                <p className="text-lg font-semibold">{experience.years || 0} an(s)</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border shadow-sm">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <AcademicCapIcon className="h-5 w-5 mr-2 text-blue-500" /> Formation
              </h3>
              <div className="space-y-4">
                {education.map((edu, i) => edu && (
                  <div key={i} className="border-l-2 border-blue-100 pl-4">
                    <p className="font-medium text-gray-900">{edu.specialty || 'Spécialité non précisée'}</p>
                    <p className="text-gray-600 text-sm">{edu.school}</p>
                    <p className="text-gray-400 text-xs">{edu.year}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border shadow-sm">
              <h3 className="text-lg font-semibold mb-4">Résumé du profil</h3>
              <p className="text-gray-700 italic">"{experience.summary || "Aucun résumé généré."}"</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-blue-600 p-6 rounded-lg text-white shadow-lg">
              <h3 className="text-lg font-bold mb-2">Score de compatibilité</h3>
              <div className="text-4xl font-black mb-4">{analysis.score || 0}%</div>
              <p className="text-blue-100 text-sm">Ce score reflète l'optimisation de votre CV pour les outils de recrutement IA.</p>
            </div>
          </div>
        </div>
      )}

      {/* Skills Tab */}
      {activeTab === 'skills' && (
        <div className="bg-white p-6 rounded-lg border shadow-sm">
          <h3 className="text-xl font-bold mb-6">Compétences détectées</h3>
          <div className="flex flex-wrap gap-3">
            {skills.map((skill, index) => (
              <span key={index} className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg border border-blue-100 font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Insights Tab */}
      {activeTab === 'insights' && (
        <div className="bg-white p-6 rounded-lg border shadow-sm">
          <h3 className="text-xl font-bold mb-6 flex items-center">
            <LightBulbIconSolid className="h-6 w-6 text-yellow-500 mr-2" /> Recommandations IA
          </h3>
          <div className="grid gap-4">
            {recommendations.length > 0 ? recommendations.map((rec, index) => (
              <div key={index} className="flex items-start p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div className="bg-white p-2 rounded-full shadow-sm mr-4">💡</div>
                <p className="text-gray-700 leading-relaxed">{rec}</p>
              </div>
            )) : <p>Aucun conseil disponible pour le moment.</p>}
          </div>
        </div>
      )}

      {/* Matches Tab */}
      {activeTab === 'matches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.length > 0 ? matches.map((match, index) => (
            <div key={index} className="bg-white p-5 rounded-xl border shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <h4 className="font-bold text-lg text-gray-900">{match.job.title}</h4>
                <span className={`px-2 py-1 rounded-md text-xs font-bold ${getMatchColor(match.match_score)}`}>
                  {Math.round(match.match_score)}%
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-4">{match.job.company}</p>
              <button
                onClick={() => navigate(`/jobs/${match.job.id}`)}
                className="w-full py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-black"
              >
                Voir l'offre
              </button>
            </div>
          )) : (
            <div className="col-span-full text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <p className="text-gray-500">Aucune offre d'emploi correspondante pour le moment.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AnalysisResult;