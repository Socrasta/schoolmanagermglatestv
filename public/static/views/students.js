// Vue Élèves
(function() {
  window.Views = window.Views || {};

  const COLS = (s) => [
    { label: 'N°', value: (r, i) => r.matricule || ('EL' + String(i + 1).padStart(4, '0')) },
    { label: 'Nom', value: r => (r.lastName || '') },
    { label: 'Prénom', value: r => (r.firstName || '') },
    { label: 'Sexe', value: r => r.gender || '' },
    { label: 'Date de naissance', value: r => window.Utils.fmtDate(r.birthDate) },
    { label: 'Classe', value: r => r.className || '' },
    { label: 'Parent', value: r => r.parentName || '' },
    { label: 'Téléphone', value: r => r.parentPhone || '' },
    { label: 'Statut', value: r => r.status || 'Actif' }
  ];

  window.Views.students = {
    filter: '',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const list = window.DB.list('students');
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-user-graduate text-blue-600 mr-2"></i>${t('students')}</h2>
                  <p class="text-xs text-slate-500">${list.length} élève(s) au total</p>
                </div>
                <div id="students-toolbar"></div>
              </div>
              <div class="flex items-center gap-2">
                <div class="relative flex-1">
                  <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                  <input id="search-input" class="input pl-9" placeholder="${t('search')}">
                </div>
                <select id="filter-class" class="select max-w-xs">
                  <option value="">Toutes les classes</option>
                  ${window.DB.list('classes').map(c => `<option value="${c.id}">${window.Utils.escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="card overflow-hidden">
            <div class="table-wrap">
              <table class="data-table" id="students-table"></table>
            </div>
          </div>
        </div>
      `;

      const toolbar = window.Utils.sectionToolbar({
        onAdd: () => this.openForm(),
        addLabel: 'Nouvel élève',
        onPDF: () => this.exportPDF(),
        onCSV: () => this.exportCSV(),
        onPrint: () => this.print(),
        onImport: () => this.importData()
      });
      root.querySelector('#students-toolbar').appendChild(toolbar);

      root.querySelector('#search-input').addEventListener('input', window.Utils.debounce(e => {
        this.filter = e.target.value.toLowerCase();
        this.renderTable();
      }, 200));
      root.querySelector('#filter-class').addEventListener('change', e => { this.classFilter = e.target.value; this.renderTable(); });

      this.renderTable();
    },

    filtered() {
      const all = window.DB.list('students');
      const q = (this.filter || '').toLowerCase();
      return all.filter(s => {
        if (this.classFilter && s.classId !== this.classFilter) return false;
        if (!q) return true;
        return ((s.firstName || '') + ' ' + (s.lastName || '') + ' ' + (s.matricule || '') + ' ' + (s.parentName || '')).toLowerCase().includes(q);
      });
    },

    renderTable() {
      const rows = this.filtered();
      const tbl = document.getElementById('students-table');
      if (!tbl) return;
      if (!rows.length) {
        tbl.innerHTML = `<tbody><tr><td colspan="8" class="text-center text-slate-400 py-12"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucun élève enregistré</td></tr></tbody>`;
        return;
      }
      tbl.innerHTML = `
        <thead><tr>
          <th>Matricule</th><th>Nom complet</th><th>Sexe</th><th>Classe</th>
          <th>Parent</th><th>Téléphone</th><th>Statut</th><th class="text-right">Actions</th>
        </tr></thead>
        <tbody>
          ${rows.map((s, i) => `
            <tr>
              <td class="font-mono text-xs">${window.Utils.escapeHtml(s.matricule || ('EL' + String(i+1).padStart(4,'0')))}</td>
              <td>
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-lg flex items-center justify-center text-white text-[10px] font-bold" style="background:${window.Utils.randomColor(s.id)}">${window.Utils.initials((s.firstName||'')+' '+(s.lastName||''))}</div>
                  <div>
                    <div class="font-semibold">${window.Utils.escapeHtml((s.lastName||'') + ' ' + (s.firstName||''))}</div>
                    <div class="text-xs text-slate-500">${window.Utils.fmtDate(s.birthDate)}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge ${s.gender === 'F' ? 'badge-purple' : 'badge-blue'}">${s.gender || '-'}</span></td>
              <td>${window.Utils.escapeHtml(s.className || '-')}</td>
              <td>${window.Utils.escapeHtml(s.parentName || '-')}</td>
              <td>${window.Utils.escapeHtml(s.parentPhone || '-')}</td>
              <td><span class="badge ${this.statusBadge(s.status)}">${s.status || 'Actif'}</span></td>
              <td class="text-right">
                <button data-edit="${s.id}" class="btn btn-secondary !py-1 !px-2 !text-xs" title="Modifier"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                <button data-del="${s.id}" class="btn btn-secondary !py-1 !px-2 !text-xs" title="Supprimer"><i class="fa-solid fa-trash text-red-600"></i></button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      `;
      tbl.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      tbl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    statusBadge(s) {
      return {
        'Actif': 'badge-green',
        'Inscrit': 'badge-blue',
        'Radié': 'badge-red',
        'Diplômé': 'badge-purple',
        'Inactif': 'badge-gray'
      }[s] || 'badge-green';
    },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const s = id ? window.DB.get('students', id) : {};
      const classes = window.DB.list('classes');
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-slate-800"><i class="fa-solid ${id ? 'fa-pen' : 'fa-user-plus'} text-blue-600 mr-2"></i>${id ? 'Modifier élève' : 'Nouvel élève'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="student-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="label">Matricule</label><input name="matricule" class="input" value="${window.Utils.escapeHtml(s.matricule||'')}"></div>
            <div><label class="label">Sexe</label><select name="gender" class="select"><option value="M" ${s.gender==='M'?'selected':''}>Masculin</option><option value="F" ${s.gender==='F'?'selected':''}>Féminin</option></select></div>
            <div><label class="label">Nom *</label><input name="lastName" class="input" required value="${window.Utils.escapeHtml(s.lastName||'')}"></div>
            <div><label class="label">Prénom *</label><input name="firstName" class="input" required value="${window.Utils.escapeHtml(s.firstName||'')}"></div>
            <div><label class="label">Date de naissance</label><input type="date" name="birthDate" class="input" value="${s.birthDate||''}"></div>
            <div><label class="label">Lieu de naissance</label><input name="birthPlace" class="input" value="${window.Utils.escapeHtml(s.birthPlace||'')}"></div>
            <div class="sm:col-span-2">
              <label class="label">Classe</label>
              <select name="classId" class="select"><option value="">— Aucune —</option>
                ${classes.map(c => `<option value="${c.id}" ${s.classId===c.id?'selected':''}>${window.Utils.escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Parent/Tuteur</label><input name="parentName" class="input" value="${window.Utils.escapeHtml(s.parentName||'')}"></div>
            <div><label class="label">Téléphone parent</label><input name="parentPhone" class="input" value="${window.Utils.escapeHtml(s.parentPhone||'')}"></div>
            <div class="sm:col-span-2"><label class="label">Adresse</label><input name="address" class="input" value="${window.Utils.escapeHtml(s.address||'')}"></div>
            <div><label class="label">Statut</label>
              <select name="status" class="select">
                <option value="Inscrit" ${s.status==='Inscrit'?'selected':''}>Inscrit</option>
                <option value="Actif" ${!s.status||s.status==='Actif'?'selected':''}>Actif</option>
                <option value="Radié" ${s.status==='Radié'?'selected':''}>Radié</option>
                <option value="Diplômé" ${s.status==='Diplômé'?'selected':''}>Diplômé</option>
              </select>
            </div>
            <div><label class="label">Date d'inscription</label><input type="date" name="enrollDate" class="input" value="${s.enrollDate || window.Utils.today()}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const overlay = window.Utils.modal(html);
      overlay.querySelector('#student-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const obj = Object.fromEntries(fd.entries());
        const cls = obj.classId ? window.DB.get('classes', obj.classId) : null;
        obj.className = cls ? cls.name : '';
        if (id) {
          window.DB.update('students', id, obj);
          window.Utils.toast(t('updated'));
        } else {
          if (!obj.matricule) obj.matricule = 'EL' + Date.now().toString().slice(-6);
          window.DB.add('students', obj);
          window.Utils.toast(t('saved'));
        }
        overlay.remove();
        this.renderTable();
      });
    },

    delete(id) {
      const s = window.DB.get('students', id);
      if (!s) return;
      window.Utils.confirm('Supprimer ' + (s.firstName + ' ' + s.lastName) + ' ?', () => {
        window.DB.delete('students', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderTable();
      });
    },

    exportCSV() {
      const rows = this.filtered();
      if (!rows.length) return window.Utils.toast('Aucune donnée', 'warning');
      window.Exports.exportCSV('eleves_' + window.Utils.today() + '.csv', rows, COLS());
    },
    exportPDF() {
      const rows = this.filtered();
      if (!rows.length) return window.Utils.toast('Aucune donnée', 'warning');
      window.Exports.exportPDF('Liste des élèves', rows, COLS(), { filename: 'eleves_' + window.Utils.today() });
    },
    print() {
      const rows = this.filtered();
      window.Exports.print('Liste des élèves', rows, COLS());
    },
    importData() {
      window.Exports.importDialog('students', r => ({
        firstName: r.firstName || r.Prénom || r.prenom || '',
        lastName: r.lastName || r.Nom || r.nom || '',
        matricule: r.matricule || r.Matricule || '',
        gender: r.gender || r.Sexe || 'M',
        birthDate: r.birthDate || r['Date de naissance'] || '',
        parentName: r.parentName || r.Parent || '',
        parentPhone: r.parentPhone || r.Téléphone || r.telephone || '',
        className: r.className || r.Classe || '',
        status: r.status || r.Statut || 'Actif'
      }), () => this.render(document.getElementById('view-container').firstElementChild));
    }
  };
})();
