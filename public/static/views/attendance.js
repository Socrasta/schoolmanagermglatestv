// Vue Présences
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Date', value: r => window.Utils.fmtDate(r.date) },
    { label: 'Élève', value: r => r.studentName || '' },
    { label: 'Classe', value: r => r.className || '' },
    { label: 'Statut', value: r => r.status || '' },
    { label: 'Motif', value: r => r.reason || '' }
  ];

  window.Views.attendance = {
    dateFilter: '',
    classFilter: '',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const classes = window.DB.list('classes');
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-clipboard-check text-green-600 mr-2"></i>${t('attendance')}</h2>
                  <p class="text-xs text-slate-500">Suivi des présences et absences</p>
                </div>
                <div id="att-toolbar"></div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="date" id="date-filter" class="input" value="${this.dateFilter || window.Utils.today()}">
                <select id="cls-filter" class="select">
                  <option value="">Toutes les classes</option>
                  ${classes.map(c => `<option value="${c.id}">${window.Utils.escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <!-- Stats du jour -->
          <div id="att-stats" class="grid grid-cols-4 gap-2"></div>

          <div class="card overflow-hidden"><div class="table-wrap"><table class="data-table" id="att-table"></table></div></div>
        </div>
      `;
      root.querySelector('#att-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Marquer présence',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));
      this.dateFilter = window.Utils.today();
      root.querySelector('#date-filter').addEventListener('change', e => { this.dateFilter = e.target.value; this.renderTable(); });
      root.querySelector('#cls-filter').addEventListener('change', e => { this.classFilter = e.target.value; this.renderTable(); });
      this.renderTable();
    },

    filtered() {
      let rows = window.DB.list('attendance');
      if (this.dateFilter) rows = rows.filter(r => r.date === this.dateFilter);
      if (this.classFilter) rows = rows.filter(r => r.classId === this.classFilter);
      return rows;
    },

    renderTable() {
      const rows = this.filtered();
      const present = rows.filter(r => r.status === 'Présent').length;
      const absent = rows.filter(r => r.status === 'Absent').length;
      const late = rows.filter(r => r.status === 'Retard').length;
      const excused = rows.filter(r => r.status === 'Excusé').length;

      const stats = document.getElementById('att-stats');
      stats.innerHTML = `
        <div class="card p-3 text-center"><i class="fa-solid fa-check text-green-600 text-lg"></i><div class="font-bold text-lg mt-1">${present}</div><div class="text-xs text-slate-500">Présents</div></div>
        <div class="card p-3 text-center"><i class="fa-solid fa-xmark text-red-600 text-lg"></i><div class="font-bold text-lg mt-1">${absent}</div><div class="text-xs text-slate-500">Absents</div></div>
        <div class="card p-3 text-center"><i class="fa-solid fa-clock text-orange-600 text-lg"></i><div class="font-bold text-lg mt-1">${late}</div><div class="text-xs text-slate-500">Retards</div></div>
        <div class="card p-3 text-center"><i class="fa-solid fa-circle-info text-blue-600 text-lg"></i><div class="font-bold text-lg mt-1">${excused}</div><div class="text-xs text-slate-500">Excusés</div></div>
      `;

      const tbl = document.getElementById('att-table');
      if (!rows.length) { tbl.innerHTML = `<tbody><tr><td colspan="6" class="text-center text-slate-400 py-12"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucune présence enregistrée pour cette date</td></tr></tbody>`; return; }
      tbl.innerHTML = `
        <thead><tr><th>Date</th><th>Élève</th><th>Classe</th><th>Statut</th><th>Motif</th><th class="text-right">Actions</th></tr></thead>
        <tbody>
          ${rows.map(r => `
            <tr>
              <td>${window.Utils.fmtDate(r.date)}</td>
              <td class="font-medium">${window.Utils.escapeHtml(r.studentName||'-')}</td>
              <td>${window.Utils.escapeHtml(r.className||'-')}</td>
              <td><span class="badge ${this.statusBadge(r.status)}">${r.status}</span></td>
              <td class="text-xs">${window.Utils.escapeHtml(r.reason||'-')}</td>
              <td class="text-right">
                <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
              </td>
            </tr>
          `).join('')}
        </tbody>`;
      tbl.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      tbl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    statusBadge(s) {
      return { 'Présent': 'badge-green', 'Absent': 'badge-red', 'Retard': 'badge-orange', 'Excusé': 'badge-blue' }[s] || 'badge-gray';
    },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('attendance', id) : {};
      const students = window.DB.list('students');
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-green-600 mr-2"></i>${id?'Modifier présence':'Marquer présence'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="att-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="label">Date *</label><input type="date" name="date" required class="input" value="${r.date || window.Utils.today()}"></div>
            <div>
              <label class="label">Élève *</label>
              <select name="studentId" class="select" required>
                <option value="">—</option>
                ${students.map(s => `<option value="${s.id}" ${r.studentId===s.id?'selected':''}>${window.Utils.escapeHtml(((s.lastName||'')+' '+(s.firstName||'')).trim() + (s.className?' ('+s.className+')':''))}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="label">Statut *</label>
              <select name="status" class="select" required>
                ${['Présent','Absent','Retard','Excusé'].map(x => `<option ${r.status===x?'selected':''}>${x}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Motif</label><input name="reason" class="input" value="${window.Utils.escapeHtml(r.reason||'')}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);
      ov.querySelector('#att-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        const s = window.DB.get('students', obj.studentId);
        if (s) { obj.studentName = ((s.lastName||'')+' '+(s.firstName||'')).trim(); obj.className = s.className || ''; obj.classId = s.classId || ''; }
        if (id) { window.DB.update('attendance', id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add('attendance', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderTable();
      });
    },

    delete(id) {
      window.Utils.confirm('Supprimer cet enregistrement ?', () => {
        window.DB.delete('attendance', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderTable();
      });
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('presences_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Présences', r, COLS()); },
    print() { window.Exports.print('Présences', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('attendance', r => ({
        date: r.date || window.Utils.today(),
        studentName: r.studentName || r.Élève || '',
        className: r.className || r.Classe || '',
        status: r.status || r.Statut || 'Présent',
        reason: r.reason || r.Motif || ''
      }), () => this.renderTable());
    }
  };
})();
