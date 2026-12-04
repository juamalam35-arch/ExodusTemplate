/**
 * main.js
 * Game Loop (requestAnimationFrame), Ciclo Dia/Noite, Câmera e orquestração geral.
 */

const Main = {
  canvas: null, ctx: null,
  world: null,
  camera: { x: 0, y: 0, zoom: 1, mode: 'free', targetId: null },
  lastTs: 0,
  foodSpawnTimer: 0,
  dragging: false, dragStart: null, camStart: null,

  init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    UI.init();
    this.world = Storage.load() || new World();
    if (this.world.beings.length === 0) {
      // Semeia o mundo com um ser inicial para não começar vazio.
      this.world.addBeing(new Being({ name: 'Rex', lifeGoal: 'predador', x: 0, y: 0, hue: 10 }));
    }

    this.bindUI();
    Storage.startAutosave(() => this.world, 5000);
    requestAnimationFrame(ts => this.loop(ts));
  },

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  bindUI() {
    document.getElementById('btnNewBeing').onclick = () => this.openCreateModal();
    document.getElementById('btnCancelCreate').onclick = () => this.closeCreateModal();
    document.getElementById('btnConfirmCreate').onclick = () => this.confirmCreate();
    document.getElementById('btnFreeCam').onclick = () => this.setFreeCam();
    document.getElementById('btnReset').onclick = () => this.resetWorld();

    this.canvas.addEventListener('mousedown', e => this.onMouseDown(e));
    window.addEventListener('mousemove', e => this.onMouseMove(e));
    window.addEventListener('mouseup', () => this.onMouseUp());
    this.canvas.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    this.canvas.addEventListener('click', e => this.onClick(e));

    window.addEventListener('keydown', e => this.keys = { ...this.keys, [e.key.toLowerCase()]: true });
    window.addEventListener('keyup', e => this.keys = { ...this.keys, [e.key.toLowerCase()]: false });
    this.keys = {};
  },

  openCreateModal() {
    if (!this.world.canAddBeing()) {
      this.world.log('Limite de 5 seres atingido. Remova ou aguarde antes de criar outro.', '#dc2626');
      return;
    }
    document.getElementById('createModal').classList.remove('hidden');
  },
  closeCreateModal() { document.getElementById('createModal').classList.add('hidden'); },

  confirmCreate() {
    const name = document.getElementById('inputName').value.trim() || `Ser-${Date.now() % 1000}`;
    const lifeGoal = document.getElementById('inputLifeGoal').value;
    const x = rand(-300, 300), y = rand(-200, 200);
    const being = new Being({ name, lifeGoal, x, y });
    this.world.addBeing(being);
    this.closeCreateModal();
    document.getElementById('inputName').value = '';
  },

  setFreeCam() {
    this.camera.mode = 'free';
    this.camera.targetId = null;
    UI.select(null);
  },

  resetWorld() {
    Storage.reset();
    this.world = new World();
    this.world.addBeing(new Being({ name: 'Rex', lifeGoal: 'predador', x: 0, y: 0, hue: 10 }));
    this.setFreeCam();
    UI.logPanelEl.innerHTML = '';
  },

  // --- Câmera / input ---
  onMouseDown(e) {
    this.dragging = true;
    this.canvas.classList.add('grabbing');
    this.dragStart = { x: e.clientX, y: e.clientY };
    this.camStart = { x: this.camera.x, y: this.camera.y };
  },
  onMouseMove(e) {
    if (!this.dragging) return;
    this.camera.mode = 'free';
    this.camera.targetId = null;
    const dx = (e.clientX - this.dragStart.x) / this.camera.zoom;
    const dy = (e.clientY - this.dragStart.y) / this.camera.zoom;
    this.camera.x = this.camStart.x - dx;
    this.camera.y = this.camStart.y - dy;
  },
  onMouseUp() { this.dragging = false; this.canvas.classList.remove('grabbing'); },
  onWheel(e) {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    this.camera.zoom = clamp(this.camera.zoom * (1 + delta), 0.35, 2.2);
  },
  onClick(e) {
    const world = this.screenToWorld(e.clientX, e.clientY);
    let closest = null, closestDSq = 40 * 40;
    for (const b of this.world.beings) {
      const dSq = Vec2.distSq(world, b.pos);
      if (dSq < closestDSq) { closestDSq = dSq; closest = b; }
    }
    if (closest) {
      this.camera.mode = 'focus';
      this.camera.targetId = closest.id;
      UI.select(closest.id);
    }
  },

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.canvas.width / 2) / this.camera.zoom + this.camera.x,
      y: (sy - this.canvas.height / 2) / this.camera.zoom + this.camera.y
    };
  },
  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camera.x) * this.camera.zoom + this.canvas.width / 2,
      y: (wy - this.camera.y) * this.camera.zoom + this.canvas.height / 2
    };
  },

  updateCamera(dt) {
    const speed = 420 / this.camera.zoom;
    if (this.camera.mode === 'free') {
      if (this.keys['w']) this.camera.y -= speed * dt;
      if (this.keys['s']) this.camera.y += speed * dt;
      if (this.keys['a']) this.camera.x -= speed * dt;
      if (this.keys['d']) this.camera.x += speed * dt;
    } else if (this.camera.mode === 'focus') {
      const target = this.world.beingById(this.camera.targetId);
      if (!target) { this.setFreeCam(); return; }
      this.camera.x += (target.pos.x - this.camera.x) * Math.min(1, dt * 3);
      this.camera.y += (target.pos.y - this.camera.y) * Math.min(1, dt * 3);
    }
  },

  // --- Ações de reforço/punição vindas do Inspetor ---
  reinforceSelected() {
    const being = this.world.beingById(UI.selectedId);
    if (!being) return;
    Behavior.reinforce(being, this.world);
    const screenPos = this.worldToScreen(being.pos.x, being.pos.y);
    UI.spawnFx(being.pos.x, being.pos.y, screenPos, true);
    Storage.save(this.world);
  },
  punishSelected() {
    const being = this.world.beingById(UI.selectedId);
    if (!being) return;
    Behavior.punish(being, this.world);
    const screenPos = this.worldToScreen(being.pos.x, being.pos.y);
    UI.spawnFx(being.pos.x, being.pos.y, screenPos, false);
    Storage.save(this.world);
  },

  // --- Loop principal ---
  loop(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0);
    this.lastTs = ts;

    this.update(dt);
    this.render();

    requestAnimationFrame(t => this.loop(t));
  },

  update(dt) {
    const world = this.world;
    world.time += dt;
    world.tickCycle(dt);

    this.foodSpawnTimer += dt;
    const spawnRate = world.isNight() ? 4.5 : 2.2;
    if (this.foodSpawnTimer > spawnRate) { this.foodSpawnTimer = 0; world.spawnFoodCluster(); }

    for (const being of world.beings) this.updateBeing(being, dt);

    this.updateCamera(dt);

    if (UI.selectedId) {
      const b = world.beingById(UI.selectedId);
      UI.renderInspector(b, world);
    }
    this.updateHud();
  },

  updateHud() {
    const label = document.getElementById('dayNightLabel');
    const clock = document.getElementById('clockLabel');
    const isNight = this.world.isNight();
    label.textContent = isNight ? '🌙 Noite' : '☀ Dia';
    label.className = `text-xs px-2 py-0.5 rounded-full font-medium ${isNight ? 'bg-slate-700 text-slate-100' : 'bg-amber-100 text-amber-700'}`;
    const pct = Math.round(this.world.cycleProgress() * 100);
    clock.textContent = `${isNight ? 'Noite' : 'Dia'} ${pct}%`;
  },

  updateBeing(being, dt) {
    if (!being.alive) return;
    const world = this.world;
    const nightFactor = world.isNight() ? 2 : 1;

    // --- Decaimento fisiológico ---
    being.stats.hunger = clamp(being.stats.hunger + 1.1 * nightFactor * dt, 0, 100);
    being.stats.energy = clamp(being.stats.energy - (world.isNight() ? 2.2 : 0.9) * dt, 0, 100);
    being.stats.stress = clamp(being.stats.stress + (being.home ? -0.4 : 0.3) * dt, 0, 100);
    if (being.stats.hunger >= 95) being.stats.hp = clamp(being.stats.hp - 1.5 * dt, 0, 100);
    if (!being.home && world.isNight()) being.stats.stress = clamp(being.stats.stress + 1.2 * dt, 0, 100);

    // Regeneração acelerada em casa durante a noite
    if (being.home && world.isNight()) {
      const inHouse = Math.abs(being.pos.x - being.home.x) < being.home.w && Math.abs(being.pos.y - being.home.y) < being.home.h;
      if (inHouse) being.stats.hp = clamp(being.stats.hp + 4 * dt, 0, 100);
    }

    // --- Decisão de ação (reavalia periodicamente) ---
    being.actionTimer -= dt;
    if (being.actionTimer <= 0) {
      const utilities = Behavior.computeUtilities(being, world);
      being.currentAction = Behavior.pickAction(utilities);
      being.currentThought = Behavior.generateThought(being, world);
      being.actionTimer = 1.4 + Math.random() * 1.2;
      being.targetEnemyId = null;
    }

    // --- Execução vetorial da ação (steering) ---
    this.executeAction(being, dt);

    // Mantém o ser dentro dos limites do mundo
    being.pos.x = clamp(being.pos.x, world.bounds.minX, world.bounds.maxX);
    being.pos.y = clamp(being.pos.y, world.bounds.minY, world.bounds.maxY);
  },

  executeAction(being, dt) {
    const world = this.world;
    const maxSpeed = 70, maxForce = 220;

    switch (being.currentAction) {
      case 'eat': {
        const food = world.nearestFood(being.pos, 900 * 900);
        if (food) {
          const dSq = Vec2.distSq(being.pos, food);
          if (dSq < 24 * 24) {
            world.consumeFood(food.id);
            being.stats.hunger = clamp(being.stats.hunger - 35, 0, 100);
            being.inventory.food += Math.random() > 0.6 ? 1 : 0;
            world.log(`${being.name} comeu.`, hslStr(being.color));
          } else {
            const f = Steering.arrive(being.pos, being.vel, food, maxSpeed);
            Steering.applyForce(being, f, maxForce, maxSpeed, dt);
          }
        } else {
          const f = Steering.wander(being, maxSpeed * 0.6);
          Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'attack': {
        const enemy = this.findNearestOther(being, 500 * 500, o => being.traumaFor(o.color.h) < 0.5);
        if (enemy) {
          being.targetEnemyId = enemy.id;
          const dSq = Vec2.distSq(being.pos, enemy.pos);
          if (dSq < 30 * 30) {
            enemy.stats.hp = clamp(enemy.stats.hp - 12 * dt * 4, 0, 100);
            enemy.stats.stress = clamp(enemy.stats.stress + 10 * dt * 4, 0, 100);
            being.adjustRelationship(enemy.id, -3);
            enemy.adjustRelationship(being.id, -5);
            if (Math.random() < 0.02) world.log(`${being.name} atacou ${enemy.name}!`, '#b91c1c');
          } else {
            const f = Steering.seek(being.pos, being.vel, enemy.pos, maxSpeed);
            Steering.applyForce(being, f, maxForce, maxSpeed, dt);
          }
        } else {
          const f = Steering.wander(being, maxSpeed * 0.6);
          Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'socialize': {
        const friend = this.findNearestOther(being, 600 * 600, o => being.traumaFor(o.color.h) < 0.4);
        if (friend) {
          const dSq = Vec2.distSq(being.pos, friend.pos);
          if (dSq < 50 * 50) {
            being.adjustRelationship(friend.id, 2 * dt);
            friend.adjustRelationship(being.id, 2 * dt);
            being.stats.stress = clamp(being.stats.stress - 3 * dt, 0, 100);
            if (being.inventory.food > 0 && Math.random() < 0.01) {
              being.inventory.food--; friend.stats.hunger = clamp(friend.stats.hunger - 15, 0, 100);
              world.log(`${being.name} compartilhou comida com ${friend.name}.`, '#0ea5e9');
            }
          } else {
            const f = Steering.seek(being.pos, being.vel, friend.pos, maxSpeed * 0.7);
            Steering.applyForce(being, f, maxForce, maxSpeed, dt);
          }
        } else {
          const f = Steering.wander(being, maxSpeed * 0.5);
          Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'build': {
        if (!being.home) {
          world.buildHouse(being);
        } else {
          const f = Steering.arrive(being.pos, being.vel, being.home, maxSpeed);
          Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'steal': {
        const target = this.findNearestOther(being, 500 * 500, o => o.home && o.getRelationship(being.id) < 40);
        if (target && target.home) {
          const dSq = Vec2.distSq(being.pos, target.home);
          if (dSq < 50 * 50 && target.inventory.food > 0 && Math.random() < 0.02) {
            target.inventory.food--; being.inventory.food++;
            target.adjustRelationship(being.id, -15);
            world.log(`${being.name} roubou comida de ${target.name}. ${target.name} ficou furioso!`, '#ca8a04');
          } else {
            const f = Steering.seek(being.pos, being.vel, target.home, maxSpeed);
            Steering.applyForce(being, f, maxForce, maxSpeed, dt);
          }
        } else {
          const f = Steering.wander(being, maxSpeed * 0.6);
          Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'explore':
      default: {
        const threat = Behavior.nearestFearedBeing(being, this.world);
        const f = threat ? Steering.flee(being.pos, being.vel, threat.pos, maxSpeed * 1.2)
                          : Steering.wander(being, maxSpeed);
        Steering.applyForce(being, f, maxForce, maxSpeed, dt);
        break;
      }
    }
  },

  findNearestOther(being, maxDSq, filterFn) {
    let best = null, bestDSq = maxDSq;
    for (const o of this.world.beings) {
      if (o.id === being.id || !o.alive) continue;
      if (filterFn && !filterFn(o)) continue;
      const dSq = Vec2.distSq(being.pos, o.pos);
      if (dSq < bestDSq) { bestDSq = dSq; best = o; }
    }
    return best;
  },

  // --- Renderização ---
  render() {
    const ctx = this.ctx, world = this.world;
    const w = this.canvas.width, h = this.canvas.height;

    // Fundo: branco de dia, cinza-ardósia escuro à noite (transição suave)
    const t = world.isNight() ? Math.min(1, world.cycleElapsed / 6) : Math.max(0, 1 - world.cycleElapsed / 6);
    const bg = lerpColor([255, 255, 255], [30, 41, 59], world.isNight() ? Math.min(1, t) : Math.min(1, 1 - t));
    ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
    ctx.fillRect(0, 0, w, h);

    ctx.save();

    // Território/casas
    for (const house of world.houses) {
      const p = this.worldToScreen(house.x, house.y);
      ctx.fillStyle = `hsla(${house.hue}, 70%, 60%, 0.18)`;
      ctx.strokeStyle = `hsla(${house.hue}, 70%, 45%, 0.5)`;
      ctx.lineWidth = 1.5;
      const hw = house.w * this.camera.zoom, hh = house.h * this.camera.zoom;
      ctx.fillRect(p.x - hw / 2, p.y - hh / 2, hw, hh);
      ctx.strokeRect(p.x - hw / 2, p.y - hh / 2, hw, hh);
    }

    // Comida
    for (const f of world.food) {
      const p = this.worldToScreen(f.x, f.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fillStyle = world.isNight() ? '#86efac' : '#22c55e';
      ctx.fill();
    }

    // Seres
    for (const being of world.beings) {
      this.drawBeing(being, world.isNight());
    }

    ctx.restore();
  },

  drawBeing(being, isNight) {
    const ctx = this.ctx;
    const p = this.worldToScreen(being.pos.x, being.pos.y);
    const size = being.size * this.camera.zoom;
    const c = being.color;

    // Raio de visão (sutil, só quando selecionado)
    if (UI.selectedId === being.id) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, being.visionRadius * this.camera.zoom, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(100,116,139,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Borda dinâmica: cor conforme estresse/dopamina
    let borderColor = '#1e293b';
    if (being.stats.stress > 65) borderColor = '#dc2626';
    else if (being.stats.dopamine > 70) borderColor = '#22c55e';

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = `hsl(${c.h}, ${c.s}%, ${isNight ? c.l * 0.75 : c.l}%)`;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = UI.selectedId === being.id ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Nome
    ctx.fillStyle = isNight ? '#e2e8f0' : '#334155';
    ctx.font = `${11 * Math.max(0.8, this.camera.zoom)}px ui-sans-serif, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(being.name, p.x, p.y - size / 2 - 6);
  }
};

function lerpColor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

window.addEventListener('DOMContentLoaded', () => Main.init());
