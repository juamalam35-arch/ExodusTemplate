/**
 * main.js
 * Game Loop, Ciclo Dia/Noite, Câmera e Gestos Touch/Mouse.
 */

const Main = {
  canvas: null, ctx: null,
  world: null,
  camera: { x: 0, y: 0, zoom: 1, mode: 'free', targetId: null },
  lastTs: 0,
  foodSpawnTimer: 0,
  uiRefreshTimer: 0,
  dragging: false, dragStart: null, camStart: null, didDrag: false,
  pinchStartDist: 0, pinchStartZoom: 1,
  keys: {},

  init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    UI.init();
    this.world = Storage.load() || new World();
    if (this.world.beings.length === 0) {
      this.world.addBeing(new Being({ name: 'Rex', lifeGoal: 'predador', x: -60, y: 0, hue: 10 }));
      this.world.addBeing(new Being({ name: 'Lyra', lifeGoal: 'pacificador', x: 70, y: 20, hue: 205 }));
    }

    this.bindUI();
    Storage.startAutosave(() => this.world, 5000);
    requestAnimationFrame(ts => this.loop(ts));
  },

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },

  bindUI() {
    document.getElementById('btnNewBeing').onclick = () => this.openCreateModal();
    document.getElementById('btnNewBeingMobile').onclick = () => this.openCreateModal();
    document.getElementById('btnCancelCreate').onclick = () => this.closeCreateModal();
    document.getElementById('btnCloseCreate').onclick = () => this.closeCreateModal();
    document.getElementById('btnConfirmCreate').onclick = () => this.confirmCreate();
    document.getElementById('btnFreeCam').onclick = () => this.setFreeCam();
    document.getElementById('btnFreeCamMobile').onclick = () => { this.setFreeCam(); closeMenu(); };
    document.getElementById('btnReset').onclick = () => this.resetWorld();
    document.getElementById('btnResetMobile').onclick = () => { this.resetWorld(); closeMenu(); };
    document.getElementById('btnTutorial').onclick = () => UI.openTutorial();
    document.getElementById('btnTutorialMobile').onclick = () => { UI.openTutorial(); closeMenu(); };

    const menuDropdown = document.getElementById('mobileMenuDropdown');
    const closeMenu = () => menuDropdown.classList.add('hidden');
    document.getElementById('btnMobileMenu').onclick = (e) => {
      e.stopPropagation();
      menuDropdown.classList.toggle('hidden');
    };
    window.addEventListener('click', (e) => {
      if (!menuDropdown.contains(e.target) && e.target.id !== 'btnMobileMenu') closeMenu();
    });

    document.getElementById('btnZoomIn').onclick = () => { this.camera.zoom = clamp(this.camera.zoom * 1.2, 0.35, 2.4); };
    document.getElementById('btnZoomOut').onclick = () => { this.camera.zoom = clamp(this.camera.zoom / 1.2, 0.35, 2.4); };
    document.getElementById('btnCenterCam').onclick = () => { this.setFreeCam(); this.camera.x = 0; this.camera.y = 0; };

    // Mouse
    this.canvas.addEventListener('mousedown', e => {
      this.dragging = true;
      this.didDrag = false;
      this.canvas.classList.add('grabbing');
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.camStart = { x: this.camera.x, y: this.camera.y };
    });
    window.addEventListener('mousemove', e => {
      if (!this.dragging) return;
      const dist = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y);
      if (dist > 6) {
        this.didDrag = true;
        this.camera.mode = 'free';
        this.camera.targetId = null;
      }
      this.camera.x = this.camStart.x - (e.clientX - this.dragStart.x) / this.camera.zoom;
      this.camera.y = this.camStart.y - (e.clientY - this.dragStart.y) / this.camera.zoom;
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
      this.canvas.classList.remove('grabbing');
    });
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      this.camera.zoom = clamp(this.camera.zoom * (1 + delta), 0.35, 2.4);
    }, { passive: false });
    this.canvas.addEventListener('click', e => {
      if (this.didDrag) return;
      this.selectAtScreen(e.clientX, e.clientY);
    });

    // Touch (1-finger pan + tap, 2-finger pinch zoom)
    this.canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        this.dragging = true;
        this.didDrag = false;
        this.dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        this.camStart = { x: this.camera.x, y: this.camera.y };
      } else if (e.touches.length === 2) {
        this.dragging = false;
        this.didDrag = true;
        this.pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        this.pinchStartZoom = this.camera.zoom;
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (e.touches.length === 1 && this.dragging) {
        const tx = e.touches[0].clientX, ty = e.touches[0].clientY;
        if (Math.hypot(tx - this.dragStart.x, ty - this.dragStart.y) > 8) {
          this.didDrag = true;
          this.camera.mode = 'free';
          this.camera.targetId = null;
        }
        this.camera.x = this.camStart.x - (tx - this.dragStart.x) / this.camera.zoom;
        this.camera.y = this.camStart.y - (ty - this.dragStart.y) / this.camera.zoom;
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (this.pinchStartDist > 0) {
          this.camera.zoom = clamp(this.pinchStartZoom * (dist / this.pinchStartDist), 0.35, 2.4);
        }
      }
    }, { passive: false });

    this.canvas.addEventListener('touchend', e => {
      if (e.touches.length === 0 && !this.didDrag && this.dragStart) {
        this.selectAtScreen(this.dragStart.x, this.dragStart.y);
      }
      if (e.touches.length < 2) this.pinchStartDist = 0;
      if (e.touches.length === 0) this.dragging = false;
    });

    window.addEventListener('keydown', e => { this.keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
  },

  selectAtScreen(sx, sy) {
    const worldPt = this.screenToWorld(sx, sy);
    const hitR = Math.max(36, 44 / this.camera.zoom);
    let closest = null, closestDSq = hitR * hitR;
    for (const b of this.world.beings) {
      if (!b.alive) continue;
      const dSq = Vec2.distSq(worldPt, b.pos);
      if (dSq < closestDSq) { closestDSq = dSq; closest = b; }
    }
    if (closest) {
      this.camera.mode = 'focus';
      this.camera.targetId = closest.id;
      UI.select(closest.id);
      UI.renderInspector(closest, this.world);
    }
  },

  openCreateModal() {
    if (!this.world.canAddBeing()) {
      this.world.log('Limite de 5 seres ativos atingido.', '#f87171');
      return;
    }
    document.getElementById('createModal').classList.remove('hidden');
  },
  closeCreateModal() { document.getElementById('createModal').classList.add('hidden'); },

  confirmCreate() {
    const name = document.getElementById('inputName').value.trim() || `Ser-${Date.now() % 1000}`;
    const lifeGoal = document.getElementById('inputLifeGoal').value;
    const x = rand(-250, 250), y = rand(-180, 180);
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
    Storage.clearTutorialSeen();
    this.world = new World();
    this.world.addBeing(new Being({ name: 'Rex', lifeGoal: 'predador', x: -60, y: 0, hue: 10 }));
    this.world.addBeing(new Being({ name: 'Lyra', lifeGoal: 'pacificador', x: 70, y: 20, hue: 205 }));
    this.setFreeCam();
    UI.clearLogs();
    UI.openTutorial();
  },

  screenToWorld(sx, sy) {
    return {
      x: (sx - window.innerWidth / 2) / this.camera.zoom + this.camera.x,
      y: (sy - window.innerHeight / 2) / this.camera.zoom + this.camera.y
    };
  },
  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camera.x) * this.camera.zoom + window.innerWidth / 2,
      y: (wy - this.camera.y) * this.camera.zoom + window.innerHeight / 2
    };
  },

  updateCamera(dt) {
    const speed = 420 / this.camera.zoom;
    if (this.camera.mode === 'free') {
      if (this.keys['w'] || this.keys['arrowup']) this.camera.y -= speed * dt;
      if (this.keys['s'] || this.keys['arrowdown']) this.camera.y += speed * dt;
      if (this.keys['a'] || this.keys['arrowleft']) this.camera.x -= speed * dt;
      if (this.keys['d'] || this.keys['arrowright']) this.camera.x += speed * dt;
    } else if (this.camera.mode === 'focus') {
      const target = this.world.beingById(this.camera.targetId);
      if (!target || !target.alive) { this.setFreeCam(); return; }
      this.camera.x += (target.pos.x - this.camera.x) * Math.min(1, dt * 3.5);
      this.camera.y += (target.pos.y - this.camera.y) * Math.min(1, dt * 3.5);
    }
  },

  reinforceSelected() {
    const being = this.world.beingById(UI.selectedId);
    if (!being || !being.alive) return;
    Behavior.reinforce(being, this.world);
    UI.spawnFx(this.worldToScreen(being.pos.x, being.pos.y), true);
    UI.renderInspector(being, this.world);
    Storage.save(this.world);
  },

  punishSelected() {
    const being = this.world.beingById(UI.selectedId);
    if (!being || !being.alive) return;
    Behavior.punish(being, this.world);
    UI.spawnFx(this.worldToScreen(being.pos.x, being.pos.y), false);
    UI.renderInspector(being, this.world);
    Storage.save(this.world);
  },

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

    this.uiRefreshTimer += dt;
    if (this.uiRefreshTimer >= 0.25) {
      this.uiRefreshTimer = 0;
      if (UI.selectedId) {
        const b = world.beingById(UI.selectedId);
        UI.renderInspector(b, world);
      }
      this.updateHud();
    }
  },

  updateHud() {
    const label = document.getElementById('dayNightLabel');
    const clock = document.getElementById('clockLabel');
    const zoomPct = document.getElementById('zoomPct');
    const isNight = this.world.isNight();
    label.textContent = isNight ? '🌙 Noite' : '☀ Dia';
    label.className = `text-xs font-medium whitespace-nowrap shrink-0 ${isNight ? 'text-slate-700' : 'text-amber-700'}`;
    clock.textContent = `${Math.round(this.world.cycleProgress() * 100)}%`;
    if (zoomPct) zoomPct.textContent = `${Math.round(this.camera.zoom * 100)}%`;
  },

  updateBeing(being, dt) {
    if (!being.alive) return;
    const world = this.world;
    const nightFactor = world.isNight() ? 2 : 1;

    being.stats.hunger = clamp(being.stats.hunger + 1.1 * nightFactor * dt, 0, 100);
    being.stats.energy = clamp(being.stats.energy - (world.isNight() ? 2.2 : 0.9) * dt, 0, 100);
    being.stats.stress = clamp(being.stats.stress + (being.home ? -0.4 : 0.3) * dt, 0, 100);
    if (being.stats.hunger >= 95) being.stats.hp = clamp(being.stats.hp - 1.5 * dt, 0, 100);
    if (!being.home && world.isNight()) being.stats.stress = clamp(being.stats.stress + 1.2 * dt, 0, 100);

    if (being.stats.hp <= 0) {
      being.alive = false;
      world.log(`${being.name} não resistiu e morreu.`, '#ef4444');
      return;
    }

    if (being.home && world.isNight()) {
      const inHouse = Math.abs(being.pos.x - being.home.x) < being.home.w && Math.abs(being.pos.y - being.home.y) < being.home.h;
      if (inHouse) being.stats.hp = clamp(being.stats.hp + 4 * dt, 0, 100);
    }

    being.actionTimer -= dt;
    if (being.actionTimer <= 0) {
      const utilities = Behavior.computeUtilities(being, world);
      being.currentAction = Behavior.pickAction(utilities);
      being.currentThought = Behavior.generateThought(being, world);
      being.actionTimer = 1.4 + Math.random() * 1.2;
      being.targetEnemyId = null;
    }

    this.executeAction(being, dt);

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
            Steering.applyForce(being, Steering.arrive(being.pos, being.vel, food, maxSpeed), maxForce, maxSpeed, dt);
          }
        } else {
          Steering.applyForce(being, Steering.wander(being, maxSpeed * 0.6), maxForce, maxSpeed, dt);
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
            being.adjustRelationship(enemy.id, -3 * dt * 4);
            enemy.adjustRelationship(being.id, -5 * dt * 4);
            if (Math.random() < 0.02) world.log(`${being.name} atacou ${enemy.name}!`, '#f87171');
          } else {
            Steering.applyForce(being, Steering.seek(being.pos, being.vel, enemy.pos, maxSpeed), maxForce, maxSpeed, dt);
          }
        } else {
          Steering.applyForce(being, Steering.wander(being, maxSpeed * 0.6), maxForce, maxSpeed, dt);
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
              being.inventory.food--;
              friend.stats.hunger = clamp(friend.stats.hunger - 15, 0, 100);
              world.log(`${being.name} compartilhou comida com ${friend.name}.`, '#38bdf8');
            }
          } else {
            Steering.applyForce(being, Steering.seek(being.pos, being.vel, friend.pos, maxSpeed * 0.7), maxForce, maxSpeed, dt);
          }
        } else {
          Steering.applyForce(being, Steering.wander(being, maxSpeed * 0.5), maxForce, maxSpeed, dt);
        }
        break;
      }
      case 'build': {
        if (!being.home) world.buildHouse(being);
        else Steering.applyForce(being, Steering.arrive(being.pos, being.vel, being.home, maxSpeed), maxForce, maxSpeed, dt);
        break;
      }
      case 'steal': {
        const target = this.findNearestOther(being, 500 * 500, o => o.home && o.getRelationship(being.id) < 40);
        if (target && target.home) {
          const dSq = Vec2.distSq(being.pos, target.home);
          if (dSq < 50 * 50 && target.inventory.food > 0 && Math.random() < 0.02) {
            target.inventory.food--; being.inventory.food++;
            target.adjustRelationship(being.id, -15);
            world.log(`${being.name} roubou comida de ${target.name}.`, '#fbbf24');
          } else {
            Steering.applyForce(being, Steering.seek(being.pos, being.vel, target.home, maxSpeed), maxForce, maxSpeed, dt);
          }
        } else {
          Steering.applyForce(being, Steering.wander(being, maxSpeed * 0.6), maxForce, maxSpeed, dt);
        }
        break;
      }
      default: {
        const threat = Behavior.nearestFearedBeing(being, this.world);
        const f = threat ? Steering.flee(being.pos, being.vel, threat.pos, maxSpeed * 1.2) : Steering.wander(being, maxSpeed);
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

  render() {
    const ctx = this.ctx, world = this.world;
    const w = window.innerWidth, h = window.innerHeight;
    const t = world.isNight() ? Math.min(1, world.cycleElapsed / 6) : Math.max(0, 1 - world.cycleElapsed / 6);
    const bg = lerpColor([255, 255, 255], [30, 41, 59], world.isNight() ? Math.min(1, t) : Math.min(1, 1 - t));
    ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
    ctx.fillRect(0, 0, w, h);

    // Limites do mundo
    const tl = this.worldToScreen(world.bounds.minX, world.bounds.minY);
    const br = this.worldToScreen(world.bounds.maxX, world.bounds.maxY);
    ctx.strokeStyle = world.isNight() ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

    for (const house of world.houses) {
      const p = this.worldToScreen(house.x, house.y);
      ctx.fillStyle = `hsla(${house.hue}, 70%, 60%, 0.18)`;
      ctx.strokeStyle = `hsla(${house.hue}, 70%, 45%, 0.5)`;
      ctx.lineWidth = 1.5;
      const hw = house.w * this.camera.zoom, hh = house.h * this.camera.zoom;
      ctx.fillRect(p.x - hw / 2, p.y - hh / 2, hw, hh);
      ctx.strokeRect(p.x - hw / 2, p.y - hh / 2, hw, hh);
    }

    for (const f of world.food) {
      const p = this.worldToScreen(f.x, f.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * this.camera.zoom, 0, Math.PI * 2);
      ctx.fillStyle = world.isNight() ? '#86efac' : '#22c55e';
      ctx.fill();
    }

    for (const being of world.beings) {
      if (being.alive) this.drawBeing(being, world.isNight());
    }
  },

  drawBeing(being, isNight) {
    const ctx = this.ctx;
    const p = this.worldToScreen(being.pos.x, being.pos.y);
    const size = being.size * this.camera.zoom;
    const c = being.color;

    if (UI.selectedId === being.id) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, being.visionRadius * this.camera.zoom, 0, Math.PI * 2);
      ctx.strokeStyle = isNight ? 'rgba(226,232,240,0.2)' : 'rgba(100,116,139,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    let borderColor = '#1e293b';
    if (being.stats.stress > 65) borderColor = '#dc2626';
    else if (being.stats.dopamine > 70) borderColor = '#22c55e';

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = `hsl(${c.h}, ${c.s}%, ${isNight ? c.l * 0.75 : c.l}%)`;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = UI.selectedId === being.id ? 3 : 1.5;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(-size / 2, -size / 2, size, size, 4);
    } else {
      ctx.rect(-size / 2, -size / 2, size, size);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = isNight ? '#e2e8f0' : '#334155';
    ctx.font = `500 ${Math.round(11 * Math.max(0.85, this.camera.zoom))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(being.name, p.x, p.y - size / 2 - 7);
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
