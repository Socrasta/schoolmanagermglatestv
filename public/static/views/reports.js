// Vue Rapports
(function() {
  window.Views = window.Views || {};

  window.Views.reports = {
    chartCat: null, chartTrend: null,

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const cashier = window.DB.list('cashier');
      const income = cashier.filter(c => c.type === 'income').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const expense = cashier.filter(c => c.type === 'expense').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const balance = income - expense;
      const students = window.DB.list('students').length;
      const teachers = window.DB.list('teachers').length;
      const classes = window.DB.list('classes').length;

      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-file-lines text-fuchsia-600 mr-2"></i>${t('reports')}</h2>
                <p class="text-xs text-slate-500">Synthèse globale de l'établissement</p>
              </div>
              <div class="flex gap-2 flex-wrap">
                <button id="r-pdf" class="btn" style="background:#dc2626;color:#fff"><i class="fa-solid fa-file-pdf"></i>PDF</button>
                <button id="r-print" class="btn" style="background:#0f172a;color:#fff"><i class="fa-solid fa-print"></i>Imprimer</button>
                <button id="r-csv" class="btn" style="background:#16a34a;color:#fff"><i class="fa-solid fa-file-csv"></i>Export JSON</button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <div class="card p-4"><div class="text-xs text-slate-500">Élèves</div><div class="text-2xl font-extrabold text-slate-800">${students}</div></div>
            <div class="card p-4"><div class="text-xs text-slate-500">Enseignants</div><div class="text-2xl font-extrabold text-slate-800">${teachers}</div></div>
            <div class="card p-4"><div class="text-xs text-slate-500">Classes</div><div class="text-2xl font-extrabold text-slate-800">${classes}</div></div>
            <div class="card p-4"><div class="text-xs text-slate-500">Recettes</div><div class="text-xl font-bold text-green-600">${window.Utils.fmtMoney(income)}</div></div>
            <div class="card p-4"><div class="text-xs text-slate-500">Dépenses</div><div class="text-xl font-bold text-red-600">${window.Utils.fmtMoney(expense)}</div></div>
            <div class="card p-4"><div class="text-xs text-slate-500">Solde</div><div class="text-xl font-bold ${balance>=0?'text-blue-600':'text-red-600'}">${window.Utils.fmtMoney(balance)}</div></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="card p-5">
              <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-chart-pie text-fuchsia-600 mr-2"></i>Recettes par catégorie</h3>
              <div style="position:relative;height:260px"><canvas id="r-chart-cat"></canvas></div>
            </div>
            <div class="card p-5">
              <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-chart-line text-fuchsia-600 mr-2"></i>Tendance mensuelle</h3>
              <div style="position:relative;height:260px"><canvas id="r-chart-trend"></canvas></div>
            </div>
          </div>

          <div class="card p-5">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-school text-fuchsia-600 mr-2"></i>Répartition par classe</h3>
            <div id="r-classes" class="space-y-2"></div>
          </div>
        </div>
      `;

      this.renderCharts();
      this.renderClasses();

      root.querySelector('#r-pdf').addEventListener('click', () => this.exportGlobalPDF());
      root.querySelector('#r-print').addEventListener('click', () => window.print());
      root.querySelector('#r-csv').addEventListener('click', () => this.exportGlobalJSON());
    },

    renderCharts() {
      const cashier = window.DB.list('cashier');
      const incomes = cashier.filter(c => c.type === 'income');
      const cats = {};
      incomes.forEach(c => { cats[c.category||'Autre'] = (cats[c.category||'Autre'] || 0) + (Number(c.amount)||0); });
      const labels = Object.keys(cats);
      const data = Object.values(cats);
      const cv = document.getElementById('r-chart-cat');
      if (cv && window.Chart) {
        if (this.chartCat) this.chartCat.destroy();
        this.chartCat = new Chart(cv, {
          type: 'pie',
          data: { labels: labels.length ? labels : ['—'], datasets: [{ data: labels.length ? data : [1], backgroundColor: ['#1e40af','#dc2626','#f97316','#16a34a','#7c3aed','#0891b2','#db2777','#0d9488','#ca8a04'], borderWidth: 0 }] },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }
        });
      }

      const months = [];
      const now = new Date();
      for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(d); }
      const inMonth = months.map(d => cashier.filter(c => { const dd = new Date(c.date); return c.type === 'income' && dd.getFullYear() === d.getFullYear() && dd.getMonth() === d.getMonth(); }).reduce((s,c)=>s+(Number(c.amount)||0),0));
      const outMonth = months.map(d => cashier.filter(c => { const dd = new Date(c.date); return c.type === 'expense' && dd.getFullYear() === d.getFullYear() && dd.getMonth() === d.getMonth(); }).reduce((s,c)=>s+(Number(c.amount)||0),0));
      const cv2 = document.getElementById('r-chart-trend');
      if (cv2 && window.Chart) {
        if (this.chartTrend) this.chartTrend.destroy();
        this.chartTrend = new Chart(cv2, {
          type: 'line',
          data: {
            labels: months.map(d => d.toLocaleDateString('fr-FR', { month: 'short' })),
            datasets: [
              { label: 'Recettes', data: inMonth, borderColor: '#16a34a', backgroundColor: 'rgba(22,163,74,0.1)', tension: 0.35, fill: true },
              { label: 'Dépenses', data: outMonth, borderColor: '#dc2626', backgroundColor: 'rgba(220,38,38,0.1)', tension: 0.35, fill: true }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
        });
      }
    },

    renderClasses() {
      const c = document.getElementById('r-classes');
      const classes = window.DB.list('classes');
      if (!classes.length) { c.innerHTML = '<p class="text-sm text-slate-400 text-center py-6">Aucune classe enregistrée</p>'; return; }
      c.innerHTML = classes.map(cl => {
        const eff = window.DB.list('students').filter(s => s.classId === cl.id).length;
        const cap = Number(cl.capacity) || 30;
        const pct = Math.min(100, Math.round((eff/cap)*100));
        return `
          <div>
            <div class="flex items-center justify-between text-sm mb-1">
              <span class="font-medium">${window.Utils.escapeHtml(cl.name)}</span>
              <span class="text-slate-500 text-xs">${eff}/${cap} (${pct}%)</span>
            </div>
            <div class="h-2 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-accent" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
    },

    exportGlobalPDF() {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const accent = window.DB.settings.accentColor || '#1e40af';
      const rgb = window.Utils.hexToRgb(accent);
      doc.setFillColor(rgb.r, rgb.g, rgb.b);
      doc.rect(0, 0, 210, 25, 'F');
      doc.setTextColor(255); doc.setFontSize(16); doc.setFont('helvetica','bold');
      doc.text('RAPPORT GLOBAL', 105, 12, { align: 'center' });
      doc.setFontSize(10); doc.setFont('helvetica','normal');
      doc.text(window.DB.data.meta.schoolName || 'EduMada', 105, 19, { align: 'center' });

      doc.setTextColor(15,23,42); doc.setFontSize(11);
      let y = 35;
      doc.setFont('helvetica','bold'); doc.text('Statistiques générales', 14, y); y += 6;
      doc.setFont('helvetica','normal'); doc.setFontSize(10);
      const stats = window.DB.stats();
      [['Élèves', stats.students], ['Enseignants', stats.teachers], ['Classes', stats.classes]].forEach(([k,v]) => { doc.text(`${k} : ${v}`, 14, y); y += 6; });

      y += 4;
      doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text('Bilan financier', 14, y); y += 6;
      const cashier = window.DB.list('cashier');
      const income = cashier.filter(c=>c.type==='income').reduce((s,c)=>s+(Number(c.amount)||0),0);
      const expense = cashier.filter(c=>c.type==='expense').reduce((s,c)=>s+(Number(c.amount)||0),0);
      doc.setFont('helvetica','normal'); doc.setFontSize(10);
      doc.text(`Recettes : ${window.Utils.fmtMoney(income)}`, 14, y); y += 6;
      doc.text(`Dépenses : ${window.Utils.fmtMoney(expense)}`, 14, y); y += 6;
      doc.text(`Solde : ${window.Utils.fmtMoney(income-expense)}`, 14, y); y += 10;

      doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text('Effectifs par classe', 14, y); y += 4;
      const rows = window.DB.list('classes').map(cl => [cl.name, cl.level || '', String(window.DB.list('students').filter(s=>s.classId===cl.id).length), String(cl.capacity || 30)]);
      doc.autoTable({ startY: y, head: [['Classe','Niveau','Effectif','Capacité']], body: rows.length ? rows : [['—','—','0','0']], headStyles: { fillColor: [rgb.r, rgb.g, rgb.b] }, styles: { fontSize: 9 } });

      doc.save('rapport_global_' + window.Utils.today() + '.pdf');
      window.Utils.toast('Rapport PDF généré', 'success');
    },

    exportGlobalJSON() {
      const data = window.DB.exportJSON();
      window.Utils.download('export_global_' + window.Utils.today() + '.json', data, 'application/json');
      window.Utils.toast('Export JSON terminé', 'success');
    }
  };
})();
