import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { auth } from './services/auth'; // Seulement 'auth' est utilisé
import {
  HomeIcon,
  BriefcaseIcon,
  DocumentTextIcon,
  ChartBarIcon,
  UserCircleIcon,
  CogIcon
} from '@heroicons/react/24/outline';

// --- IMPORT DES COMPOSANTS RÉELS ---
import LoginForm from './modules/auth/LoginForm';
import RegisterForm from './modules/auth/RegisterForm';
import CVUploader from './modules/cv/CVUploader';
import AnalysisResult from './modules/cv/AnalysisResult';
import JobList from './modules/jobs/JobList';
import JobPost from './modules/jobs/JobPost';
import Dashboard from './modules/dashboard/Dashboard';

// --- COMPOSANTS DE SECOURS (PLACEHOLDERS) ---
const MatchingPage = () => <div className="p-8 bg-white rounded-lg shadow"> <h2 className="text-2xl font-bold mb-4">Matching AI</h2> <p>Analyse de correspondance en cours...</p> </div>;
const ProfilePage = () => <div className="p-8 bg-white rounded-lg shadow"> <h2 className="text-2xl font-bold mb-4">Mon Profil</h2> <p>Gérez vos informations personnelles ici.</p> </div>;
const SettingsPage = () => <div className="p-8 bg-white rounded-lg shadow"> <h2 className="text-2xl font-bold mb-4">Paramètres</h2> <p>Configuration du compte.</p> </div>;

// --- LAYOUT AVEC NAVIGATION ---
const Layout = ({ children }) => {
  const [user, setUser] = useState(auth.getUser());
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    // Vérification régulière de l'utilisateur pour mettre à jour la Navbar
    const interval = setInterval(() => {
      const currentUser = auth.getUser();
      if (JSON.stringify(currentUser) !== JSON.stringify(user)) {
        setUser(currentUser);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = () => {
    auth.logout();
    window.location.href = '/login';
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'CV Analysis', href: '/cv/analyze', icon: DocumentTextIcon },
    { name: 'Jobs', href: '/jobs', icon: BriefcaseIcon },
    { name: 'Matches', href: '/dashboard/matches', icon: ChartBarIcon },
    { name: 'Profile', href: '/profile', icon: UserCircleIcon },
    { name: 'Settings', href: '/settings', icon: CogIcon },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center">
                <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">S</span>
                </div>
                <span className="ml-2 text-xl font-bold text-gray-900">Stage-PFE Pro</span>
              </Link>
            </div>

            <div className="hidden md:flex items-center space-x-4">
              {auth.isAuthenticated() ? (
                <>
                  {navigation.map((item) => (
                    <Link key={item.name} to={item.href} className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-blue-50">
                      {item.name}
                    </Link>
                  ))}
                  <div className="border-l pl-4 flex items-center">
                    <span className="text-sm font-medium text-gray-700 mr-2">{user?.name}</span>
                    <button onClick={handleLogout} className="text-sm text-red-600 hover:underline">Déconnexion</button>
                  </div>
                </>
              ) : (
                <div className="space-x-4">
                  <Link to="/login" className="text-sm font-medium text-gray-700">Sign in</Link>
                  <Link to="/register" className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg">Sign up</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 w-full">
        {children}
      </main>

      <footer className="bg-white border-t py-6 text-center text-gray-500 text-sm">
        © {new Date().getFullYear()} Stage-PFE Pro. Tous droits réservés.
      </footer>
    </div>
  );
};

// --- ROUTE PROTÉGÉE ---
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = auth.isAuthenticated();
  // Si non connecté, on redirige, sinon on affiche le contenu
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// --- COMPOSANT APP PRINCIPAL ---
const App = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          {/* Public */}
          <Route path="/" element={<div className="text-center py-20"> <h1 className="text-4xl font-bold mb-4">Trouvez votre stage PFE idéal</h1> <Link to="/login" className="bg-blue-600 text-white px-6 py-3 rounded-lg">Commencer</Link> </div>} />
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />

          {/* Protected Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/cv/analyze" element={<ProtectedRoute><CVUploader /></ProtectedRoute>} />
          <Route path="/cv/analysis/:id" element={<ProtectedRoute><AnalysisResult /></ProtectedRoute>} />
          <Route path="/jobs" element={<ProtectedRoute><JobList /></ProtectedRoute>} />
          <Route path="/jobs/:id" element={<ProtectedRoute><JobPost /></ProtectedRoute>} />

          {/* Routes de navigation demandées */}
          <Route path="/dashboard/matches" element={<ProtectedRoute><MatchingPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;