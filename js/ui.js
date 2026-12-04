/**
 * ui.js
 * Atualização do Painel de Status (Inspetor Psicológico), Pensamentos e Log estilo RimWorld.
 */

const UI = {
  selectedId: null,
  logPanelEl: null,
  inspectorEl: null,
  inspectorContentEl: null,

  init() {
    this.logPanelEl = document.getElementById('logPanel');
    this.inspectorEl = document.getElementById('inspector');
    this.inspectorContentEl = document.getElementById('inspectorContent');
  },

  select(id) {
    this.selectedId = id;
    this.inspectorEl.classList.toggle('hidden', id === null);
  },

  pushLog(ts, message, color) {
    if (!this.logPanelEl) return;
    const line = document.createElement('div');
    line.className = 'logline';
    line.innerHTML = `<span class="text-slate-500">[${ts}]</span> <span style="color:${color}">${escapeHtml(message)}</span>`;
    this.logPanelEl.appendChild(line);
    this.logPanelEl.scrollTop = this.logPanelEl.scrollHeight;
    while (this.logPanelEl.children.length > 150) this.logPanelEl.removeChild(this.logPanelEl.firstChild);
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
      <div class="space-y-0.5">
        <div class="flex justify-between text-[11px] text-slate-500"><span>${label}</span><span>${Math.round(value)}%</span></div>
        <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bar-fill" style="width:${clamp(value, 0, 100)}%; background:${color}"></div>
        </div>
      </div>`;
  },

  actionBar(action, weight, isCurrent) {
    const pct = Math.round(weight * 100);
    return `
      <div class="flex items-center gap-2">
        <span class="text-[11px] w-16 text-slate-500 ${isCurrent ? 'font-semibold text-slate-800' : ''}">${ACTION_LABELS[action]}</span>
        <div class="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bar-fill" style="width:${pct}%; background:${isCurrent ? '#0f172a' : '#94a3b8'}"></div>
        </div>
        <span class="text-[10px] text-slate-400 w-7 text-right">${pct}%</span>
      </div>`;
  },

  renderInspector(being, world) {
    if (!being) { this.select(null); return; }
    const c = being.color;
    const beliefsText = this.beliefsToText(being);
    const relRows = world.beings
      .filter(o => o.id !== being.id)
      .map(o => {
        const val = being.getRelationship(o.id);
        const label = val > 60 ? 'Aliado' : val < -60 ? 'Inimigo Mortal' : val >= 0 ? 'Neutro/Amigável' : 'Desconfiado';
        return `
          <div class="flex items-center justify-between text-[11px]">
            <span class="flex items-center gap-1.5">
              <span class="inline-block w-2.5 h-2.5 rounded-sm" style="background:hsl(${o.color.h},${o.color.s}%,${o.color.l}%)"></span>
              ${o.name}
            </span>
            <span class="${val >= 0 ? 'text-emerald-600' : 'text-red-500'}">${val} · ${label}</span>
          </div>`;
      }).join('') || '<p class="text-[11px] text-slate-400">Nenhum outro ser no mundo.</p>';

    const actionRows = ACTIONS.map(a => this.actionBar(a, being.actionWeights[a] || 0, a === being.currentAction)).join('');

    this.inspectorContentEl.innerHTML = `
      <div class="flex items-center gap-2">
        <span class="inline-block w-4 h-4 rounded-sm shadow" style="background:hsl(${c.h},${c.s}%,${c.l}%)"></span>
        <div>
          <h3 class="font-semibold text-slate-900 leading-tight">${being.name}</h3>
          <p class="text-[11px] text-slate-400">${LIFE_GOALS[being.lifeGoal].label}</p>
        </div>
      </div>

      <div class="bg-slate-50 rounded-xl p-3 space-y-2">
        ${this.bar('Vida (HP)', being.stats.hp)}
        ${this.bar('Fome', being.stats.hunger, true)}
        ${this.bar('Energia', being.stats.energy)}
        ${this.bar('Estresse', being.stats.stress, true)}
      </div>

      <div class="bg-slate-50 rounded-xl p-3">
        <p class="text-[11px] text-slate-400 mb-1">Pensamento Atual</p>
        <p class="text-sm italic text-slate-700">"${escapeHtml(being.currentThought)}"</p>
      </div>

      <div class="bg-slate-50 rounded-xl p-3">
        <p class="text-[11px] text-slate-400 mb-1">Crenças</p>
        <p class="text-xs text-slate-600 leading-relaxed">${beliefsText}</p>
      </div>

      <div class="bg-slate-50 rounded-xl p-3 space-y-1.5">
        <p class="text-[11px] text-slate-400 mb-1">Probabilidades de Ação</p>
        ${actionRows}
      </div>

      <div class="bg-slate-50 rounded-xl p-3 space-y-1.5">
        <p class="text-[11px] text-slate-400 mb-1">Matriz de Relacionamentos</p>
        ${relRows}
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btnReinforce" class="flex-1 text-sm py-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition">＋ Reforçar</button>
        <button id="btnPunish" class="flex-1 text-sm py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium transition">－ Punir</button>
      </div>
    `;

    document.getElementById('btnReinforce').onclick = () => Main.reinforceSelected();
    document.getElementById('btnPunish').onclick = () => Main.punishSelected();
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

  spawnFx(x, y, screenPos, positive) {
    const layer = document.getElementById('fxLayer');
    const el = document.createElement('div');
    el.className = 'fade-pulse absolute rounded-full';
    const size = 60;
    el.style.left = `${screenPos.x - size / 2}px`;
    el.style.top = `${screenPos.y - size / 2}px`;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.border = `3px solid ${positive ? '#22c55e' : '#ef4444'}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }
};

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
