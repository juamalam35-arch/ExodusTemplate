/**
 * entity.js
 * Classe Ser: status fisiológicos, missão de vida, crenças, memória de trauma por cor
 * e pesos probabilísticos de ação (moldados por reforço/punição).
 */

const LIFE_GOALS = {
  acumulador: { label: 'O Acumulador', bonus: { steal: 0.15, build: 0.05 } },
  pacificador: { label: 'O Pacificador', bonus: { socialize: 0.2 } },
  predador: { label: 'O Predador', bonus: { attack: 0.2 } },
  arquiteto: { label: 'O Arquiteto', bonus: { build: 0.2 } },
  nomade: { label: 'O Nômade', bonus: { explore: 0.2 } }
};

const ACTIONS = ['eat', 'attack', 'socialize', 'build', 'steal', 'explore'];
const ACTION_LABELS = {
  eat: 'Comer', attack: 'Atacar', socialize: 'Socializar',
  build: 'Construir', steal: 'Roubar', explore: 'Explorar'
};

let _entityIdCounter = 1;

class Being {
  constructor({ name, lifeGoal, x, y, hue }) {
    this.id = _entityIdCounter++;
    this.name = name || `Ser-${this.id}`;
    this.lifeGoal = lifeGoal || 'nomade';
    this.color = { h: hue ?? Math.floor(Math.random() * 360), s: 65, l: 55 };

    this.pos = Vec2.create(x, y);
    this.vel = Vec2.create(0, 0);
    this.size = 22;

    // Crenças padrão (0.0 a 1.0)
    this.beliefs = {
      trust: round2(0.3 + Math.random() * 0.4),
      aggression: round2(0.1 + Math.random() * 0.4),
      greed: round2(0.1 + Math.random() * 0.4),
      curiosity: round2(0.3 + Math.random() * 0.5)
    };

    // Status
    this.stats = {
      hp: 100, hunger: 30, energy: 100, stress: 10, dopamine: 50
    };

    // Pesos base de ação — moldáveis por reforço/punição/imitação.
    this.actionWeights = {};
    ACTIONS.forEach(a => this.actionWeights[a] = 1 / ACTIONS.length);
    const bonus = LIFE_GOALS[this.lifeGoal]?.bonus || {};
    Object.entries(bonus).forEach(([k, v]) => this.actionWeights[k] += v);
    normalizeWeights(this.actionWeights);

    // Memória Associativa de Cores (trauma por matiz). Map<hueBucket, intensidade 0..1>
    this.hueTrauma = {};

    // Matriz de relacionamento (preenchida dinamicamente por id de outro ser)
    this.relationships = {};

    // Inventário e território
    this.inventory = { food: 0 };
    this.home = null; // {x, y, w, h, color}

    this.visionRadius = 220;
    this.currentAction = 'explore';
    this.currentThought = 'Observando o mundo ao meu redor...';
    this.targetFoodId = null;
    this.targetEnemyId = null;
    this.actionTimer = 0;
    this.lastStimulus = null; // 'positive' | 'negative' | null (para UI/fx)
    this.alive = true;
  }

  getRelationship(otherId) {
    if (!(otherId in this.relationships)) this.relationships[otherId] = 0;
    return this.relationships[otherId];
  }

  adjustRelationship(otherId, delta) {
    const cur = this.getRelationship(otherId);
    this.relationships[otherId] = clamp(cur + delta, -100, 100);
  }

  // Trauma é indexado por "balde" de matiz de 30 em 30 graus, como pede o GDD (±30°).
  hueBucket(hue) {
    return Math.floor(((hue % 360) + 360) % 360 / 30) * 30;
  }

  registerTrauma(hue, intensity = 0.35) {
    const bucket = this.hueBucket(hue);
    this.hueTrauma[bucket] = clamp((this.hueTrauma[bucket] || 0) + intensity, 0, 1);
  }

  traumaFor(hue) {
    const bucket = this.hueBucket(hue);
    return this.hueTrauma[bucket] || 0;
  }

  toJSON() {
    return {
      id: this.id, name: this.name, lifeGoal: this.lifeGoal, color: this.color,
      pos: this.pos, vel: this.vel, beliefs: this.beliefs, stats: this.stats,
      actionWeights: this.actionWeights, hueTrauma: this.hueTrauma,
      relationships: this.relationships, inventory: this.inventory, home: this.home,
      currentAction: this.currentAction, currentThought: this.currentThought
    };
  }

  static fromJSON(data) {
    const b = new Being({ name: data.name, lifeGoal: data.lifeGoal, x: data.pos.x, y: data.pos.y, hue: data.color.h });
    Object.assign(b, data);
    _entityIdCounter = Math.max(_entityIdCounter, data.id + 1);
    return b;
  }
}

function round2(n) { return Math.round(n * 100) / 100; }
function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function normalizeWeights(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (total <= 0) return;
  Object.keys(weights).forEach(k => weights[k] = weights[k] / total);
}
