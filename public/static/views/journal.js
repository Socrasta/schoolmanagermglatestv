// Vue Journal - design simplifié
// Affiche uniquement les actions CRUD + import/export sur les sections
// Indique le prochain vidage automatique (7 jours / 168h)
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Date / Heure', value: r => new Date(r.at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
    { label: 'Action',       value: r => (window.Journal.getTypeMeta(r.type).label) },
    { label: 'Entité',       value: r => r.entity || '' },
    { label: 'Résumé',       value: r => r.message || '' },
  ];

  // Formatage de la durée restante avant vidage
  function formatRemaining(ms) {
    if (ms <= 0) return 'Imminent';
    const totalH = Math.floor(ms / 3600000);
    const days = Math.floor(totalH / 24);
    const hours = totalH % 24;
    const mins = Math.floor((ms % 3600000) / 60000);
    if (days > 0) return `${days} j ${hours} h`;
    if (hours > 0) return `${hours} h ${mins} min`;
    return `${mins} min`;
  }

  function fmtNextDate(ts) {
    const d = new Date(ts);
    return d.toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  window.Views.journal = {
    countdownTimer: null,

    render(root) {
      this._root = root;
      this.renderAll();

      // Auto-refresh du compteur toutes les 60s
      if (this.countdownTimer) clearInterval(this.countdownTimer);
      this.countdownTimer = setInterval(() => {
        const el = document.getElementById('jr-remaining');
        const elDate = document.getElementById('jr-next-date');
        if (!el) { clearInterval(this.countdownTimer); this.countdownTimer = null; return; }
        const next = window.Journal.nextAutoClear();
        const remaining = next - Date.now();
        if (remaining <= 0) {
          // Vidage déjà fait par le polling SW de journal.js → on rafraîchit la vue
          this.renderAll();
        } else {
          el.textContent = 'Reste : ' + formatRemaining(remaining);
          if (elDate) elDate.textContent = fmtNextDate(next);
        }
      }, 30000);
    },

    renderAll() {
      const root = this._root;
      if (!root) return;
      const rows = window.Journal.list();
      const next = window.Journal.nextAutoClear();
      const remaining = next - Date.now();

      root.innerHTML = `
        <div class="space-y-4">
          <!-- En-tête de section -->
          <div class="card p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl flex-shrink-0" style="background:#f97316">
                <i class="fa-solid fa-book"></i>
              </div>
              <div class="min-w-0">
                <h2 class="section-title text-xl text-slate-800">Journal</h2>
                <p class="text-xs text-slate-500">Historique complet des opérations · Vidage automatique toutes les 168 h (7 jours)</p>
              </div>
            </div>
            <button id="jr-clear" class="btn !bg-red-500 !text-white hover:!bg-red-600 !rounded-full !px-4">
              <i class="fa-solid fa-shield-halved mr-1"></i>Vider
            </button>
          </div>

          <!-- Bandeau prochain vidage -->
          <div class="card p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap" style="background:linear-gradient(135deg, rgba(14,165,233,0.08), rgba(99,102,241,0.05))">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0" style="background:#0ea5e9">
                <i class="fa-solid fa-clock-rotate-left text-lg"></i>
              </div>
              <div class="min-w-0">
                <div class="text-[10px] font-bold uppercase tracking-wider text-sky-700/80">Prochain vidage automatique</div>
                <div id="jr-next-date" class="text-base sm:text-lg font-bold text-slate-800">${fmtNextDate(next)}</div>
              </div>
            </div>
            <div id="jr-remaining" class="text-sky-600 font-bold text-sm sm:text-base flex items-center gap-2">
              <i class="fa-solid fa-hourglass-half"></i>
              <span>Reste : ${formatRemaining(remaining)}</span>
            </div>
          </div>

          <!-- 3 cartes d'action -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button id="jr-export-pdf" class="card p-4 flex items-center gap-3 hover:shadow-md transition text-left">
              <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl" style="background:#dc2626">
                <i class="fa-solid fa-file-pdf"></i>
              </div>
              <div class="min-w-0">
                <div class="font-bold text-slate-800">Exporter PDF</div>
                <div class="text-xs text-slate-500">Document portable</div>
              </div>
            </button>
            <button id="jr-print" class="card p-4 flex items-center gap-3 hover:shadow-md transition text-left">
              <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl" style="background:#3b82f6">
                <i class="fa-solid fa-print"></i>
              </div>
              <div class="min-w-0">
                <div class="font-bold text-slate-800">Imprimer</div>
                <div class="text-xs text-slate-500">Imprimer la liste</div>
              </div>
            </button>
            <button id="jr-export-csv" class="card p-4 flex items-center gap-3 hover:shadow-md transition text-left">
              <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl" style="background:#16a34a">
                <i class="fa-solid fa-file-csv"></i>
              </div>
              <div class="min-w-0">
                <div class="font-bold text-slate-800">Exporter CSV</div>
                <div class="text-xs text-slate-500">Tableur compatible</div>
              </div>
            </button>
          </div>

          <!-- Table des opérations -->
          <div class="card overflow-hidden">
            ${rows.length ? `
              <div class="table-wrap"><table class="data-table">
                <thead>
                  <tr>
                    <th class="!text-[10px] !uppercase !tracking-wider">Date / Heure</th>
                    <th class="!text-[10px] !uppercase !tracking-wider">Action</th>
                    <th class="!text-[10px] !uppercase !tracking-wider">Entité</th>
                    <th class="!text-[10px] !uppercase !tracking-wider">Résumé</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(e => {
                    const m = window.Journal.getTypeMeta(e.type);
                    return `
                      <tr>
                        <td class="whitespace-nowrap text-sm">${new Date(e.at).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })}</td>
                        <td><span class="badge ${m.badge}"><i class="fa-solid ${m.icon} mr-1"></i>${m.label}</span></td>
                        <td class="text-sm text-slate-600">${window.Utils.escapeHtml(e.entity || '-')}</td>
                        <td class="text-sm">${window.Utils.escapeHtml(e.message || '')}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table></div>
            ` : `
              <div class="p-12 text-center text-slate-400">
                <i class="fa-solid fa-book-open text-4xl mb-3 opacity-40 block"></i>
                <p class="text-sm">Aucune opération enregistrée</p>
                <p class="text-xs mt-1 text-slate-500">Les ajouts, modifications, suppressions, imports et exports apparaîtront ici.</p>
              </div>
            `}
          </div>
        </div>
      `;

      // Events
      root.querySelector('#jr-export-csv').addEventListener('click', () => this.exportCSV());
      root.querySelector('#jr-export-pdf').addEventListener('click', () => this.exportPDF());
      root.querySelector('#jr-print').addEventListener('click', () => this.print());
      root.querySelector('#jr-clear').addEventListener('click', () => {
        window.Utils.confirm('Vider tout le journal d\'opérations ? Le compteur de vidage automatique sera réinitialisé (7 jours).', () => {
          window.Journal.clear();
          window.Utils.toast('Journal vidé', 'success');
          this.renderAll();
        }, { title: 'Vider le journal', confirmLabel: 'Vider' });
      });
    },

    exportCSV() {
      const r = window.Journal.list();
      if (!r.length) return window.Utils.toast('Aucune donnée', 'warning');
      window.Exports.exportCSV('journal_' + window.Utils.today() + '.csv', r, COLS());
      window.Journal.log('export', 'Journal exporté en CSV (' + r.length + ' opération(s))', { entity: 'journal' });
      this.renderAll();
    },
    exportPDF() {
      const r = window.Journal.list();
      if (!r.length) return window.Utils.toast('Aucune donnée', 'warning');
      window.Exports.exportPDF('Journal des opérations', r, COLS());
      window.Journal.log('export', 'Journal exporté en PDF (' + r.length + ' opération(s))', { entity: 'journal' });
      this.renderAll();
    },
    print() {
      window.Exports.print('Journal des opérations', window.Journal.list(), COLS());
    }
  };
})();
