/**
 * storage.js
 * Gerenciamento de Cache (localStorage): salvar, carregar e resetar o estado do mundo.
 * Serialização em JSON leve, a cada 5s ou imediatamente após Reforçar/Punir.
 */

const Storage = {
  KEY: 'template-exodus-save-v1',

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

  /** Autosave periódico — chamado pelo loop principal a cada intervalo fixo. */
  startAutosave(getWorld, intervalMs = 5000) {
    setInterval(() => Storage.save(getWorld()), intervalMs);
  }
};
