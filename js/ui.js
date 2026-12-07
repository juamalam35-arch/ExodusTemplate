/**
 * ui.js
 * Inspetor Psicológico responsivo (Desktop lateral + Mobile Bottom Sheet),
 * Log narrativo adaptativo e Tutorial inicial com botão de pular.
 */

const TUTORIAL_STEPS = [
  {
    kicker: 'Introdução · 01 de 04',
    title: 'Bem-vindo ao Template Exodus',
    summary: 'Um sandbox psicológico de behaviorismo radical. Você observa até 5 seres autônomos e molda seus hábitos em tempo real sem controlá-los diretamente.',
    bullets: [
      'Cada ser possui necessidades (fome, energia, estresse), crenças e uma Missão de Vida.',
      'Eles decidem sozinhos entre comer, explorar, socializar, construir abrigo, roubar ou atacar.'
    ]
  },
  {
    kicker: 'Condicionamento · 02 de 04',
    title: 'Reforce ou puna ações ao vivo',
    summary: 'Toque ou clique em qualquer ser para abrir o Inspetor Psicológico e aplicar estímulos imediatos.',
    bullets: [
      '＋ Reforçar aumenta em +20% a chance da ação atual e eleva a dopamina.',
      'Seres próximos observam o reforço e imitam parcialmente o comportamento.',
      '－ Punir reduz a ação em -25%, aumenta o estresse e cria trauma pela cor do alvo (±30°).'
    ]
  },
  {
    kicker: 'Ambiente · 03 de 04',
    title: 'Ciclo de dia, noite e territórios',
    summary: 'O mundo alterna entre dia e noite. Comida nasce em grupos verdes e seres constroem casas para proteção.',
    bullets: [
      'À noite, fome e estresse sobem mais rápido para quem está sem abrigo.',
      'Quem possui uma casa regenera vida ao permanecer dentro do próprio território à noite.'
    ]
  },
  {
    kicker: 'Controles · 04 de 04',
    title: 'Navegação no celular e no computador',
    summary: 'Use gestos táteis ou mouse para acompanhar os seres e explorar o mapa.',
    bullets: [
      'Toque ou clique em um ser: trava a câmera nele e abre o Inspetor.',
      'Arrastar (1 dedo ou mouse) / WASD: move a câmera livremente.',
      'Pinça com 2 dedos, scroll ou botões ＋/－: ajusta o zoom.'
    ]
  }
];

const UI = {
  selectedId: null,
  mobileExpanded: false,
  logCollapsedDesktop: false,
  tutorialStep: 0,

  init() {
    this.logListDesktop = document.getElementById('logListDesktop');
    this.logListMobile = document.getElementById('logListMobile');
    this.mobileLatestLog = document.getElementById('mobileLatestLog');
    this.inspectorDesktop = document.getElementById('inspectorDesktop');
    this.inspectorDesktopContent = document.getElementById('inspectorDesktopContent');
    this.inspectorMobile = document.getElementById('inspectorMobile');
    this.inspectorMobileContent = document.getElementById('inspectorMobileContent');
    this.btnOpenLogMobile = document.getElementById('btnOpenLogMobile');
    this.zoomControls = document.getElementById('zoomControls');

    document.getElementById('btnToggleLogDesktop').onclick = () => {
      this.logCollapsedDesktop = !this.logCollapsedDesktop;
      this.logListDesktop.classList.toggle('hidden', this.logCollapsedDesktop);
      document.getElementById('logToggleArrow').textContent = this.logCollapsedDesktop ? '▴' : '▾';
    };

    document.getElementById('btnOpenLogMobile').onclick = () => {
      document.getElementById('logModalMobile').classList.remove('hidden');
      this.logListMobile.scrollTop = this.logListMobile.scrollHeight;
    };
    document.getElementById('btnCloseLogMobile').onclick = () => {
      document.getElementById('logModalMobile').classList.add('hidden');
    };
    document.getElementById('logModalMobile').onclick = (e) => {
      if (e.target.id === 'logModalMobile') e.currentTarget.classList.add('hidden');
    };

    this.initTutorial();
  },

  initTutorial() {
    const modal = document.getElementById('tutorialModal');
    const closeTutorial = () => {
      modal.classList.add('hidden');
      Storage.markTutorialSeen();
      this.tutorialStep = 0;
    };

    document.getElementById('btnSkipTutorial').onclick = closeTutorial;
    document.getElementById('btnPrevTutorial').onclick = () => {
      if (this.tutorialStep > 0) { this.tutorialStep--; this.renderTutorial(); }
    };
    document.getElementById('btnNextTutorial').onclick = () => {
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
        this.renderTutorial();
      } else {
        closeTutorial();
      }
    };

    if (!Storage.hasSeenTutorial()) {
      this.openTutorial();
    }
  },

  openTutorial() {
    this.tutorialStep = 0;
    this.renderTutorial();
    document.getElementById('tutorialModal').classList.remove('hidden');
  },

  renderTutorial() {
    const s = TUTORIAL_STEPS[this.tutorialStep];
    document.getElementById('tutorialKicker').textContent = s.kicker;
    document.getElementById('tutorialTitle').textContent = s.title;
    document.getElementById('tutorialSummary').textContent = s.summary;
    document.getElementById('tutorialBullets').innerHTML = s.bullets
      .map(b => `<li class="flex items-start gap-2.5"><span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span><span>${escapeHtml(b)}</span></li>`)
      .join('');
    document.getElementById('tutorialDots').innerHTML = TUTORIAL_STEPS
      .map((_, i) => `<span class="h-1.5 rounded-full ${i === this.tutorialStep ? 'w-6 bg-slate-900' : 'w-1.5 bg-slate-300'}"></span>`)
      .join('');

    const prevBtn = document.getElementById('btnPrevTutorial');
    const nextBtn = document.getElementById('btnNextTutorial');
    prevBtn.classList.toggle('hidden', this.tutorialStep === 0);
    nextBtn.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Começar experimento' : 'Próximo';
  },

  select(id) {
    this.selectedId = id;
    const hasSelection = id !== null;

    if (hasSelection) {
      this.inspectorDesktop.classList.remove('hidden');
      this.inspectorDesktop.classList.add('lg:flex');
      this.inspectorMobile.classList.remove('hidden');
      this.inspectorMobile.classList.add('flex');
      this.btnOpenLogMobile.classList.add('hidden');
      this.zoomControls.className = 'fixed right-3 top-16 lg:right-[21rem] lg:bottom-4 lg:top-auto z-20 flex flex-col gap-1.5';
    } else {
      this.inspectorDesktop.classList.add('hidden');
      this.inspectorDesktop.classList.remove('lg:flex');
      this.inspectorMobile.classList.add('hidden');
      this.inspectorMobile.classList.remove('flex');
      this.btnOpenLogMobile.classList.remove('hidden');
      this.zoomControls.className = 'fixed right-3 bottom-4 z-20 flex flex-col gap-1.5';
    }

    const freeDesktop = document.getElementById('btnFreeCam');
    const freeMobile = document.getElementById('btnFreeCamMobile');
    if (freeDesktop) freeDesktop.classList.toggle('hidden', !hasSelection);
    if (freeMobile) freeMobile.classList.toggle('hidden', !hasSelection);
  },

  pushLog(ts, message, color) {
    const html = `<span class="text-slate-500">[${ts}]</span> <span style="color:${color}">${escapeHtml(message)}</span>`;
    [this.logListDesktop, this.logListMobile].forEach(el => {
      if (!el) return;
      const line = document.createElement('div');
      line.innerHTML = html;
      el.appendChild(line);
      el.scrollTop = el.scrollHeight;
      while (el.children.length > 150) el.removeChild(el.firstChild);
    });
    if (this.mobileLatestLog) this.mobileLatestLog.textContent = message;
  },

  clearLogs() {
    if (this.logListDesktop) this.logListDesktop.innerHTML = '';
    if (this.logListMobile) this.logListMobile.innerHTML = '';
    if (this.mobileLatestLog) this.mobileLatestLog.textContent = 'Aguardando eventos...';
  },

  barColor(value, inverted = false) {
    const v = inverted ? 100 - value : value;
    if (v > 66) return '#16a34a';
    if (v > 33) return '#f59e0b';
    return '#dc2626';
  },

  bar(label, value, inverted = false) {
    const color = this.barColor(value, inverted);
    return `
      <div class="space-y-1">
        <div class="flex justify-between text-xs text-slate-500"><span>${label}</span><span class="font-mono text-slate-700">${Math.round(value)}%</span></div>
        <div class="h-2 rounded-full bg-slate-200/70 overflow-hidden">
          <div class="h-full bar-fill rounded-full" style="width:${clamp(value, 0, 100)}%; background:${color}"></div>
        </div>
      </div>`;
  },

  actionBar(action, weight, isCurrent) {
    const pct = Math.round(weight * 100);
    return `
      <div class="flex items-center gap-2">
        <span class="text-xs w-20 truncate ${isCurrent ? 'font-semibold text-slate-900' : 'text-slate-500'}">${ACTION_LABELS[action]}</span>
        <div class="flex-1 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
          <div class="h-full bar-fill rounded-full" style="width:${pct}%; background:${isCurrent ? '#0f172a' : '#94a3b8'}"></div>
        </div>
        <span class="text-[11px] font-mono text-slate-500 w-8 text-right">${pct}%</span>
      </div>`;
  },

  buildBodyHtml(being, world) {
    const beliefsText = this.beliefsToText(being);
    const relRows = world.beings
      .filter(o => o.id !== being.id && o.alive)
      .map(o => {
        const val = Math.round(being.getRelationship(o.id));
        const label = val > 60 ? 'Aliado' : val < -60 ? 'Inimigo' : val >= 0 ? 'Neutro' : 'Desconfiado';
        return `
          <div class="flex items-center justify-between text-xs">
            <span class="flex items-center gap-2 font-medium text-slate-700">
              <span class="inline-block w-2.5 h-2.5 rounded-sm" style="background:hsl(${o.color.h},${o.color.s}%,${o.color.l}%)"></span>
              ${escapeHtml(o.name)}
            </span>
            <span class="font-mono ${val >= 0 ? 'text-emerald-600' : 'text-red-600'}">${val} · ${label}</span>
          </div>`;
      }).join('') || '<p class="text-xs text-slate-400">Nenhum outro ser no mundo.</p>';

    const actionRows = ACTIONS.map(a => this.actionBar(a, being.actionWeights[a] || 0, a === being.currentAction)).join('');

    return `
      <div class="space-y-3">
        <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3 space-y-2.5">
          ${this.bar('Vida (HP)', being.stats.hp)}
          ${this.bar('Fome', being.stats.hunger, true)}
          ${this.bar('Energia', being.stats.energy)}
          ${this.bar('Estresse', being.stats.stress, true)}
        </div>
        <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
          <p class="text-[11px] font-medium text-slate-400 mb-1">Pensamento atual</p>
          <p class="text-sm italic text-slate-700">"${escapeHtml(being.currentThought)}"</p>
        </div>
        <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
          <p class="text-[11px] font-medium text-slate-400 mb-1">Crenças</p>
          <p class="text-xs text-slate-600 leading-relaxed">${beliefsText}</p>
        </div>
        <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3 space-y-2">
          <p class="text-[11px] font-medium text-slate-400">Probabilidades de ação</p>
          ${actionRows}
        </div>
        <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3 space-y-2">
          <p class="text-[11px] font-medium text-slate-400">Relacionamentos</p>
          ${relRows}
        </div>
      </div>`;
  },

  renderInspector(being, world) {
    if (!being) { this.select(null); return; }
    const c = being.color;
    const bodyHtml = this.buildBodyHtml(being, world);

    // Desktop render
    this.inspectorDesktopContent.innerHTML = `
      <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="inline-block w-4 h-4 rounded-sm border border-slate-900/20 shrink-0" style="background:hsl(${c.h},${c.s}%,${c.l}%)"></span>
          <div class="min-w-0">
            <h3 class="font-semibold text-sm text-slate-900 truncate">${escapeHtml(being.name)}</h3>
            <p class="text-xs text-slate-500 truncate">${LIFE_GOALS[being.lifeGoal].label} · ${ACTION_LABELS[being.currentAction]}</p>
          </div>
        </div>
        <button data-close-inspector class="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">✕</button>
      </div>
      <div class="flex-1 overflow-y-auto scrollbar-thin p-4">${bodyHtml}</div>
      <div class="p-3 border-t border-slate-200 bg-white flex gap-2 shrink-0">
        <button data-reinforce class="flex-1 min-h-[42px] text-sm font-semibold rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">＋ Reforçar</button>
        <button data-punish class="flex-1 min-h-[42px] text-sm font-semibold rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100">－ Punir</button>
      </div>`;

    // Mobile bottom sheet render
    this.inspectorMobileContent.innerHTML = `
      <div class="px-4 pt-2.5 pb-2 border-b border-slate-100 shrink-0">
        <button data-toggle-mobile class="w-full flex justify-center pb-1.5" aria-label="Expandir ou recolher"><span class="w-10 h-1 bg-slate-300 rounded-full"></span></button>
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="inline-block w-4 h-4 rounded-sm border border-slate-900/20 shrink-0" style="background:hsl(${c.h},${c.s}%,${c.l}%)"></span>
            <div class="min-w-0">
              <h3 class="font-semibold text-sm text-slate-900 truncate">${escapeHtml(being.name)} · <span class="text-slate-600 font-medium">${ACTION_LABELS[being.currentAction]}</span></h3>
              <p class="text-[11px] text-slate-500 truncate">${LIFE_GOALS[being.lifeGoal].label} · HP ${Math.round(being.stats.hp)}% · Fome ${Math.round(being.stats.hunger)}%</p>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button data-toggle-mobile class="min-h-[40px] px-2.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-xl">${this.mobileExpanded ? 'Recolher ▾' : 'Detalhes ▴'}</button>
            <button data-close-inspector class="w-10 h-10 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">✕</button>
          </div>
        </div>
        ${this.mobileExpanded ? '' : `<p class="mt-1.5 text-xs italic text-slate-600 truncate">"${escapeHtml(being.currentThought)}"</p>`}
      </div>
      ${this.mobileExpanded ? `<div class="flex-1 overflow-y-auto scrollbar-thin p-4">${bodyHtml}</div>` : ''}
      <div class="p-3 bg-white border-t border-slate-100 flex gap-2.5 shrink-0">
        <button data-reinforce class="flex-1 min-h-[46px] text-sm font-semibold rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">＋ Reforçar</button>
        <button data-punish class="flex-1 min-h-[46px] text-sm font-semibold rounded-xl bg-red-50 text-red-600 border border-red-200">－ Punir</button>
      </div>`;

    document.querySelectorAll('[data-reinforce]').forEach(el => el.onclick = () => Main.reinforceSelected());
    document.querySelectorAll('[data-punish]').forEach(el => el.onclick = () => Main.punishSelected());
    document.querySelectorAll('[data-close-inspector]').forEach(el => el.onclick = () => Main.setFreeCam());
    document.querySelectorAll('[data-toggle-mobile]').forEach(el => el.onclick = () => {
      this.mobileExpanded = !this.mobileExpanded;
      this.renderInspector(being, world);
    });
  },

  beliefsToText(being) {
    const b = being.beliefs;
    const parts = [];
    parts.push(b.trust > 0.6 ? 'Acredito que posso confiar nos outros.' : b.trust < 0.3 ? 'Acredito que ninguém é confiável.' : 'Ainda estou avaliando em quem confiar.');
    parts.push(b.aggression > 0.6 ? 'A força resolve a maioria dos problemas.' : 'Prefiro evitar conflitos quando possível.');
    parts.push(b.greed > 0.6 ? 'Nunca tenho recursos suficientes.' : 'Compartilhar não me incomoda.');
    const traumaEntries = Object.entries(being.hueTrauma).filter(([, v]) => v > 0.15);
    if (traumaEntries.length) {
      const hues = traumaEntries.map(([h]) => `${h}°`).join(', ');
      parts.push(`Tenho receio de seres com tons próximos de ${hues}.`);
    }
    return parts.join(' ');
  },

  spawnFx(screenPos, positive) {
    const layer = document.getElementById('fxLayer');
    const el = document.createElement('div');
    el.className = 'fade-pulse absolute rounded-full';
    el.style.left = `${screenPos.x}px`;
    el.style.top = `${screenPos.y}px`;
    el.style.width = '56px';
    el.style.height = '56px';
    el.style.border = `3px solid ${positive ? '#22c55e' : '#ef4444'}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }
};

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
