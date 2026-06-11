// Vue Tableau de bord
(function() {
  window.Views = window.Views || {};

  window.Views.dashboard = {
    chartPay: null,
    chartCls: null,

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const stats = window.DB.stats();
      const meta = window.DB.data.meta;

      // Calcul des paiements
      const cashier = window.DB.list('cashier');
      const inflow = cashier.filter(c => c.type === 'income').reduce((s, c) => s + (Number(c.amount) || 0), 0);
      const outflow = cashier.filter(c => c.type === 'expense').reduce((s, c) => s + (Number(c.amount) || 0), 0);
      const balance = inflow - outflow;

      const paid = cashier.filter(c => c.type === 'income' && c.status === 'paid').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const pending = cashier.filter(c => c.type === 'income' && c.status === 'pending').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const overdue = cashier.filter(c => c.type === 'income' && c.status === 'overdue').reduce((s, c) => s + (Number(c.amount)||0), 0);

      root.innerHTML = `
        <div class="space-y-3">
          <!-- Hero AGRANDI avec photo Ministère Education en fond -->
          <div class="card border-0 text-white relative overflow-hidden dashboard-hero">
            <div class="dashboard-hero-bg" style="background-image: url('/static/img/men-building.jpg');"></div>
            <div class="dashboard-hero-overlay"></div>
            <div class="relative p-6 sm:p-10 md:p-14 min-h-[280px] sm:min-h-[340px] md:min-h-[400px] flex flex-col justify-center">
              <div class="max-w-3xl">
                <p class="text-xs sm:text-sm uppercase tracking-[0.2em] font-semibold opacity-90 mb-3">
                  <i class="fa-solid fa-school mr-1"></i> ${t('dashboard')}
                </p>
                <h2 class="welcome-message text-2xl sm:text-4xl md:text-5xl font-extrabold leading-tight drop-shadow-lg">
                  🎓 Une éducation mieux organisée,<br/>pour construire un avenir meilleur.
                </h2>
                <p class="mt-4 text-sm sm:text-base md:text-lg opacity-95 drop-shadow">
                  <i class="fa-solid fa-graduation-cap mr-1"></i>
                  ${window.Utils.escapeHtml(meta.schoolName || 'EduMada')} · ${window.Utils.escapeHtml(meta.schoolYear || new Date().getFullYear())}
                </p>
                <div class="flex flex-wrap gap-2 mt-6">
                  <button id="dash-new-student" class="btn bg-white !text-blue-700 hover:!bg-blue-50 shadow-lg"><i class="fa-solid fa-user-plus"></i>Élève</button>
                  <button id="dash-new-cash" class="btn bg-orange-500 hover:bg-orange-600 !text-white border-0 shadow-lg"><i class="fa-solid fa-cash-register"></i>Caisse</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Stats compactes -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
            ${this.statCard('fa-user-graduate', t('totalStudents'), stats.students, '#1e40af', 'bg-blue-100')}
            ${this.statCard('fa-chalkboard-user', t('totalTeachers'), stats.teachers, '#7c3aed', 'bg-purple-100')}
            ${this.statCard('fa-school', t('totalClasses'), stats.classes, '#0891b2', 'bg-cyan-100')}
            ${this.statCard('fa-wallet', 'Solde caisse', window.Utils.fmtMoney(balance), balance >= 0 ? '#16a34a' : '#dc2626', balance >= 0 ? 'bg-green-100' : 'bg-red-100')}
          </div>

          <!-- Accès rapide compact -->
          <div class="card p-3">
            <h3 class="font-bold text-slate-800 mb-2 text-sm"><i class="fa-solid fa-bolt text-orange-500 mr-1"></i>Accès rapide</h3>
            <div class="grid grid-cols-4 sm:grid-cols-8 gap-2">
              ${this.quickItem('students', 'fa-user-plus', 'Élève', '#1e40af', 'bg-blue-50')}
              ${this.quickItem('teachers', 'fa-chalkboard-user', 'Enseignant', '#7c3aed', 'bg-purple-50')}
              ${this.quickItem('grades', 'fa-square-poll-vertical', 'Notes', '#ca8a04', 'bg-yellow-50')}
              ${this.quickItem('cashier', 'fa-cash-register', 'Caisse', '#dc2626', 'bg-red-50')}
              ${this.quickItem('hr', 'fa-users-gear', 'Personnel', '#f97316', 'bg-orange-50')}
              ${this.quickItem('timetable', 'fa-calendar-days', 'Emploi', '#0d9488', 'bg-teal-50')}
              ${this.quickItem('attendance', 'fa-clipboard-check', 'Présence', '#16a34a', 'bg-green-50')}
              ${this.quickItem('reports', 'fa-file-lines', 'Rapports', '#7e22ce', 'bg-fuchsia-50')}
            </div>
          </div>

          <!-- Charts compacts -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div class="card p-3">
              <div class="flex items-center justify-between mb-2">
                <div>
                  <h3 class="font-bold text-slate-800 text-sm">${t('paymentStatus')}</h3>
                  <p class="text-[11px] text-slate-500">Vue globale des paiements</p>
                </div>
                <div class="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center"><i class="fa-solid fa-chart-pie text-blue-600 text-xs"></i></div>
              </div>
              <div style="position:relative;height:180px"><canvas id="chart-payments"></canvas></div>
              <div class="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]">
                <div class="rounded-lg bg-green-50 p-1.5"><div class="font-bold text-green-700">${window.Utils.fmtMoney(paid)}</div><div class="text-slate-500">Payé</div></div>
                <div class="rounded-lg bg-orange-50 p-1.5"><div class="font-bold text-orange-700">${window.Utils.fmtMoney(pending)}</div><div class="text-slate-500">En attente</div></div>
                <div class="rounded-lg bg-red-50 p-1.5"><div class="font-bold text-red-700">${window.Utils.fmtMoney(overdue)}</div><div class="text-slate-500">En retard</div></div>
              </div>
            </div>

            <div class="card p-3">
              <div class="flex items-center justify-between mb-2">
                <div>
                  <h3 class="font-bold text-slate-800 text-sm">${t('classCapacity')}</h3>
                  <p class="text-[11px] text-slate-500">Effectifs / capacité par classe</p>
                </div>
                <div class="w-7 h-7 rounded-lg bg-orange-100 flex items-center justify-center"><i class="fa-solid fa-chart-column text-orange-600 text-xs"></i></div>
              </div>
              <div style="position:relative;height:180px"><canvas id="chart-classes"></canvas></div>
            </div>
          </div>

          <!-- Récents compacts -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div class="card p-3">
              <h3 class="font-bold text-slate-800 mb-2 text-sm"><i class="fa-solid fa-clock-rotate-left text-slate-400 mr-1"></i>Dernières inscriptions</h3>
              <div id="recent-students"></div>
            </div>
            <div class="card p-3">
              <h3 class="font-bold text-slate-800 mb-2 text-sm"><i class="fa-solid fa-coins text-slate-400 mr-1"></i>Dernières transactions</h3>
              <div id="recent-cashier"></div>
            </div>
          </div>
        </div>
      `;

      // Charts
      this.renderCharts(paid, pending, overdue);
      this.renderRecents();

      // Bindings
      root.querySelector('#dash-new-student')?.addEventListener('click', () => window.App.navigate('students'));
      root.querySelector('#dash-new-cash')?.addEventListener('click', () => window.App.navigate('cashier'));
      root.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => window.App.navigate(b.dataset.q)));
    },

    statCard(icon, label, value, color, bg) {
      return `
        <div class="card p-2.5 card-hover">
          <div class="flex items-center gap-2">
            <div class="stat-icon ${bg} !w-9 !h-9 flex-shrink-0"><i class="fa-solid ${icon} text-sm" style="color:${color}"></i></div>
            <div class="min-w-0 flex-1">
              <p class="text-[10px] font-medium text-slate-500 uppercase tracking-wide truncate">${label}</p>
              <p class="text-base sm:text-lg font-extrabold text-slate-800 truncate leading-tight">${value}</p>
            </div>
          </div>
        </div>
      `;
    },

    quickItem(nav, icon, label, color, bg) {
      return `
        <button data-q="${nav}" class="${bg} rounded-lg p-2 text-center hover:scale-[1.05] transition-transform border border-transparent hover:border-slate-200">
          <i class="fa-solid ${icon} text-base block" style="color:${color}"></i>
          <div class="mt-1 text-[11px] font-semibold text-slate-800 truncate">${label}</div>
        </button>
      `;
    },

    renderCharts(paid, pending, overdue) {
      if (this.chartPay) this.chartPay.destroy();
      if (this.chartCls) this.chartCls.destroy();
      const accent = window.DB.settings.accentColor || '#1e40af';

      // Payments donut
      const cv1 = document.getElementById('chart-payments');
      if (cv1 && window.Chart) {
        const total = paid + pending + overdue;
        this.chartPay = new Chart(cv1, {
          type: 'doughnut',
          data: {
            labels: ['Payé', 'En attente', 'En retard'],
            datasets: [{ data: total > 0 ? [paid, pending, overdue] : [1, 0, 0], backgroundColor: ['#16a34a', '#f59e0b', '#dc2626'], borderWidth: 0 }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            cutout: '65%',
            plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, color: window.DB.settings.theme === 'dark' ? '#cbd5e1' : '#475569' } } }
          }
        });
      }

      // Classes bar
      const cv2 = document.getElementById('chart-classes');
      if (cv2 && window.Chart) {
        const classes = window.DB.list('classes');
        const labels = classes.map(c => c.name);
        const counts = classes.map(c => window.DB.list('students').filter(s => s.classId === c.id).length);
        const caps = classes.map(c => Number(c.capacity) || 30);
        const noData = labels.length === 0;
        this.chartCls = new Chart(cv2, {
          type: 'bar',
          data: {
            labels: noData ? ['—'] : labels,
            datasets: [
              { label: 'Effectif', data: noData ? [0] : counts, backgroundColor: accent, borderRadius: 6 },
              { label: 'Capacité', data: noData ? [0] : caps, backgroundColor: '#e2e8f0', borderRadius: 6 }
            ]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, color: window.DB.settings.theme === 'dark' ? '#cbd5e1' : '#475569' } } },
            scales: {
              x: { ticks: { font: { size: 10 }, color: window.DB.settings.theme === 'dark' ? '#94a3b8' : '#64748b' }, grid: { display: false } },
              y: { beginAtZero: true, ticks: { font: { size: 10 }, color: window.DB.settings.theme === 'dark' ? '#94a3b8' : '#64748b' }, grid: { color: window.DB.settings.theme === 'dark' ? '#1e293b' : '#f1f5f9' } }
            }
          }
        });
      }
    },

    renderRecents() {
      const students = window.DB.list('students').slice(-5).reverse();
      const cashier = window.DB.list('cashier').slice(-5).reverse();
      const sd = document.getElementById('recent-students');
      const cd = document.getElementById('recent-cashier');
      if (sd) {
        sd.innerHTML = students.length ? students.map(s => `
          <div class="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
            <div class="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold" style="background:${window.Utils.randomColor(s.id)}">${window.Utils.initials((s.firstName||'') + ' ' + (s.lastName||''))}</div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium text-slate-800 truncate">${window.Utils.escapeHtml((s.firstName||'') + ' ' + (s.lastName||''))}</div>
              <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(s.className || '—')}</div>
            </div>
            <span class="text-xs text-slate-400">${window.Utils.fmtDate(s.createdAt)}</span>
          </div>
        `).join('') : '<p class="text-sm text-slate-400 py-4 text-center">Aucune inscription</p>';
      }
      if (cd) {
        cd.innerHTML = cashier.length ? cashier.map(c => `
          <div class="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
            <div class="w-9 h-9 rounded-lg flex items-center justify-center ${c.type === 'income' ? 'bg-green-100' : 'bg-red-100'}">
              <i class="fa-solid ${c.type === 'income' ? 'fa-arrow-down text-green-600' : 'fa-arrow-up text-red-600'}"></i>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium text-slate-800 truncate">${window.Utils.escapeHtml(c.description || '—')}</div>
              <div class="text-xs text-slate-500">${window.Utils.fmtDate(c.date)}</div>
            </div>
            <span class="text-sm font-bold ${c.type === 'income' ? 'text-green-600' : 'text-red-600'}">${c.type === 'income' ? '+' : '-'}${window.Utils.fmtMoney(c.amount)}</span>
          </div>
        `).join('') : '<p class="text-sm text-slate-400 py-4 text-center">Aucune transaction</p>';
      }
    }
  };
})();
