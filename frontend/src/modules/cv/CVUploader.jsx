import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cvService } from '../../services/api';
import {
  CloudArrowUpIcon,
  DocumentTextIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const CVUploader = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const supportedFormats = ['.pdf', '.doc', '.docx', '.txt'];
  const maxFileSize = 5 * 1024 * 1024; // 5MB

  // Gestion du Drag & Drop
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (file) => {
    setError('');
    setSuccess('');

    if (file.size > maxFileSize) {
      setError(`Le fichier est trop volumineux (max 5MB)`);
      return;
    }

    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    if (!supportedFormats.includes(fileExtension)) {
      setError(`Format non supporté. Utilisez : ${supportedFormats.join(', ')}`);
      return;
    }

    setSelectedFile(file);
  };

  // --- FONCTION CRITIQUE : ANALYSE ---
  const analyzeCV = async () => {
    if (!selectedFile) {
      setError('Veuillez sélectionner un fichier CV avant de lancer l\'analyse.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Utilisation de FormData pour envoyer un fichier réel au backend
      const formData = new FormData();
      formData.append('cv', selectedFile);
      formData.append('language', 'fr');

      // On envoie le formData au service
      const response = await cvService.analyze(formData);

      if (response.data.success) {
        setSuccess('Analyse réussie ! Redirection...');
        const analysisId = response.data.data.analysis_id || response.data.data.id;

        setTimeout(() => {
          navigate(`/cv/analysis/${analysisId}`);
        }, 1500);
      }
    } catch (err) {
      console.error("Erreur upload:", err);
      setError(err.response?.data?.error || 'Erreur lors de la lecture du fichier par le serveur');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setError('');
    setSuccess('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900">Analyseur de CV IA</h1>
        <p className="mt-2 text-gray-600">Déposez votre fichier (PDF, Word ou Texte) pour une analyse instantanée</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 flex items-center shadow-sm">
          <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mr-3" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-400 flex items-center shadow-sm">
          <CheckCircleIcon className="h-5 w-5 text-green-400 mr-3" />
          <p className="text-sm text-green-700">{success}</p>
        </div>
      )}

      <div className="space-y-6">
        {/* Zone d'upload principale */}
        {!selectedFile ? (
          <div
            className={`border-3 border-dashed rounded-2xl p-12 text-center transition-all ${dragActive ? 'border-blue-500 bg-blue-50 scale-105' : 'border-gray-300 hover:border-blue-400'
              }`}
            onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
          >
            <CloudArrowUpIcon className="mx-auto h-16 w-16 text-blue-500 mb-4" />
            <p className="text-lg font-medium text-gray-700">Glissez votre CV ici</p>
            <p className="text-sm text-gray-500 mb-6">ou cliquez pour parcourir vos dossiers</p>

            <input
              ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => handleFileSelect(e.target.files[0])} className="hidden" id="file-upload"
            />
            <label htmlFor="file-upload" className="bg-blue-600 text-white py-3 px-8 rounded-full font-semibold hover:bg-blue-700 cursor-pointer shadow-md transition">
              Choisir un fichier
            </label>
          </div>
        ) : (
          /* Vue fichier sélectionné */
          <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center justify-between">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg mr-4">
                <DocumentTextIcon className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
            <button onClick={resetForm} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        )}

        <button
          onClick={analyzeCV}
          disabled={isLoading || !selectedFile}
          className={`w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg transition-all ${isLoading || !selectedFile ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
            }`}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin h-5 w-5 mr-3 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Extraction et analyse en cours...
            </span>
          ) : 'Lancer l\'analyse IA'}
        </button>
      </div>
    </div>
  );
};

export default CVUploader;