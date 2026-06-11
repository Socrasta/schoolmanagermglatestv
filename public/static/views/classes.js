// Vue Classes — 4 catégories : Primaire, Collège, Lycée Général, Lycée Technique
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Nom', value: r => r.name || '' },
    { label: 'Catégorie', value: r => {
        const cat = window.Utils.classCategories().find(c => c.id === r.category);
        return cat ? cat.label : '';
      }
    },
    { label: 'Niveau', value: r => r.level || '' },
    { label: 'Série', value: r => r.serie || '' },
    { label: 'Titulaire', value: r => r.titulaire || '' },
    { label: 'Capacité', value: r => r.capacity || 30 },
    { label: 'Effectif', value: r => window.DB.list('students').filter(s => s.classId === r.id).length }
  ];

  window.Views.classes = {
    filter: '',
    catFilter: '',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const list = window.DB.list('classes');
      const cats = window.Utils.classCategories();

      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-school text-cyan-600 mr-2"></i>${t('classes')}</h2>
                  <p class="text-xs text-slate-500">${list.length} classe(s) — Système éducatif malgache</p>
                </div>
                <div id="classes-toolbar"></div>
              </div>
              <div class="relative">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input id="search-input" class="input pl-9" placeholder="${t('search')}">
              </div>
            </div>
          </div>

          <!-- Catégories -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            ${cats.map(c => {
              const count = list.filter(x => x.category === c.id).length;
              return `
                <button data-cat="${c.id}" class="cat-card card p-4 text-left card-hover">
                  <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl" style="background:${c.color}">
                      <i class="fa-solid ${c.icon}"></i>
                    </div>
                    <div class="min-w-0">
                      <div class="font-bold text-slate-800 text-sm truncate">${c.label}</div>
                      <div class="text-xs text-slate-500">${count} classe(s)</div>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          <div id="classes-list" class="space-y-4"></div>
        </div>
      `;

      root.querySelector('#classes-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouvelle classe',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));

      root.querySelector('#search-input').addEventListener('input', window.Utils.debounce(e => { this.filter = e.target.value.toLowerCase(); this.renderList(); }, 200));
      root.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => {
        this.catFilter = (this.catFilter === b.dataset.cat) ? '' : b.dataset.cat;
        root.querySelectorAll('.cat-card').forEach(c => c.classList.toggle('border-accent', c.dataset.cat === this.catFilter));
        this.renderList();
      }));

      this.renderList();
    },

    filtered() {
      const q = (this.filter || '').toLowerCase();
      return window.DB.list('classes').filter(c => {
        if (this.catFilter && c.category !== this.catFilter) return false;
        if (!q) return true;
        return (c.name + ' ' + (c.level||'') + ' ' + (c.serie||'') + ' ' + (c.titulaire||'')).toLowerCase().includes(q);
      });
    },

    renderList() {
      const cats = window.Utils.classCategories();
      const rows = this.filtered();
      const container = document.getElementById('classes-list');
      if (!rows.length) {
        container.innerHTML = `<div class="card p-8 text-center text-slate-400"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucune classe enregistrée</div>`;
        return;
      }
      const groups = {};
      rows.forEach(c => { (groups[c.category] = groups[c.category] || []).push(c); });
      container.innerHTML = Object.keys(groups).map(cat => {
        const meta = cats.find(x => x.id === cat) || { label: cat, color: '#475569', icon: 'fa-school' };
        return `
          <div class="card p-4">
            <div class="flex items-center gap-2 mb-3">
              <div class="w-8 h-8 rounded-lg flex items-center justify-center text-white" style="background:${meta.color}"><i class="fa-solid ${meta.icon}"></i></div>
              <h3 class="font-bold text-slate-800">${meta.label}</h3>
              <span class="badge badge-gray">${groups[cat].length}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${groups[cat].map(c => this.classCard(c, meta)).join('')}
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    classCard(c, meta) {
      const effectif = window.DB.list('students').filter(s => s.classId === c.id).length;
      const cap = Number(c.capacity) || 30;
      const pct = Math.min(100, Math.round((effectif / cap) * 100));
      return `
        <div class="rounded-xl border border-slate-200 p-3 hover:border-slate-300 transition">
          <div class="flex items-start justify-between">
            <div class="min-w-0">
              <div class="font-bold text-slate-800 truncate">${window.Utils.escapeHtml(c.name)}</div>
              <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(c.level || '')} ${c.serie ? '· '+window.Utils.escapeHtml(c.serie) : ''}</div>
            </div>
            <div class="flex gap-1">
              <button data-edit="${c.id}" class="btn btn-secondary !p-1.5 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
              <button data-del="${c.id}" class="btn btn-secondary !p-1.5 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
            </div>
          </div>
          <div class="mt-2 text-xs text-slate-600 flex items-center gap-1"><i class="fa-solid fa-user-tie text-slate-400"></i>${window.Utils.escapeHtml(c.titulaire || '—')}</div>
          <div class="mt-3">
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-slate-500">Effectif</span>
              <span class="font-bold">${effectif}/${cap}</span>
            </div>
            <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full" style="width:${pct}%;background:${meta.color}"></div>
            </div>
          </div>
        </div>
      `;
    },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const c = id ? window.DB.get('classes', id) : {};
      const cats = window.Utils.classCategories();
      const teachers = window.DB.list('teachers');
      const selectedCat = c.category || 'college';
      const levels = (cats.find(x => x.id === selectedCat) || cats[1]).levels;
      const initialSeries = window.Utils.seriesByCategory(selectedCat);

      const renderSerieField = (catId, currentValue) => {
        const series = window.Utils.seriesByCategory(catId);
        if (series && series.length) {
          return `
            <select name="serie" class="select" id="serie-select">
              <option value="">— Sélectionner une série —</option>
              ${series.map(s => `<option value="${window.Utils.escapeHtml(s.code)}" ${currentValue===s.code?'selected':''}>${window.Utils.escapeHtml(s.label)}</option>`).join('')}
            </select>
            <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-circle-info"></i> Séries officielles disponibles automatiquement</p>
          `;
        }
        return `<input name="serie" class="input" id="serie-select" placeholder="Non applicable" value="${window.Utils.escapeHtml(currentValue||'')}" ${(catId==='primaire'||catId==='college')?'disabled':''}>
                <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-circle-info"></i> Aucune série requise pour ${catId === 'primaire' ? 'le primaire' : 'le collège'}</p>`;
      };

      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-cyan-600 mr-2"></i>${id?'Modifier classe':'Nouvelle classe'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="cls-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="label">Catégorie *</label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                ${cats.map(cc => `
                  <label class="cat-pick cursor-pointer rounded-xl border-2 p-2 text-center ${selectedCat===cc.id?'border-accent bg-accent-light':'border-slate-200'}" data-cat="${cc.id}">
                    <input type="radio" name="category" value="${cc.id}" class="hidden" ${selectedCat===cc.id?'checked':''}>
                    <i class="fa-solid ${cc.icon} text-xl block mb-1" style="color:${cc.color}"></i>
                    <span class="text-xs font-semibold text-slate-700">${cc.label}</span>
                  </label>
                `).join('')}
              </div>
            </div>
            <div><label class="label">Nom de la classe *</label><input name="name" required class="input" value="${window.Utils.escapeHtml(c.name||'')}" placeholder="ex: 3ème A"></div>
            <div>
              <label class="label">Niveau</label>
              <select name="level" class="select" id="level-select">
                ${levels.map(l => `<option ${c.level===l?'selected':''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="label">Série (Bac)</label>
              <div id="serie-wrapper">${renderSerieField(selectedCat, c.serie)}</div>
            </div>
            <div>
              <label class="label">Titulaire</label>
              <select name="titulaire" class="select">
                <option value="">— Aucun —</option>
                ${teachers.map(t => `<option ${c.titulaire===((t.firstName||'')+' '+(t.lastName||'')).trim()?'selected':''}>${window.Utils.escapeHtml(((t.firstName||'')+' '+(t.lastName||'')).trim())}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Capacité</label><input type="number" name="capacity" class="input" value="${c.capacity||30}"></div>
            <div><label class="label">Salle</label><input name="room" class="input" value="${window.Utils.escapeHtml(c.room||'')}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);
      ov.querySelectorAll('[data-cat]').forEach(l => l.addEventListener('click', e => {
        const catId = l.dataset.cat;
        ov.querySelectorAll('[data-cat]').forEach(x => x.classList.remove('border-accent','bg-accent-light'));
        l.classList.add('border-accent','bg-accent-light');
        l.querySelector('input').checked = true;
        const newLevels = (cats.find(x => x.id === catId) || cats[1]).levels;
        ov.querySelector('#level-select').innerHTML = newLevels.map(l => `<option>${l}</option>`).join('');
        // Mettre à jour le champ Série automatiquement
        ov.querySelector('#serie-wrapper').innerHTML = renderSerieField(catId, '');
      }));
      ov.querySelector('#cls-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        if (!obj.category) obj.category = selectedCat;
        if (id) { window.DB.update('classes', id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add('classes', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.render(document.getElementById('view-container').firstElementChild);
      });
    },

    delete(id) {
      const c = window.DB.get('classes', id);
      if (!c) return;
      window.Utils.confirm('Supprimer la classe ' + c.name + ' ?', () => {
        window.DB.delete('classes', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.render(document.getElementById('view-container').firstElementChild);
      });
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('classes_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Liste des classes', r, COLS()); },
    print() { window.Exports.print('Liste des classes', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('classes', r => ({
        name: r.name || r.Nom || '', category: r.category || 'college',
        level: r.level || r.Niveau || '', serie: r.serie || r.Série || '',
        titulaire: r.titulaire || r.Titulaire || '', capacity: Number(r.capacity || r.Capacité || 30)
      }), () => this.render(document.getElementById('view-container').firstElementChild));
    }
  };
})();
