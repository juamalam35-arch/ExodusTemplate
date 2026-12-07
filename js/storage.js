/**
 * storage.js
 * Gerenciamento de Cache (localStorage): salvar, carregar, tutorial e resetar.
 */

const Storage = {
  KEY: 'template-exodus-save-v1',
  TUTORIAL_KEY: 'template-exodus-tutorial-seen-v1',

  save(world) {
    try {
      const payload = JSON.stringify(world.toJSON());
      localStorage.setItem(Storage.KEY, payload);
    } catch (e) {
      console.warn('Falha ao salvar estado no localStorage:', e);
    }
  },

  load() {
    try {
      const raw = localStorage.getItem(Storage.KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return World.fromJSON(data);
    } catch (e) {
      console.warn('Falha ao carregar estado salvo:', e);
      return null;
    }
  },

  reset() {
    localStorage.removeItem(Storage.KEY);
  },

  hasSeenTutorial() {
    try {
      return localStorage.getItem(Storage.TUTORIAL_KEY) === '1';
    } catch (e) {
      return false;
    }
  },

  markTutorialSeen() {
    try {
      localStorage.setItem(Storage.TUTORIAL_KEY, '1');
    } catch (e) {}
  },

  clearTutorialSeen() {
    try {
      localStorage.removeItem(Storage.TUTORIAL_KEY);
    } catch (e) {}
  },

  startAutosave(getWorld, intervalMs = 5000) {
    setInterval(() => Storage.save(getWorld()), intervalMs);
  }
};
