// Vue Notes & Bulletins
(function() {
  window.Views = window.Views || {};

  const COLS = () => [
    { label: 'Élève', value: r => r.studentName || '' },
    { label: 'Classe', value: r => r.className || '' },
    { label: 'Matière', value: r => r.subject || '' },
    { label: 'Trimestre', value: r => r.trimester || '' },
    { label: 'Note', value: r => r.grade || '' },
    { label: 'Sur', value: r => r.outOf || 20 },
    { label: 'Coef.', value: r => r.coefficient || 1 },
    { label: 'Type', value: r => r.evalType || '' },
    { label: 'Date', value: r => window.Utils.fmtDate(r.date) }
  ];

  window.Views.grades = {
    classFilter: '',
    trimFilter: '',
    tab: 'list',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const classes = window.DB.list('classes');
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-square-poll-vertical text-yellow-600 mr-2"></i>${t('grades')}</h2>
                  <p class="text-xs text-slate-500">Saisie des notes et génération de bulletins</p>
                </div>
                <div id="g-toolbar"></div>
              </div>
              <div class="flex flex-wrap gap-2">
                <div class="inline-flex rounded-lg bg-slate-100 p-1">
                  <button data-tab="list" class="tab-btn px-3 py-1.5 text-xs font-semibold rounded-md">Notes</button>
                  <button data-tab="bulletins" class="tab-btn px-3 py-1.5 text-xs font-semibold rounded-md">Bulletins</button>
                </div>
                <select id="cls-filter" class="select max-w-xs">
                  <option value="">Toutes les classes</option>
                  ${classes.map(c => `<option value="${c.id}">${window.Utils.escapeHtml(c.name)}</option>`).join('')}
                </select>
                <select id="trim-filter" class="select max-w-xs">
                  <option value="">Tous les trimestres</option>
                  <option value="T1">Trimestre 1</option>
                  <option value="T2">Trimestre 2</option>
                  <option value="T3">Trimestre 3</option>
                </select>
              </div>
            </div>
          </div>
          <div id="g-content"></div>
        </div>
      `;
      root.querySelector('#g-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouvelle note',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));
      root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { this.tab = b.dataset.tab; this.updateTabs(); this.renderContent(); }));
      root.querySelector('#cls-filter').addEventListener('change', e => { this.classFilter = e.target.value; this.renderContent(); });
      root.querySelector('#trim-filter').addEventListener('change', e => { this.trimFilter = e.target.value; this.renderContent(); });
      this.updateTabs();
      this.renderContent();
    },

    updateTabs() {
      document.querySelectorAll('[data-tab]').forEach(b => {
        const active = b.dataset.tab === this.tab;
        b.style.background = active ? 'var(--accent)' : 'transparent';
        b.style.color = active ? '#fff' : '#475569';
      });
    },

    filtered() {
      let rows = window.DB.list('grades');
      if (this.classFilter) rows = rows.filter(r => r.classId === this.classFilter);
      if (this.trimFilter) rows = rows.filter(r => r.trimester === this.trimFilter);
      return rows;
    },

    renderContent() {
      const c = document.getElementById('g-content');
      if (this.tab === 'list') c.innerHTML = this.renderListHTML();
      else c.innerHTML = this.renderBulletinsHTML();
      this.bindContent();
    },

    renderListHTML() {
      const rows = this.filtered();
      if (!rows.length) return `<div class="card p-12 text-center text-slate-400"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucune note saisie</div>`;
      return `
        <div class="card overflow-hidden">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Élève</th><th>Classe</th><th>Matière</th><th>Trim.</th><th>Note</th><th>Coef.</th><th>Type</th><th>Date</th><th class="text-right">Actions</th></tr></thead>
              <tbody>
                ${rows.map(r => `
                  <tr>
                    <td class="font-medium">${window.Utils.escapeHtml(r.studentName||'-')}</td>
                    <td>${window.Utils.escapeHtml(r.className||'-')}</td>
                    <td>${window.Utils.escapeHtml(r.subject||'-')}</td>
                    <td><span class="badge badge-blue">${r.trimester||'-'}</span></td>
                    <td><span class="font-bold ${Number(r.grade) >= ((r.outOf||20)/2) ? 'text-green-600' : 'text-red-600'}">${r.grade}</span><span class="text-slate-400 text-xs">/${r.outOf||20}</span></td>
                    <td>${r.coefficient||1}</td>
                    <td class="text-xs">${window.Utils.escapeHtml(r.evalType||'-')}</td>
                    <td>${window.Utils.fmtDate(r.date)}</td>
                    <td class="text-right">
                      <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                      <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    },

    renderBulletinsHTML() {
      const students = window.DB.list('students');
      if (!students.length) return `<div class="card p-12 text-center text-slate-400"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucun élève enregistré</div>`;
      const grades = window.DB.list('grades');
      const cards = students.map(s => {
        const sg = grades.filter(g => g.studentId === s.id && (!this.trimFilter || g.trimester === this.trimFilter));
        let totalCoef = 0, totalPoints = 0;
        sg.forEach(g => {
          const note = Number(g.grade) || 0;
          const coef = Number(g.coefficient) || 1;
          const norm = note * 20 / (Number(g.outOf) || 20);
          totalPoints += norm * coef; totalCoef += coef;
        });
        const moyenne = totalCoef ? (totalPoints / totalCoef) : null;
        const cls = moyenne === null ? 'badge-gray' : moyenne >= 14 ? 'badge-green' : moyenne >= 10 ? 'badge-blue' : 'badge-red';
        return `
          <div class="card p-4 card-hover">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-bold" style="background:${window.Utils.randomColor(s.id)}">${window.Utils.initials((s.firstName||'')+' '+(s.lastName||''))}</div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-sm truncate">${window.Utils.escapeHtml((s.lastName||'')+' '+(s.firstName||''))}</div>
                <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(s.className||'-')}</div>
              </div>
              <span class="badge ${cls}">${moyenne !== null ? moyenne.toFixed(2) + '/20' : 'N/A'}</span>
            </div>
            <div class="text-xs text-slate-500 mb-2">${sg.length} note(s)</div>
            <button data-bull="${s.id}" class="btn btn-primary w-full !text-xs"><i class="fa-solid fa-file-lines"></i>Voir bulletin</button>
          </div>
        `;
      }).join('');
      return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${cards}</div>`;
    },

    bindContent() {
      const c = document.getElementById('g-content');
      c.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      c.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
      c.querySelectorAll('[data-bull]').forEach(b => b.addEventListener('click', () => this.showBulletin(b.dataset.bull)));
    },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('grades', id) : {};
      const students = window.DB.list('students');
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-yellow-600 mr-2"></i>${id?'Modifier note':'Nouvelle note'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="g-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="label">Élève *</label>
              <select name="studentId" class="select" required>
                <option value="">—</option>
                ${students.map(s => `<option value="${s.id}" ${r.studentId===s.id?'selected':''}>${window.Utils.escapeHtml(((s.lastName||'')+' '+(s.firstName||'')).trim() + (s.className?' ('+s.className+')':''))}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Matière *</label><input name="subject" class="input" required value="${window.Utils.escapeHtml(r.subject||'')}"></div>
            <div>
              <label class="label">Trimestre *</label>
              <select name="trimester" class="select" required>
                ${['T1','T2','T3'].map(x => `<option ${r.trimester===x?'selected':''}>${x}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Note *</label><input type="number" step="0.01" name="grade" class="input" required value="${r.grade||''}"></div>
            <div><label class="label">Sur</label><input type="number" name="outOf" class="input" value="${r.outOf||20}"></div>
            <div><label class="label">Coefficient</label><input type="number" step="0.5" name="coefficient" class="input" value="${r.coefficient||1}"></div>
            <div><label class="label">Type d'évaluation</label><select name="evalType" class="select">${['Devoir','Composition','Interrogation','Examen','Contrôle'].map(x => `<option ${r.evalType===x?'selected':''}>${x}</option>`).join('')}</select></div>
            <div class="sm:col-span-2"><label class="label">Date</label><input type="date" name="date" class="input" value="${r.date || window.Utils.today()}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);
      ov.querySelector('#g-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        const s = window.DB.get('students', obj.studentId);
        if (s) { obj.studentName = ((s.lastName||'')+' '+(s.firstName||'')).trim(); obj.className = s.className || ''; obj.classId = s.classId || ''; }
        if (id) { window.DB.update('grades', id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add('grades', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderContent();
      });
    },

    delete(id) {
      window.Utils.confirm('Supprimer cette note ?', () => {
        window.DB.delete('grades', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderContent();
      });
    },

    showBulletin(studentId) {
      const s = window.DB.get('students', studentId);
      if (!s) return;
      const grades = window.DB.list('grades').filter(g => g.studentId === studentId && (!this.trimFilter || g.trimester === this.trimFilter));
      // Groupement par matière
      const bySubj = {};
      grades.forEach(g => { (bySubj[g.subject] = bySubj[g.subject] || []).push(g); });
      let gen = 0, genCoef = 0;
      const rows = Object.keys(bySubj).map(subj => {
        const list = bySubj[subj];
        let pts = 0, totCoef = 0;
        list.forEach(g => {
          const n = Number(g.grade) || 0; const out = Number(g.outOf) || 20; const c = Number(g.coefficient) || 1;
          pts += (n * 20 / out) * c; totCoef += c;
        });
        const moy = totCoef ? pts / totCoef : 0; const coef = list[0].coefficient || 1;
        gen += moy * coef; genCoef += coef;
        return { subj, moy, coef, count: list.length };
      });
      const moyenneGen = genCoef ? gen / genCoef : 0;
      const meta = window.DB.data.meta;

      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid fa-file-lines text-yellow-600 mr-2"></i>Bulletin scolaire</h3>
            <div class="flex gap-2">
              <button id="bull-print" class="btn btn-secondary !text-xs"><i class="fa-solid fa-print"></i>Imprimer</button>
              <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
            </div>
          </div>
          <div id="bull-content" class="border-2 border-dashed border-slate-200 rounded-lg p-4 bg-white text-slate-800">
            <div class="text-center mb-4">
              <div class="font-bold text-lg">${window.Utils.escapeHtml(meta.schoolName || 'École')}</div>
              <div class="text-xs text-slate-600">${window.Utils.escapeHtml(meta.address || '')}</div>
              <div class="text-xs text-slate-600 mt-1">Année scolaire ${window.Utils.escapeHtml(meta.schoolYear || new Date().getFullYear())}</div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-xs mb-4 border-y border-slate-200 py-3">
              <div><span class="text-slate-500">Élève :</span> <strong>${window.Utils.escapeHtml((s.lastName||'')+' '+(s.firstName||''))}</strong></div>
              <div><span class="text-slate-500">Classe :</span> <strong>${window.Utils.escapeHtml(s.className||'-')}</strong></div>
              <div><span class="text-slate-500">Matricule :</span> ${window.Utils.escapeHtml(s.matricule||'-')}</div>
              <div><span class="text-slate-500">Trimestre :</span> ${this.trimFilter || 'Annuel'}</div>
            </div>
            <table class="w-full text-xs">
              <thead><tr class="bg-slate-100"><th class="p-2 text-left">Matière</th><th class="p-2 text-center">Coef.</th><th class="p-2 text-center">Moy/20</th><th class="p-2 text-center">Mention</th></tr></thead>
              <tbody>
                ${rows.length ? rows.map(r => `
                  <tr class="border-b border-slate-100">
                    <td class="p-2">${window.Utils.escapeHtml(r.subj)}</td>
                    <td class="p-2 text-center">${r.coef}</td>
                    <td class="p-2 text-center font-bold ${r.moy >= 10 ? 'text-green-600' : 'text-red-600'}">${r.moy.toFixed(2)}</td>
                    <td class="p-2 text-center text-xs">${this.mention(r.moy)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" class="text-center p-4 text-slate-400">Aucune note</td></tr>'}
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-slate-300 font-bold">
                  <td class="p-2">MOYENNE GÉNÉRALE</td>
                  <td class="p-2 text-center">${genCoef}</td>
                  <td class="p-2 text-center text-lg ${moyenneGen >= 10 ? 'text-green-600' : 'text-red-600'}">${moyenneGen.toFixed(2)}/20</td>
                  <td class="p-2 text-center">${this.mention(moyenneGen)}</td>
                </tr>
              </tfoot>
            </table>
            <div class="mt-6 grid grid-cols-2 gap-4 text-xs text-slate-600">
              <div>Visa du parent :<br><br>____________________</div>
              <div class="text-right">Le Directeur :<br><br>____________________</div>
            </div>
          </div>
        </div>
      `;
      const ov = window.Utils.modal(html, { width: '46rem' });
      ov.querySelector('#bull-print').addEventListener('click', () => {
        const w = window.open('', '_blank');
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Bulletin</title>
          <script src="https://cdn.tailwindcss.com"><\/script>
          <style>body{font-family:Inter,sans-serif;padding:20px}</style></head><body>${ov.querySelector('#bull-content').outerHTML}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
        w.document.close();
      });
    },

    mention(m) {
      if (m >= 16) return 'Très bien';
      if (m >= 14) return 'Bien';
      if (m >= 12) return 'Assez bien';
      if (m >= 10) return 'Passable';
      return 'Insuffisant';
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('notes_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Relevé des notes', r, COLS()); },
    print() { window.Exports.print('Relevé des notes', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('grades', r => ({
        studentName: r.studentName || r.Élève || '',
        subject: r.subject || r.Matière || '',
        trimester: r.trimester || r.Trimestre || 'T1',
        grade: Number(r.grade || r.Note || 0),
        outOf: Number(r.outOf || r.Sur || 20),
        coefficient: Number(r.coefficient || r['Coef.'] || 1),
        evalType: r.evalType || r.Type || 'Devoir',
        date: r.date || r.Date || window.Utils.today()
      }), () => this.renderContent());
    }
  };
})();
