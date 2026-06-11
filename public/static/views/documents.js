// Vue Documents
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Titre', value: r => r.title || '' },
    { label: 'Type', value: r => r.type || '' },
    { label: 'Catégorie', value: r => r.category || '' },
    { label: 'Date', value: r => window.Utils.fmtDate(r.date) },
    { label: 'Auteur', value: r => r.author || '' }
  ];

  window.Views.documents = {
    filter: '',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const list = window.DB.list('documents');
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-folder-open text-sky-600 mr-2"></i>${t('documents')}</h2>
                  <p class="text-xs text-slate-500">${list.length} document(s)</p>
                </div>
                <div id="d-toolbar"></div>
              </div>
              <div class="relative">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input id="search-input" class="input pl-9" placeholder="${t('search')}">
              </div>
            </div>
          </div>
          <div id="d-list" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
        </div>
      `;
      root.querySelector('#d-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouveau document',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));
      root.querySelector('#search-input').addEventListener('input', window.Utils.debounce(e => { this.filter = e.target.value.toLowerCase(); this.renderList(); }, 200));
      this.renderList();
    },

    filtered() {
      const q = (this.filter || '').toLowerCase();
      return window.DB.list('documents').filter(d => !q || ((d.title||'')+' '+(d.category||'')+' '+(d.type||'')).toLowerCase().includes(q));
    },

    renderList() {
      const rows = this.filtered();
      const c = document.getElementById('d-list');
      if (!rows.length) { c.innerHTML = `<div class="col-span-full card p-12 text-center text-slate-400"><i class="fa-solid fa-folder-open text-3xl mb-2 block opacity-50"></i>Aucun document</div>`; return; }
      c.innerHTML = rows.map(r => `
        <div class="card p-4 card-hover">
          <div class="flex items-start gap-3 mb-3">
            <div class="w-10 h-10 rounded-lg ${this.typeBg(r.type)} flex items-center justify-center"><i class="fa-solid ${this.typeIcon(r.type)} ${this.typeColor(r.type)}"></i></div>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-sm truncate">${window.Utils.escapeHtml(r.title||'-')}</div>
              <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(r.category||'-')}</div>
            </div>
          </div>
          <p class="text-xs text-slate-600 line-clamp-2 mb-3 min-h-[2rem]">${window.Utils.escapeHtml(r.description||'-')}</p>
          <div class="flex items-center justify-between text-xs text-slate-500">
            <span><i class="fa-solid fa-calendar mr-1"></i>${window.Utils.fmtDate(r.date)}</span>
            <span><i class="fa-solid fa-user mr-1"></i>${window.Utils.escapeHtml(r.author||'-')}</span>
          </div>
          ${r.fileData ? `<div class="mt-3"><a href="${r.fileData}" download="${window.Utils.escapeHtml(r.fileName||'document')}" class="btn btn-secondary w-full !text-xs"><i class="fa-solid fa-download"></i>Télécharger</a></div>` : ''}
          <div class="mt-3 flex gap-1 justify-end">
            <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
            <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
          </div>
        </div>
      `).join('');
      c.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      c.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    typeIcon(t) { return { 'Certificat': 'fa-certificate', 'Attestation': 'fa-stamp', 'Convocation': 'fa-envelope', 'Note': 'fa-note-sticky', 'Rapport': 'fa-file-lines', 'Règlement': 'fa-book', 'Circulaire': 'fa-bullhorn' }[t] || 'fa-file'; },
    typeBg(t) { return { 'Certificat': 'bg-blue-100', 'Attestation': 'bg-green-100', 'Convocation': 'bg-orange-100', 'Note': 'bg-yellow-100', 'Rapport': 'bg-purple-100', 'Règlement': 'bg-red-100', 'Circulaire': 'bg-cyan-100' }[t] || 'bg-slate-100'; },
    typeColor(t) { return { 'Certificat': 'text-blue-600', 'Attestation': 'text-green-600', 'Convocation': 'text-orange-600', 'Note': 'text-yellow-600', 'Rapport': 'text-purple-600', 'Règlement': 'text-red-600', 'Circulaire': 'text-cyan-600' }[t] || 'text-slate-600'; },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('documents', id) : {};
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-sky-600 mr-2"></i>${id?'Modifier document':'Nouveau document'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="d-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2"><label class="label">Titre *</label><input name="title" required class="input" value="${window.Utils.escapeHtml(r.title||'')}"></div>
            <div><label class="label">Type</label><select name="type" class="select">${['Certificat','Attestation','Convocation','Note','Rapport','Règlement','Circulaire'].map(x=>`<option ${r.type===x?'selected':''}>${x}</option>`).join('')}</select></div>
            <div><label class="label">Catégorie</label><input name="category" class="input" value="${window.Utils.escapeHtml(r.category||'')}"></div>
            <div><label class="label">Date</label><input type="date" name="date" class="input" value="${r.date||window.Utils.today()}"></div>
            <div><label class="label">Auteur</label><input name="author" class="input" value="${window.Utils.escapeHtml(r.author||'')}"></div>
            <div class="sm:col-span-2"><label class="label">Description</label><textarea name="description" rows="3" class="textarea">${window.Utils.escapeHtml(r.description||'')}</textarea></div>
            <div class="sm:col-span-2"><label class="label">Fichier joint (optionnel, max 2 Mo)</label><input type="file" id="d-file" class="input"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);
      ov.querySelector('#d-form').addEventListener('submit', async e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        const f = ov.querySelector('#d-file').files[0];
        if (f) {
          if (f.size > 2 * 1024 * 1024) { return window.Utils.toast('Fichier trop volumineux (max 2 Mo)', 'warning'); }
          obj.fileData = await window.Utils.readFile(f, false);
          obj.fileName = f.name;
        } else if (r.fileData) { obj.fileData = r.fileData; obj.fileName = r.fileName; }
        if (id) { window.DB.update('documents', id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add('documents', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderList();
      });
    },

    delete(id) {
      const r = window.DB.get('documents', id);
      if (!r) return;
      window.Utils.confirm('Supprimer "' + r.title + '" ?', () => {
        window.DB.delete('documents', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderList();
      });
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('documents_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Documents', r, COLS()); },
    print() { window.Exports.print('Documents', this.filtered(), COLS()); },
    importData() { window.Exports.importDialog('documents', r => r, () => this.renderList()); }
  };
})();
