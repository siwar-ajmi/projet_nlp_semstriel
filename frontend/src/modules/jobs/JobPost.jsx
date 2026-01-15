import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { jobsService, cvService, matchingService } from '../../services/api';
import { 
  ArrowLeftIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  BuildingOfficeIcon,
  AcademicCapIcon,
  StarIcon,
  PaperAirplaneIcon,
  BookmarkIcon
} from '@heroicons/react/24/outline';
import { 
  StarIcon as StarIconSolid,
  BookmarkIcon as BookmarkIconSolid 
} from '@heroicons/react/24/solid';

const JobPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [job, setJob] = useState(null);
  const [cvAnalyses, setCvAnalyses] = useState([]);
  const [selectedCvId, setSelectedCvId] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMatchLoading, setIsMatchLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState('');
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');

  useEffect(() => {
    fetchJob();
    fetchCvAnalyses();
    checkIfSaved();
  }, [id]);

  const fetchJob = async () => {
    try {
      setIsLoading(true);
      const response = await jobsService.getJob(id);
      
      if (response.data.success) {
        setJob(response.data.data);
      } else {
        setError('Job not found');
      }
    } catch (err) {
      console.error('Error fetching job:', err);
      setError('Failed to load job');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCvAnalyses = async () => {
    try {
      const response = await cvService.listAnalyses({ limit: 10 });
      if (response.data.success) {
        setCvAnalyses(response.data.data.analyses);
        if (response.data.data.analyses.length > 0) {
          setSelectedCvId(response.data.data.analyses[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching CV analyses:', err);
    }
  };

  const checkIfSaved = async () => {
    try {
      // Check localStorage or API for saved jobs
      const savedJobs = JSON.parse(localStorage.getItem('saved_jobs') || '[]');
      setIsSaved(savedJobs.includes(id));
    } catch (err) {
      console.error('Error checking saved status:', err);
    }
  };

  const toggleSave = async () => {
    try {
      if (isSaved) {
        // Remove from saved
        const savedJobs = JSON.parse(localStorage.getItem('saved_jobs') || '[]');
        const newSavedJobs = savedJobs.filter(jobId => jobId !== id);
        localStorage.setItem('saved_jobs', JSON.stringify(newSavedJobs));
      } else {
        // Add to saved
        const response = await jobsService.saveJob(id);
        if (response.data.success) {
          const savedJobs = JSON.parse(localStorage.getItem('saved_jobs') || '[]');
          savedJobs.push(id);
          localStorage.setItem('saved_jobs', JSON.stringify(savedJobs));
        }
      }
      setIsSaved(!isSaved);
    } catch (err) {
      console.error('Error toggling save:', err);
    }
  };

  const calculateMatch = async () => {
    if (!selectedCvId) {
      setError('Please select a CV to analyze');
      return;
    }

    try {
      setIsMatchLoading(true);
      setMatchResult(null);
      
      const response = await matchingService.matchCV({
        cv_analysis_id: selectedCvId,
        filters: {}
      });
      
      if (response.data.success) {
        // Find this specific job in the matches
        const jobMatch = response.data.data.matches?.find(
          match => match.job?.id === id || match.job_offer?.id === id
        );
        
        if (jobMatch) {
          setMatchResult(jobMatch);
        } else {
          setError('No match found for this job');
        }
      } else {
        setError(response.data.error || 'Match calculation failed');
      }
    } catch (err) {
      console.error('Error calculating match:', err);
      setError('Failed to calculate match');
    } finally {
      setIsMatchLoading(false);
    }
  };

  const handleApply = async () => {
    if (!coverLetter.trim()) {
      setError('Please write a cover letter');
      return;
    }

    try {
      setIsApplying(true);
      const response = await jobsService.applyToJob(id, coverLetter);
      
      if (response.data.success) {
        alert('Application submitted successfully!');
        setApplyModalOpen(false);
        setCoverLetter('');
        navigate('/dashboard/applications');
      } else {
        setError(response.data.error || 'Application failed');
      }
    } catch (err) {
      console.error('Error applying:', err);
      setError(err.response?.data?.error || 'Failed to submit application');
    } finally {
      setIsApplying(false);
    }
  };

  const getMatchColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-blue-600 bg-blue-100';
    if (score >= 40) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading job...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <button
          onClick={() => navigate('/jobs')}
          className="flex items-center text-blue-600 hover:text-blue-800 mb-6"
        >
          <ArrowLeftIcon className="h-5 w-5 mr-2" />
          Back to Jobs
        </button>
        
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <p className="text-red-700">{error || 'Job not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header with Back Button */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/jobs')}
          className="flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeftIcon className="h-5 w-5 mr-2" />
          Back to Jobs
        </button>
      </div>

      {/* Job Header */}
      <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>
            <div className="flex items-center mt-2">
              <BuildingOfficeIcon className="h-5 w-5 text-gray-400 mr-2" />
              <span className="text-lg text-gray-700">{job.company}</span>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={toggleSave}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              title={isSaved ? 'Remove from saved' : 'Save job'}
            >
              {isSaved ? (
                <BookmarkIconSolid className="h-5 w-5 text-yellow-500" />
              ) : (
                <BookmarkIcon className="h-5 w-5 text-gray-400" />
              )}
            </button>
            <button
              onClick={() => setApplyModalOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
            >
              <PaperAirplaneIcon className="h-5 w-5 mr-2" />
              Apply Now
            </button>
          </div>
        </div>
        
        {/* Job Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {job.location && (
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <MapPinIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500">Location</p>
                <p className="font-medium">{job.location}</p>
              </div>
            </div>
          )}
          
          {job.salary_range && (
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <CurrencyDollarIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500">Salary</p>
                <p className="font-medium">{job.salary_range}</p>
              </div>
            </div>
          )}
          
          {job.min_experience !== undefined && (
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <BriefcaseIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500">Experience</p>
                <p className="font-medium">{job.min_experience}+ years</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Additional Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {job.posted_date && (
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <CalendarDaysIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500">Posted</p>
                <p className="font-medium">
                  {new Date(job.posted_date).toLocaleDateString('fr-FR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
          )}
          
          {job.required_degree && (
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <AcademicCapIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500">Education</p>
                <p className="font-medium">{job.required_degree}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Job Description */}
        <div className="lg:col-span-2 space-y-6">
          {/* Job Description */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Job Description</h2>
            <div className="prose max-w-none">
              <p className="whitespace-pre-wrap text-gray-700">{job.description}</p>
            </div>
          </div>

          {/* Required Skills */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Required Skills</h2>
            <div className="flex flex-wrap gap-3">
              {job.required_skills?.map((skill, index) => (
                <span
                  key={index}
                  className="px-4 py-2 bg-blue-100 text-blue-800 rounded-full font-medium"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          </div>

          {/* Company Info (if available) */}
          {job.company_info && (
            <div className="bg-white rounded-xl border shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">About {job.company}</h2>
              <p className="text-gray-700">{job.company_info}</p>
            </div>
          )}
        </div>

        {/* Right Column: Match Calculator and Actions */}
        <div className="space-y-6">
          {/* Match Calculator */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Check Your Match</h2>
            
            {cvAnalyses.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-gray-600 mb-4">You need to analyze your CV first</p>
                <button
                  onClick={() => navigate('/cv/analyze')}
                  className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Analyze Your CV
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select CV to match:
                  </label>
                  <select
                    value={selectedCvId}
                    onChange={(e) => setSelectedCvId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {cvAnalyses.map((cv) => (
                      <option key={cv.id} value={cv.id}>
                        CV from {new Date(cv.created_at).toLocaleDateString()} ({cv.skills?.length || 0} skills)
                      </option>
                    ))}
                  </select>
                </div>
                
                <button
                  onClick={calculateMatch}
                  disabled={isMatchLoading}
                  className={`w-full py-2.5 rounded-lg font-medium ${
                    isMatchLoading
                      ? 'bg-blue-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isMatchLoading ? 'Calculating...' : 'Calculate Match'}
                </button>
                
                {matchResult && (
                  <div className="mt-6 p-4 border rounded-lg bg-gray-50">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-gray-900">Match Result</h3>
                      <span className={`px-3 py-1 rounded-full font-bold ${getMatchColor(matchResult.match_score)}`}>
                        {Math.round(matchResult.match_score)}% Match
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Skills Match:</span>
                        <span className="font-medium">{Math.round(matchResult.skill_match * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Experience Match:</span>
                        <span className="font-medium">{Math.round(matchResult.experience_match * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Education Match:</span>
                        <span className="font-medium">{Math.round(matchResult.education_match * 100)}%</span>
                      </div>
                    </div>
                    
                    {matchResult.matching_skills && matchResult.matching_skills.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-medium text-gray-900 mb-2">Matching Skills:</h4>
                        <div className="flex flex-wrap gap-2">
                          {matchResult.matching_skills.slice(0, 5).map((skill, index) => (
                            <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <button
                      onClick={() => setApplyModalOpen(true)}
                      className="w-full mt-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Apply Now
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => setApplyModalOpen(true)}
                className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center"
              >
                <PaperAirplaneIcon className="h-5 w-5 mr-2" />
                Apply Now
              </button>
              
              <button
                onClick={toggleSave}
                className="w-full py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center"
              >
                {isSaved ? (
                  <>
                    <BookmarkIconSolid className="h-5 w-5 mr-2 text-yellow-500" />
                    Remove from Saved
                  </>
                ) : (
                  <>
                    <BookmarkIcon className="h-5 w-5 mr-2" />
                    Save Job
                  </>
                )}
              </button>
              
              <button
                onClick={() => window.print()}
                className="w-full py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Print Job Details
              </button>
              
              <button
                onClick={() => navigate('/jobs')}
                className="w-full py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Browse More Jobs
              </button>
            </div>
          </div>

          {/* Job Stats */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Job Statistics</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Applications:</span>
                <span className="font-medium">{job._count?.applications || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Matches:</span>
                <span className="font-medium">{job._count?.matches || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Required Skills:</span>
                <span className="font-medium">{job.required_skills?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Experience Required:</span>
                <span className="font-medium">{job.min_experience || 0}+ years</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {applyModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Apply for {job.title}</h2>
                <button
                  onClick={() => setApplyModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700">{error}</p>
                </div>
              )}
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cover Letter
                </label>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  rows={8}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Write your cover letter here...
Explain why you're a good fit for this position..."
                />
                <p className="mt-1 text-sm text-gray-500">
                  {coverLetter.length} characters
                </p>
              </div>
              
              <div className="flex space-x-4">
                <button
                  onClick={() => setApplyModalOpen(false)}
                  className="flex-1 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApply}
                  disabled={isApplying}
                  className={`flex-1 py-2.5 rounded-lg font-medium ${
                    isApplying
                      ? 'bg-blue-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isApplying ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
              
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Application Tips:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Mention specific skills from the job requirements</li>
                  <li>• Highlight relevant experience and achievements</li>
                  <li>• Explain why you're interested in this company</li>
                  <li>• Keep it professional but enthusiastic</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobPost;