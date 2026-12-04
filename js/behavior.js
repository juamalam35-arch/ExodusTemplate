/**
 * behavior.js
 * Motor Behaviorista: Weighted Utility AI + Roleta Viciada, Reforço/Punição,
 * Generalização de Trauma (Condicionamento Clássico) e Aprendizado por Observação.
 * Complexidade O(N) onde N = número de ações (6). Custo de CPU praticamente zero.
 */

const Behavior = {

  /**
   * Calcula o peso final de cada ação = pesoBase * fatorUrgência * fatorTrauma.
   * Isso é o "Utility AI" leve citado no GDD, seção 3.1.
   */
  computeUtilities(being, world) {
    const w = { ...being.actionWeights };
    const s = being.stats;

    // Fatores de urgência fisiológica
    if (s.hunger > 80) w.eat *= 3.5;
    else if (s.hunger > 50) w.eat *= 1.8;

    if (s.energy < 25) { w.explore *= 0.3; w.attack *= 0.3; w.socialize *= 0.5; }
    if (s.stress > 70) { w.attack *= 1.6; w.explore *= 1.3; w.socialize *= 0.5; }

    // Noite: dormir/ir para casa (aproximado por "build"/"arrive em casa" via explore reduzido)
    if (world.isNight()) {
      if (being.home) w.explore *= 0.4;
      else w.stress = (w.stress || 0); // sem abrigo = fica mais vulnerável (tratado em applyStatTick)
    }

    // Generalização de trauma: reduz drasticamente ações sociais/agressivas perto de
    // seres cuja cor está dentro do raio de trauma, e aumenta a chance efetiva de fuga.
    const nearbyThreatTrauma = Behavior.maxNearbyTrauma(being, world);
    if (nearbyThreatTrauma > 0) {
      w.attack *= Math.max(0.1, 1 - nearbyThreatTrauma);
      w.socialize *= Math.max(0.1, 1 - nearbyThreatTrauma * 1.2);
      w.explore *= 1 + nearbyThreatTrauma; // vetor de fuga: foge explorando para longe
    }

    normalizeWeights(w);
    return w;
  },

  /** Maior nível de trauma relevante entre os seres visíveis no momento. */
  maxNearbyTrauma(being, world) {
    let max = 0;
    for (const other of world.beings) {
      if (other.id === being.id || !other.alive) continue;
      const dSq = Vec2.distSq(being.pos, other.pos);
      if (dSq <= being.visionRadius * being.visionRadius) {
        const t = being.traumaFor(other.color.h);
        if (t > max) max = t;
      }
    }
    return max;
  },

  /**
   * Roleta Viciada (Weighted Random Selection) — escolhe 1 ação dentre N
   * proporcionalmente ao peso normalizado.
   */
  pickAction(weights) {
    const r = Math.random();
    let acc = 0;
    for (const action of ACTIONS) {
      acc += weights[action];
      if (r <= acc) return action;
    }
    return ACTIONS[ACTIONS.length - 1];
  },

  /**
   * Reforço Positivo (+): +20% no peso da ação atual, normaliza as demais,
   * sobe Dopamina/Satisfação e dispara aprendizado por observação nos vizinhos.
   */
  reinforce(being, world) {
    const action = being.currentAction;
    being.actionWeights[action] = (being.actionWeights[action] || 0) + 0.20;
    normalizeWeights(being.actionWeights);
    being.stats.dopamine = clamp(being.stats.dopamine + 15, 0, 100);
    being.stats.stress = clamp(being.stats.stress - 5, 0, 100);
    being.lastStimulus = 'positive';
    world.log(`${being.name} foi reforçado positivamente em "${ACTION_LABELS[action]}".`, '#16a34a');
    Behavior.triggerObservationalLearning(being, action, world);
  },

  /**
   * Punição (-): -25% no peso da ação atual, sobe Estresse e força reavaliação
   * imediata. Se a ação envolvia outro ser, registra trauma de cor (generalização).
   */
  punish(being, world) {
    const action = being.currentAction;
    being.actionWeights[action] = Math.max(0.01, (being.actionWeights[action] || 0) - 0.25);
    normalizeWeights(being.actionWeights);
    being.stats.stress = clamp(being.stats.stress + 20, 0, 100);
    being.stats.dopamine = clamp(being.stats.dopamine - 10, 0, 100);
    being.lastStimulus = 'negative';
    being.actionTimer = 0; // força reavaliação imediata da próxima ação

    // Condicionamento Clássico: se havia um alvo (ataque/roubo/interação), gera trauma de matiz
    const target = world.beingById(being.targetEnemyId);
    if (target) {
      being.registerTrauma(target.color.h, 0.4);
      world.log(`${being.name} foi punido e passou a temer tons próximos a ${Math.round(target.color.h)}°.`, '#dc2626');
    } else {
      world.log(`${being.name} foi punido durante "${ACTION_LABELS[action]}".`, '#dc2626');
    }
  },

  /**
   * Aprendizado por Observação (Modelagem Social): seres dentro do raio de visão
   * que presenciaram a ação reforçada absorvem +5% de peso naquela ação.
   */
  triggerObservationalLearning(being, action, world) {
    for (const observer of world.beings) {
      if (observer.id === being.id || !observer.alive) continue;
      const dSq = Vec2.distSq(observer.pos, being.pos);
      if (dSq <= observer.visionRadius * observer.visionRadius) {
        observer.actionWeights[action] = (observer.actionWeights[action] || 0) + 0.05;
        normalizeWeights(observer.actionWeights);
        world.log(`${observer.name} observou e imitou parcialmente "${ACTION_LABELS[action]}" de ${being.name}.`, '#2563eb');
      }
    }
  },

  /** Gera a frase de monólogo interno (Pensamento Atual) a partir do estado. */
  generateThought(being, world) {
    const s = being.stats;
    if (s.hunger > 75) {
      const threat = Behavior.nearestFearedBeing(being, world);
      if (threat) return `Estou com muita fome, mas tenho medo de ir perto de ${threat.name}.`;
      return 'Estou com muita fome. Preciso encontrar comida.';
    }
    if (s.stress > 70) return 'Meu coração dispara. Algo aqui não está certo.';
    if (being.currentAction === 'attack') return 'Vou mostrar quem manda por aqui.';
    if (being.currentAction === 'steal') return 'Ninguém vai notar se eu pegar um pouco...';
    if (being.currentAction === 'build') return 'Preciso de um lugar para chamar de meu.';
    if (being.currentAction === 'socialize') return 'É bom não estar sozinho.';
    if (being.currentAction === 'explore') return 'O que mais existe por aí?';
    if (s.dopamine > 80) return 'Estou me sentindo muito bem agora.';
    return 'Só observando o mundo ao meu redor...';
  },

  nearestFearedBeing(being, world) {
    let best = null, bestTrauma = 0;
    for (const other of world.beings) {
      if (other.id === being.id || !other.alive) continue;
      const t = being.traumaFor(other.color.h);
      if (t > bestTrauma && Vec2.distSq(being.pos, other.pos) <= being.visionRadius * being.visionRadius) {
        bestTrauma = t; best = other;
      }
    }
    return bestTrauma > 0.15 ? best : null;
  }
};
