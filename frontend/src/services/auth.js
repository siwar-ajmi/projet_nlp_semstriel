// Service pour la gestion de l'authentification et du stockage local

const TOKEN_KEY = 'stage_pfe_token';
const USER_KEY = 'stage_pfe_user';

// Sauvegarder le token
export const saveToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    return true;
  } catch (error) {
    console.error('Erreur lors de la sauvegarde du token:', error);
    return false;
  }
};

// Récupérer le token
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Erreur lors de la récupération du token:', error);
    return null;
  }
};

// Supprimer le token
export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return true;
  } catch (error) {
    console.error('Erreur lors de la suppression du token:', error);
    return false;
  }
};

// Sauvegarder les informations utilisateur
export const saveUser = (user) => {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return true;
  } catch (error) {
    console.error('Erreur lors de la sauvegarde de l\'utilisateur:', error);
    return false;
  }
};

// Récupérer les informations utilisateur
export const getUser = () => {
  try {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    return null;
  }
};

// Vérifier si l'utilisateur est connecté
export const isAuthenticated = () => {
  const token = getToken();
  const user = getUser();
  return !!(token && user);
};

// Vérifier le rôle de l'utilisateur
export const hasRole = (role) => {
  const user = getUser();
  return user?.role === role;
};

// Vérifier si l'utilisateur a au moins un des rôles spécifiés
export const hasAnyRole = (roles) => {
  const user = getUser();
  return roles.includes(user?.role);
};

// Déconnexion complète
export const logout = () => {
  clearToken();
  // Rediriger vers la page de login
  window.location.href = '/login';
};

// Initialiser l'authentification depuis les données de connexion
export const initAuth = (data) => {
  // Support both full Axios response (obj.data) or direct data object
  const authData = data.data || data;
  const { token, user } = authData;

  if (token && user) {
    saveToken(token);
    saveUser(user);
    return true;
  }

  return false;
};

// Middleware pour les routes protégées
export const requireAuth = (to, from, next) => {
  if (isAuthenticated()) {
    next();
  } else {
    next('/login');
  }
};

// Middleware pour les rôles spécifiques
export const requireRole = (role) => {
  return (to, from, next) => {
    if (isAuthenticated() && hasRole(role)) {
      next();
    } else {
      next('/unauthorized');
    }
  };
};

// Middleware pour les rôles multiples
export const requireAnyRole = (roles) => {
  return (to, from, next) => {
    if (isAuthenticated() && hasAnyRole(roles)) {
      next();
    } else {
      next('/unauthorized');
    }
  };
};

// Middleware pour les utilisateurs non authentifiés
export const requireGuest = (to, from, next) => {
  if (!isAuthenticated()) {
    next();
  } else {
    next('/dashboard');
  }
};

// Vérifier si le token est expiré (basique)
export const isTokenExpired = () => {
  const token = getToken();
  if (!token) return true;

  try {
    // Décoder le token JWT (partie payload)
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiry = payload.exp;

    if (!expiry) return false;

    // Vérifier l'expiration
    return Date.now() >= expiry * 1000;
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error);
    return true;
  }
};

// Rafraîchir l'utilisateur (pour mettre à jour les données)
export const refreshUser = async () => {
  const token = getToken();
  if (!token) return false;

  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (response.ok) {
      const user = await response.json();
      saveUser(user.data);
      return true;
    }

    return false;
  } catch (error) {
    console.error('Erreur lors du rafraîchissement de l\'utilisateur:', error);
    return false;
  }
};

// --- CORRECTION : AJOUT DE L'EXPORTATION NOMMÉE 'auth' ---
// Cela permet de faire : import { auth } from './services/auth'
export const auth = {
  saveToken,
  getToken,
  clearToken,
  saveUser,
  getUser,
  isAuthenticated,
  hasRole,
  hasAnyRole,
  logout,
  initAuth,
  requireAuth,
  requireRole,
  requireAnyRole,
  requireGuest,
  isTokenExpired,
  refreshUser,
};

// Export par défaut (optionnel mais recommandé pour la compatibilité)
export default auth;