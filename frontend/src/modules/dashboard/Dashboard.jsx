import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cvService } from '../../services/api';
import {
  DocumentTextIcon,
  PlusIcon,
  ArrowUpRightIcon,
  TrashIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const [analyses, setAnalyses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadAnalyses();
  }, []);

  const loadAnalyses = async () => {
    try {
      setIsLoading(true);
      const response = await cvService.getAnalyses();
      // On récupère les données soit depuis response.data.data ou directement response.data
      const data = response.data.success ? response.data.data : response.data;
      setAnalyses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Erreur chargement analyses:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 border-green-200 bg-green-50';
    if (score >= 50) return 'text-blue-600 border-blue-200 bg-blue-50';
    return 'text-orange-600 border-orange-200 bg-orange-50';
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Analyses CV</h1>
          <p className="text-gray-500 text-sm">Gérez et suivez l'optimisation de vos CV</p>
        </div>
        <button
          onClick={() => navigate('/cv/analyze')}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Nouvelle Analyse
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 bg-gray-100 animate-pulse rounded-xl border border-gray-200"></div>
          ))}
        </div>
      ) : analyses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {analyses.map((analysis) => (
            <div
              key={analysis.id}
              className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden group"
              onClick={() => navigate(`/cv/results/${analysis.id}`)}
            >
              <div className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <DocumentTextIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getScoreColor(analysis.score)}`}>
                    Score: {analysis.score || 0}%
                  </span>
                </div>

                <h3 className="font-bold text-gray-900 truncate mb-1" title={analysis.fileName}>
                  {analysis.fileName}
                </h3>

                <div className="flex items-center text-xs text-gray-400 mb-4">
                  <ClockIcon className="h-3 w-3 mr-1" />
                  {new Date(analysis.createdAt).toLocaleDateString('fr-FR')}
                </div>

                <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-50">
                  <div className="flex -space-x-2">
                    {/* Badge d'expérience simplifié */}
                    <span className="text-xs font-medium px-2 py-1 bg-gray-100 rounded text-gray-600 capitalize">
                      {analysis.experience?.level || 'Niveau inconnu'}
                    </span>
                  </div>
                  <div className="text-blue-600 group-hover:translate-x-1 transition-transform flex items-center text-sm font-semibold">
                    Voir détails <ArrowUpRightIcon className="h-4 w-4 ml-1" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <DocumentTextIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Aucun CV analysé</h3>
          <p className="text-gray-500 mb-6">Commencez par uploader votre premier CV pour obtenir une analyse complète.</p>
          <button
            onClick={() => navigate('/cv/analyze')}
            className="px-6 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition"
          >
            Uploader mon CV
          </button>
        </div>
      )}
    </div>
  );
};

export default Dashboard;