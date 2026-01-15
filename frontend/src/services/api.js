import axios from 'axios';
import { getToken, clearToken } from './auth.js';

//const API_BASE_URL = import.meta.env.VITE_API_URL || '';
const API_BASE_URL = ''; // Force relative path to use Vite Proxy
console.log('API Base URL forced relative:', API_BASE_URL);

// Configuration axios
const api = axios.create({
  baseURL: API_BASE_URL,
  // On ne fixe pas de Content-Type global ici pour laisser 
  // Axios détecter si c'est du JSON ou du FormData automatiquement.
});

// Intercepteur pour ajouter le token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // ON COMMENTE TOUT POUR ÉVITER LE BLOCAGE
    /*
    if (error.response?.status === 401) {
      clearToken();
      window.location.href = '/login';
    }
    */
    console.log("Erreur bloquée pour le dev:", error.message);
    return Promise.reject(error);
  }
);

// --- AUTHENTIFICATION ---
export const login = (email, password) =>
  api.post('/api/auth/login', { email, password });

export const register = (userData) =>
  api.post('/api/auth/register', userData);

export const authService = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  register: (userData) =>
    api.post('/api/auth/register', userData),

  getProfile: () =>
    api.get('/api/auth/me'),

  updateProfile: (userData) =>
    api.put('/api/auth/me', userData),
};

/// --- SERVICE CV (Corrigé pour correspondre au Dashboard) ---
// Service d'analyse de CV
export const cvService = {
  // Analyze CV with Mistral AI + NLP
  analyze: (cvData) => {
    // If it's already FormData (file upload), send it directly
    if (cvData instanceof FormData) {
      return api.post('/api/cv/analyze', cvData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    }
    // Otherwise it's text analysis (JSON)
    return api.post('/api/cv/analyze', {
      cv_text: cvData.cvText || cvData.text,
      user_id: cvData.userId,
      language: cvData.language || 'fr'
    });
  },

  // NLP-only analysis
  nlpAnalyze: (text, language = 'fr') =>
    api.post('/api/cv/nlp-analyze', { cv_text: text, language }),

  // Get user's analyses
  getAnalyses: (params) =>
    api.get('/api/cv/analyses', { params }),

  // Get specific analysis
  getAnalysis: (id) =>
    api.get(`/api/cv/analyses/${id}`),
};

// --- SERVICE JOBS (Aligné sur CamelCase) ---
export const jobsService = {
  // List jobs with filters
  listJobs: (params) =>
    api.get('/api/jobs', { params }),

  // Get single job
  getJob: (id) =>
    api.get(`/api/jobs/${id}`),

  // Create job (Recruiter/Admin)
  createJob: (jobData) =>
    api.post('/api/jobs', jobData),

  // Update job
  updateJob: (id, jobData) =>
    api.put(`/api/jobs/${id}`, jobData),

  // Delete job
  deleteJob: (id) =>
    api.delete(`/api/jobs/${id}`),

  // Get my posted jobs (Recruiter)
  getMyJobs: (params) =>
    api.get('/api/jobs/my/posted', { params }),
};

// --- SERVICE MATCHING (Aligné sur CamelCase) ---
export const matchingService = {
  // Match CV with jobs
  matchCV: (cvAnalysis, filters = {}) =>
    api.post('/api/matching/match', {
      cv_analysis: cvAnalysis,
      filters
    }),

  // ML-based prediction
  predictMatch: (cvFeatures, jobFeatures) =>
    api.post('/api/matching/predict', {
      cv_features: cvFeatures,
      job_features: jobFeatures
    }),

  // Get recommendations for current user
  getRecommendations: (limit = 10) =>
    api.get('/api/matching/recommendations', { params: { limit } }),
};

// System services
export const systemService = {
  healthCheck: () =>
    api.get('/health'),

  getStats: () =>
    api.get('/api/stats'),
};

// Export par défaut
export default {
  auth: authService,
  cv: cvService,
  jobs: jobsService,
  matching: matchingService,
  system: systemService,
};