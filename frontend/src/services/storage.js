// Service wrapper pour le localStorage avec gestion d'erreurs et expiration

const PREFIX = 'stage_pfe_';

class StorageService {
  constructor() {
    this.prefix = PREFIX;
  }

  // Générer une clé avec préfixe
  _getKey(key) {
    return `${this.prefix}${key}`;
  }

  // Sauvegarder une valeur
  set(key, value, ttl = null) {
    try {
      const item = {
        value,
        timestamp: Date.now(),
        ttl: ttl ? Date.now() + (ttl * 1000) : null
      };
      
      localStorage.setItem(this._getKey(key), JSON.stringify(item));
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde dans le storage:', error);
      return false;
    }
  }

  // Récupérer une valeur
  get(key) {
    try {
      const itemStr = localStorage.getItem(this._getKey(key));
      
      if (!itemStr) {
        return null;
      }

      const item = JSON.parse(itemStr);
      
      // Vérifier l'expiration
      if (item.ttl && Date.now() > item.ttl) {
        this.remove(key);
        return null;
      }

      return item.value;
    } catch (error) {
      console.error('Erreur lors de la récupération du storage:', error);
      return null;
    }
  }

  // Supprimer une valeur
  remove(key) {
    try {
      localStorage.removeItem(this._getKey(key));
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression du storage:', error);
      return false;
    }
  }

  // Supprimer toutes les valeurs avec un certain préfixe
  removeByPrefix(prefix) {
    try {
      const keysToRemove = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(this._getKey(prefix))) {
          keysToRemove.push(key);
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key));
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression par préfixe:', error);
      return false;
    }
  }

  // Vider complètement le storage de l'application
  clear() {
    try {
      const keysToRemove = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(this.prefix)) {
          keysToRemove.push(key);
        }
      }

      keysToRemove.forEach(key => localStorage.removeItem(key));
      return true;
    } catch (error) {
      console.error('Erreur lors du nettoyage du storage:', error);
      return false;
    }
  }

  // Obtenir toutes les clés avec un certain préfixe
  getKeys(prefix = '') {
    try {
      const keys = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(this._getKey(prefix))) {
          // Retirer le préfixe de l'application
          keys.push(key.substring(this.prefix.length));
        }
      }

      return keys;
    } catch (error) {
      console.error('Erreur lors de la récupération des clés:', error);
      return [];
    }
  }

  // Obtenir toutes les valeurs avec un certain préfixe
  getAll(prefix = '') {
    try {
      const result = {};
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(this._getKey(prefix))) {
          const value = this.get(key.substring(this.prefix.length));
          if (value !== null) {
            result[key.substring(this.prefix.length)] = value;
          }
        }
      }

      return result;
    } catch (error) {
      console.error('Erreur lors de la récupération de toutes les valeurs:', error);
      return {};
    }
  }

  // Vérifier si une clé existe et n'est pas expirée
  has(key) {
    return this.get(key) !== null;
  }

  // Incrémenter une valeur numérique
  increment(key, by = 1) {
    const current = this.get(key);
    const newValue = (current || 0) + by;
    this.set(key, newValue);
    return newValue;
  }

  // Décrémenter une valeur numérique
  decrement(key, by = 1) {
    return this.increment(key, -by);
  }

  // Sauvegarder un objet avec des valeurs par défaut
  setObject(key, updates) {
    const current = this.get(key) || {};
    const updated = { ...current, ...updates };
    this.set(key, updated);
    return updated;
  }

  // Mettre à jour une propriété d'un objet
  updateObject(key, prop, value) {
    const current = this.get(key) || {};
    current[prop] = value;
    this.set(key, current);
    return current;
  }

  // Supprimer une propriété d'un objet
  deleteObjectProp(key, prop) {
    const current = this.get(key);
    if (current && prop in current) {
      delete current[prop];
      this.set(key, current);
    }
    return current;
  }

  // Gestion de cache avec stratégie LRU (Least Recently Used)
  setWithLRU(key, value, maxSize = 50, ttl = null) {
    const cacheKey = `cache_${key}`;
    const lruKey = 'cache_lru';
    
    // Sauvegarder la valeur
    this.set(cacheKey, value, ttl);
    
    // Mettre à jour la liste LRU
    let lru = this.get(lruKey) || [];
    lru = lru.filter(k => k !== key);
    lru.unshift(key);
    
    // Limiter la taille
    if (lru.length > maxSize) {
      const removed = lru.pop();
      this.remove(`cache_${removed}`);
    }
    
    this.set(lruKey, lru);
  }

  getWithLRU(key) {
    const cacheKey = `cache_${key}`;
    const lruKey = 'cache_lru';
    
    const value = this.get(cacheKey);
    
    if (value !== null) {
      // Mettre à jour la position dans LRU
      let lru = this.get(lruKey) || [];
      lru = lru.filter(k => k !== key);
      lru.unshift(key);
      this.set(lruKey, lru);
    }
    
    return value;
  }
}

// Créer une instance singleton
const storageService = new StorageService();

// Export par défaut
export default storageService;

// Export des fonctions utilitaires
export const storage = storageService;