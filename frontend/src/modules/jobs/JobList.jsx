import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// Assure-toi que ce service est configuré pour pointer vers http://localhost:5000/api/jobs
import { jobsService } from '../../services/api'; 
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  MapPinIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  BuildingOfficeIcon,
  StarIcon
} from '@heroicons/react/24/outline';

const JobList = () => {
  const navigate = useNavigate();
  
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filtres simplifiés pour correspondre à ton script seed
  const [filters, setFilters] = useState({
    search: '',
    location: '',
  });
  
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setIsLoading(true);
      // Appel à ton service (vérifie que jobsService.listJobs fait un GET /api/jobs)
      const response = await jobsService.listJobs();
      
      // Adaptation selon la structure de ta réponse API
      const jobData = response.data.success ? response.data.data.jobs : response.data;
      setJobs(Array.isArray(jobData) ? jobData : []);
      
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError('Impossible de charger les offres. Vérifiez que le backend et la base de données sont lancés.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  // Filtrage local pour la démo
  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(filters.search.toLowerCase()) ||
    job.company.toLowerCase().includes(filters.search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Opportunités de Stages</h1>
        <p className="text-gray-600 mt-2">Découvrez les {jobs.length} offres de PFE ajoutées récemment.</p>
      </div>

      {/* Barre de recherche rapide */}
      <div className="bg-white rounded-xl shadow-sm border p-4 mb-8">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un poste ou une entreprise..."
              className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={filters.search}
              onChange={(e) => setFilters({...filters, search: e.target.value})}
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 transition">
            Rechercher
          </button>
        </form>
      </div>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">{error}</div>}

      {/* Grille des Jobs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredJobs.map((job) => (
          <div key={job.id} className="bg-white rounded-xl border p-6 hover:shadow-lg transition group">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="inline-block px-2 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-bold mb-2 uppercase">
                  {job.type || 'PFE'}
                </span>
                <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition truncate">
                  {job.title}
                </h3>
                <div className="flex items-center text-gray-500 mt-1">
                  <BuildingOfficeIcon className="h-4 w-4 mr-1" />
                  <span className="font-medium">{job.company}</span>
                </div>
              </div>
              <div className="bg-gray-50 p-2 rounded-lg">
                 <BriefcaseIcon className="h-6 w-6 text-gray-400" />
              </div>
            </div>

            <div className="flex items-center text-sm text-gray-500 mb-4 gap-4">
              <div className="flex items-center">
                <MapPinIcon className="h-4 w-4 mr-1" />
                {job.location}
              </div>
              <div className="flex items-center">
                <CalendarDaysIcon className="h-4 w-4 mr-1" />
                {new Date(job.createdAt).toLocaleDateString()}
              </div>
            </div>

            <p className="text-gray-600 text-sm mb-6 line-clamp-2">
              {job.description}
            </p>

            {/* Affichage des Skills (Adapté à ton Schema Prisma) */}
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                {job.requirements && job.requirements.map((skill, idx) => (
                  <span key={idx} className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-auto">
              <button 
                onClick={() => navigate(`/jobs/${job.id}`)}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Détails
              </button>
              <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <StarIcon className="h-5 w-5 text-gray-400" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredJobs.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <p className="text-gray-500 text-lg">Aucune offre trouvée pour cette recherche.</p>
        </div>
      )}
    </div>
  );
};

export default JobList;