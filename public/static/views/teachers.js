// Vue Enseignants
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Matricule', value: r => r.matricule || '' },
    { label: 'Nom', value: r => r.lastName || '' },
    { label: 'Prénom', value: r => r.firstName || '' },
    { label: 'Sexe', value: r => r.gender || '' },
    { label: 'Matière(s)', value: r => (r.subjects || []).join(', ') },
    { label: 'Téléphone', value: r => r.phone || '' },
    { label: 'Email', value: r => r.email || '' },
    { label: 'Statut', value: r => r.status || 'Actif' }
  ];

  window.Views.teachers = {
    filter: '',
    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const list = window.DB.list('teachers');
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-chalkboard-user text-purple-600 mr-2"></i>${t('teachers')}</h2>
                  <p class="text-xs text-slate-500">${list.length} enseignant(s)</p>
                </div>
                <div id="teachers-toolbar"></div>
              </div>
              <div class="relative">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input id="search-input" class="input pl-9" placeholder="${t('search')}">
              </div>
            </div>
          </div>
          <div class="card overflow-hidden"><div class="table-wrap"><table class="data-table" id="teachers-table"></table></div></div>
        </div>
      `;

      root.querySelector('#teachers-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouvel enseignant',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(), onPrint: () => this.print(), onImport: () => this.importData()
      }));
      root.querySelector('#search-input').addEventListener('input', window.Utils.debounce(e => { this.filter = e.target.value.toLowerCase(); this.renderTable(); }, 200));
      this.renderTable();
    },
    filtered() {
      const q = (this.filter || '').toLowerCase();
      return window.DB.list('teachers').filter(s => !q || ((s.firstName||'')+' '+(s.lastName||'')+' '+((s.subjects||[]).join(','))).toLowerCase().includes(q));
    },
    renderTable() {
      const rows = this.filtered();
      const tbl = document.getElementById('teachers-table');
      if (!tbl) return;
      if (!rows.length) { tbl.innerHTML = `<tbody><tr><td colspan="7" class="text-center text-slate-400 py-12"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucun enseignant</td></tr></tbody>`; return; }
      tbl.innerHTML = `
        <thead><tr><th>Enseignant</th><th>Matière(s)</th><th>Téléphone</th><th>Email</th><th>Diplôme</th><th>Statut</th><th class="text-right">Actions</th></tr></thead>
        <tbody>
          ${rows.map(r => `
            <tr>
              <td>
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-lg flex items-center justify-center text-white text-[10px] font-bold" style="background:${window.Utils.randomColor(r.id)}">${window.Utils.initials((r.firstName||'')+' '+(r.lastName||''))}</div>
                  <div>
                    <div class="font-semibold">${window.Utils.escapeHtml((r.lastName||'')+' '+(r.firstName||''))}</div>
                    <div class="text-xs text-slate-500">${window.Utils.escapeHtml(r.matricule || '')}</div>
                  </div>
                </div>
              </td>
              <td><div class="flex flex-wrap gap-1">${(r.subjects||[]).map(s=>`<span class="badge badge-blue">${window.Utils.escapeHtml(s)}</span>`).join('') || '<span class="text-slate-400">—</span>'}</div></td>
              <td>${window.Utils.escapeHtml(r.phone||'-')}</td>
              <td class="text-xs">${window.Utils.escapeHtml(r.email||'-')}</td>
              <td>${window.Utils.escapeHtml(r.degree||'-')}</td>
              <td><span class="badge ${r.status==='Inactif'?'badge-red':'badge-green'}">${r.status||'Actif'}</span></td>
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
    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('teachers', id) : {};
      const subjects = Array.isArray(r.subjects) ? r.subjects.slice() : [];
      const cats = window.Utils.classCategories();
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-user-plus'} text-purple-600 mr-2"></i>${id?'Modifier enseignant':'Nouvel enseignant'}</h3>
            <button type="button" data-close class="btn btn-secondary !p-2" title="Fermer"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="teacher-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="label">Matricule</label><input name="matricule" class="input" value="${window.Utils.escapeHtml(r.matricule||'')}"></div>
            <div><label class="label">Sexe</label><select name="gender" class="select"><option value="M" ${r.gender==='M'?'selected':''}>Masculin</option><option value="F" ${r.gender==='F'?'selected':''}>Féminin</option></select></div>
            <div><label class="label">Nom *</label><input name="lastName" class="input" required value="${window.Utils.escapeHtml(r.lastName||'')}"></div>
            <div><label class="label">Prénom *</label><input name="firstName" class="input" required value="${window.Utils.escapeHtml(r.firstName||'')}"></div>
            <div><label class="label">Téléphone</label><input name="phone" class="input" value="${window.Utils.escapeHtml(r.phone||'')}"></div>
            <div><label class="label">Email</label><input type="email" name="email" class="input" value="${window.Utils.escapeHtml(r.email||'')}"></div>

            <div class="sm:col-span-2">
              <div class="flex items-center justify-between mb-1">
                <label class="label !mb-0"><i class="fa-solid fa-book text-purple-600 mr-1"></i>Matières enseignées</label>
                <div class="flex gap-1">
                  <button type="button" id="subj-all" class="text-[11px] px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">Tout</button>
                  <button type="button" id="subj-none" class="text-[11px] px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">Aucun</button>
                </div>
              </div>
              <div class="rounded-xl border border-slate-200 p-3 bg-slate-50 max-h-72 overflow-y-auto" id="subjects-pane">
                ${cats.map(cat => {
                  const subs = window.Utils.defaultSubjects(cat.id);
                  return `
                    <div class="mb-3 last:mb-0">
                      <div class="flex items-center gap-2 mb-1.5 text-xs font-bold uppercase tracking-wide" style="color:${cat.color}">
                        <i class="fa-solid ${cat.icon}"></i><span>${cat.label}</span>
                      </div>
                      <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        ${subs.map(s => {
                          const checked = subjects.includes(s);
                          return `
                            <label class="subj-chip flex items-center gap-1.5 cursor-pointer rounded-lg border-2 px-2 py-1.5 text-xs ${checked?'border-purple-500 bg-purple-50 text-purple-800 font-semibold':'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}">
                              <input type="checkbox" name="subj" value="${window.Utils.escapeHtml(s)}" class="hidden" ${checked?'checked':''}>
                              <i class="fa-solid ${checked?'fa-square-check text-purple-600':'fa-square text-slate-400'}"></i>
                              <span class="truncate">${window.Utils.escapeHtml(s)}</span>
                            </label>
                          `;
                        }).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="mt-2">
                <label class="label">Autres matières (séparées par virgules)</label>
                <input id="subj-custom" class="input" placeholder="ex: Catéchèse, Théâtre..." value="${window.Utils.escapeHtml((subjects.filter(s => !window.Utils.allSubjects().includes(s))).join(', '))}">
              </div>
            </div>

            <div><label class="label">Diplôme</label><input name="degree" class="input" value="${window.Utils.escapeHtml(r.degree||'')}"></div>
            <div><label class="label">Date d'embauche</label><input type="date" name="hireDate" class="input" value="${r.hireDate||''}"></div>
            <div class="sm:col-span-2"><label class="label">Adresse</label><input name="address" class="input" value="${window.Utils.escapeHtml(r.address||'')}"></div>
            <div><label class="label">Statut</label><select name="status" class="select"><option value="Actif" ${r.status!=='Inactif'?'selected':''}>Actif</option><option value="Inactif" ${r.status==='Inactif'?'selected':''}>Inactif</option></select></div>
            <div><label class="label">Salaire (${window.DB.settings.currency})</label><input type="number" name="salary" class="input" value="${r.salary||''}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary"><i class="fa-solid fa-xmark"></i>${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);

      // Toggle chip visuals
      const updateChip = (lbl) => {
        const cb = lbl.querySelector('input');
        const ic = lbl.querySelector('i');
        if (cb.checked) {
          lbl.classList.remove('border-slate-200', 'bg-white', 'text-slate-700');
          lbl.classList.add('border-purple-500', 'bg-purple-50', 'text-purple-800', 'font-semibold');
          ic.className = 'fa-solid fa-square-check text-purple-600';
        } else {
          lbl.classList.add('border-slate-200', 'bg-white', 'text-slate-700');
          lbl.classList.remove('border-purple-500', 'bg-purple-50', 'text-purple-800', 'font-semibold');
          ic.className = 'fa-solid fa-square text-slate-400';
        }
      };
      ov.querySelectorAll('.subj-chip').forEach(lbl => {
        lbl.addEventListener('click', e => {
          e.preventDefault();
          const cb = lbl.querySelector('input');
          cb.checked = !cb.checked;
          updateChip(lbl);
        });
      });
      ov.querySelector('#subj-all').addEventListener('click', () => {
        ov.querySelectorAll('.subj-chip').forEach(lbl => { lbl.querySelector('input').checked = true; updateChip(lbl); });
      });
      ov.querySelector('#subj-none').addEventListener('click', () => {
        ov.querySelectorAll('.subj-chip').forEach(lbl => { lbl.querySelector('input').checked = false; updateChip(lbl); });
      });

      ov.querySelector('#teacher-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const obj = {};
        // Collect non-checkbox fields
        ['matricule','gender','lastName','firstName','phone','email','degree','hireDate','address','status','salary'].forEach(k => { obj[k] = fd.get(k) || ''; });
        // Collect selected subjects (checkboxes) + custom
        const selected = new Set();
        ov.querySelectorAll('input[name="subj"]:checked').forEach(cb => selected.add(cb.value));
        const custom = (ov.querySelector('#subj-custom').value || '').split(',').map(s => s.trim()).filter(Boolean);
        custom.forEach(c => selected.add(c));
        obj.subjects = Array.from(selected);

        if (id) { window.DB.update('teachers', id, obj); window.Utils.toast(t('updated')); }
        else { if (!obj.matricule) obj.matricule = 'PR' + Date.now().toString().slice(-6); window.DB.add('teachers', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderTable();
      });
    },
    delete(id) {
      const r = window.DB.get('teachers', id);
      if (!r) return;
      window.Utils.confirm('Supprimer ' + r.firstName + ' ' + r.lastName + ' ?', () => {
        window.DB.delete('teachers', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderTable();
      });
    },
    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('enseignants_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Liste des enseignants', r, COLS()); },
    print() { window.Exports.print('Liste des enseignants', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('teachers', r => ({
        firstName: r.firstName || r.Prénom || '', lastName: r.lastName || r.Nom || '',
        matricule: r.matricule || '', gender: r.gender || r.Sexe || 'M',
        phone: r.phone || r.Téléphone || '', email: r.email || '',
        subjects: typeof r.subjects === 'string' ? r.subjects.split(',').map(x=>x.trim()).filter(Boolean) : (r.subjects || []),
        status: r.status || 'Actif'
      }), () => this.render(document.getElementById('view-container').firstElementChild));
    }
  };
})();
