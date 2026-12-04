/**
 * world.js
 * Gerenciamento de comida, territórios/casas, colisões simples e ciclo dia/noite.
 * Spatial partitioning simplificado: usamos sempre distância ao quadrado (sem sqrt)
 * porque o elenco é pequeno (≤5 seres, ~20 comidas) — O(N²) aqui é barato o bastante.
 */

const DAY_LENGTH = 90;   // segundos de dia
const NIGHT_LENGTH = 38; // segundos de noite (≈30% do ciclo total)
const MAX_FOOD = 22;
const MAX_BEINGS = 5;

class World {
  constructor() {
    this.beings = [];
    this.food = [];      // {id, x, y}
    this.houses = [];    // {ownerId, x, y, w, h, hue}
    this.time = 0;       // segundos corridos no ciclo atual
    this.cycle = 'day';  // 'day' | 'night'
    this.cycleElapsed = 0;
    this._foodIdCounter = 1;
    this.logEntries = [];
    this.bounds = { minX: -1400, maxX: 1400, minY: -900, maxY: 900 };
  }

  isNight() { return this.cycle === 'night'; }

  beingById(id) { return this.beings.find(b => b.id === id) || null; }

  canAddBeing() { return this.beings.length < MAX_BEINGS; }

  addBeing(being) {
    if (!this.canAddBeing()) return false;
    this.beings.push(being);
    this.log(`${being.name} (${LIFE_GOALS[being.lifeGoal].label}) nasceu no mundo.`, '#64748b');
    return true;
  }

  log(message, color = '#94a3b8') {
    const date = new Date();
    const ts = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    this.logEntries.push({ ts, message, color });
    if (this.logEntries.length > 200) this.logEntries.shift();
    UI.pushLog(ts, message, color);
  }

  spawnFoodCluster() {
    if (this.food.length >= MAX_FOOD) return;
    const cx = rand(this.bounds.minX + 200, this.bounds.maxX - 200);
    const cy = rand(this.bounds.minY + 200, this.bounds.maxY - 200);
    const clusterSize = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < clusterSize && this.food.length < MAX_FOOD; i++) {
      this.food.push({
        id: this._foodIdCounter++,
        x: cx + rand(-60, 60),
        y: cy + rand(-60, 60)
      });
    }
  }

  nearestFood(pos, maxRangeSq = Infinity) {
    let best = null, bestDSq = maxRangeSq;
    for (const f of this.food) {
      const dSq = Vec2.distSq(pos, f);
      if (dSq < bestDSq) { bestDSq = dSq; best = f; }
    }
    return best;
  }

  consumeFood(foodId) {
    this.food = this.food.filter(f => f.id !== foodId);
  }

  /** Cria uma casa/território demarcado para o ser, se ele ainda não tiver uma. */
  buildHouse(being) {
    if (being.home) return;
    const home = { ownerId: being.id, x: being.pos.x, y: being.pos.y, w: 90, h: 90, hue: being.color.h };
    this.houses.push(home);
    being.home = home;
    this.log(`${being.name} construiu uma casa e demarcou território.`, being.color ? hslStr(being.color) : '#64748b');
  }

  houseAt(pos) {
    for (const h of this.houses) {
      if (Math.abs(pos.x - h.x) < h.w / 2 && Math.abs(pos.y - h.y) < h.h / 2) return h;
    }
    return null;
  }

  /** Avança o ciclo dia/noite. Retorna true se houve transição de fase. */
  tickCycle(dt) {
    this.cycleElapsed += dt;
    const limit = this.cycle === 'day' ? DAY_LENGTH : NIGHT_LENGTH;
    if (this.cycleElapsed >= limit) {
      this.cycle = this.cycle === 'day' ? 'night' : 'day';
      this.cycleElapsed = 0;
      this.log(this.cycle === 'night' ? 'A noite cai sobre o mundo.' : 'O sol nasce novamente.', '#f59e0b');
      return true;
    }
    return false;
  }

  cycleProgress() {
    const limit = this.cycle === 'day' ? DAY_LENGTH : NIGHT_LENGTH;
    return clamp(this.cycleElapsed / limit, 0, 1);
  }

  toJSON() {
    return {
      beings: this.beings.map(b => b.toJSON()),
      food: this.food,
      houses: this.houses,
      time: this.time,
      cycle: this.cycle,
      cycleElapsed: this.cycleElapsed
    };
  }

  static fromJSON(data) {
    const w = new World();
    w.beings = data.beings.map(b => Being.fromJSON(b));
    w.food = data.food || [];
    w.houses = data.houses || [];
    w.time = data.time || 0;
    w.cycle = data.cycle || 'day';
    w.cycleElapsed = data.cycleElapsed || 0;
    return w;
  }
}

function rand(min, max) { return min + Math.random() * (max - min); }
function hslStr(c) { return `hsl(${c.h}, ${c.s}%, ${c.l}%)`; }
