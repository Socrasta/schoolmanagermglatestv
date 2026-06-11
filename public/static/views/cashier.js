// Vue Caisse - suivi détaillé des transactions
(function() {
  window.Views = window.Views || {};

  // Helpers pour clarifier qui est payeur / qui est bénéficiaire selon le type
  // Recette : argent qui entre → un PAYEUR donne, l'école est bénéficiaire (implicite)
  // Dépense : argent qui sort → l'école paye, un BÉNÉFICIAIRE reçoit
  const partyLabel = (r) => r.type === 'income' ? 'Payeur' : 'Bénéficiaire';
  const partyOf = (r) => r.type === 'income' ? (r.payer || r.party || '') : (r.beneficiary || r.party || '');

  const COLS = () => [
    { label: 'Date', value: r => window.Utils.fmtDate(r.date) },
    { label: 'Référence', value: r => r.ref || '' },
    { label: 'Type', value: r => r.type === 'income' ? 'Recette' : 'Dépense' },
    { label: 'Catégorie', value: r => r.category || '' },
    { label: 'Élève', value: r => r.studentName || '' },
    { label: 'Matricule', value: r => r.studentMatricule || '' },
    { label: 'Description', value: r => r.description || '' },
    { label: 'Payeur', value: r => r.type === 'income' ? (r.payer || '') : '' },
    { label: 'Bénéficiaire', value: r => r.type === 'expense' ? (r.beneficiary || '') : '' },
    { label: 'Montant', value: r => window.Utils.fmtMoney(r.amount) },
    { label: 'Statut', value: r => r.status || '' },
    { label: 'Mode', value: r => r.method || '' }
  ];

  window.Views.cashier = {
    filter: '',
    typeFilter: '',
    statusFilter: '',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const all = window.DB.list('cashier');
      const income = all.filter(c => c.type === 'income').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const expense = all.filter(c => c.type === 'expense').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const balance = income - expense;
      const paid = all.filter(c => c.type === 'income' && c.status === 'paid').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const pending = all.filter(c => c.type === 'income' && c.status === 'pending').reduce((s, c) => s + (Number(c.amount)||0), 0);

      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4 sm:p-5 bg-gradient-to-br from-red-600 via-orange-500 to-red-500 border-0 text-white relative overflow-hidden">
            <div class="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10"></div>
            <div class="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p class="text-xs uppercase tracking-wider opacity-90"><i class="fa-solid fa-cash-register mr-1"></i>${t('cashier')}</p>
                <h2 class="section-title text-2xl mt-1">Suivi des transactions</h2>
                <p class="text-xs opacity-90">${all.length} opération(s) enregistrée(s)</p>
              </div>
              <div id="cashier-toolbar"></div>
            </div>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="card p-4"><div class="flex items-center gap-3"><div class="stat-icon bg-green-100"><i class="fa-solid fa-arrow-down text-green-600"></i></div><div class="min-w-0"><div class="text-xs text-slate-500">Recettes</div><div class="font-bold text-base truncate">${window.Utils.fmtMoney(income)}</div></div></div></div>
            <div class="card p-4"><div class="flex items-center gap-3"><div class="stat-icon bg-red-100"><i class="fa-solid fa-arrow-up text-red-600"></i></div><div class="min-w-0"><div class="text-xs text-slate-500">Dépenses</div><div class="font-bold text-base truncate">${window.Utils.fmtMoney(expense)}</div></div></div></div>
            <div class="card p-4"><div class="flex items-center gap-3"><div class="stat-icon ${balance>=0?'bg-blue-100':'bg-red-100'}"><i class="fa-solid fa-wallet ${balance>=0?'text-blue-600':'text-red-600'}"></i></div><div class="min-w-0"><div class="text-xs text-slate-500">Solde</div><div class="font-bold text-base truncate ${balance>=0?'text-blue-600':'text-red-600'}">${window.Utils.fmtMoney(balance)}</div></div></div></div>
            <div class="card p-4"><div class="flex items-center gap-3"><div class="stat-icon bg-orange-100"><i class="fa-solid fa-hourglass-half text-orange-600"></i></div><div class="min-w-0"><div class="text-xs text-slate-500">En attente</div><div class="font-bold text-base truncate text-orange-600">${window.Utils.fmtMoney(pending)}</div></div></div></div>
          </div>

          <div class="card p-4">
            <div class="flex flex-wrap items-center gap-2">
              <div class="relative flex-1 min-w-[200px]">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input id="search-input" class="input pl-9" placeholder="${t('search')}">
              </div>
              <select id="type-filter" class="select max-w-xs">
                <option value="">Tous types</option>
                <option value="income">Recettes</option>
                <option value="expense">Dépenses</option>
              </select>
              <select id="status-filter" class="select max-w-xs">
                <option value="">Tous statuts</option>
                <option value="paid">Payé</option>
                <option value="pending">En attente</option>
                <option value="overdue">En retard</option>
              </select>
            </div>
          </div>

          <div class="card overflow-hidden"><div class="table-wrap"><table class="data-table" id="cash-table"></table></div></div>
        </div>
      `;

      root.querySelector('#cashier-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouvelle transaction',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));
      root.querySelector('#search-input').addEventListener('input', window.Utils.debounce(e => { this.filter = e.target.value.toLowerCase(); this.renderTable(); }, 200));
      root.querySelector('#type-filter').addEventListener('change', e => { this.typeFilter = e.target.value; this.renderTable(); });
      root.querySelector('#status-filter').addEventListener('change', e => { this.statusFilter = e.target.value; this.renderTable(); });
      this.renderTable();
    },

    filtered() {
      const q = (this.filter || '').toLowerCase();
      return window.DB.list('cashier').filter(r => {
        if (this.typeFilter && r.type !== this.typeFilter) return false;
        if (this.statusFilter && r.status !== this.statusFilter) return false;
        if (!q) return true;
        const haystack = (r.description||'')+' '+(r.payer||'')+' '+(r.beneficiary||'')+' '+(r.party||'')+' '+(r.ref||'')+' '+(r.category||'')+' '+(r.studentName||'')+' '+(r.studentMatricule||'');
        return haystack.toLowerCase().includes(q);
      }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    },

    renderTable() {
      const rows = this.filtered();
      const tbl = document.getElementById('cash-table');
      if (!tbl) return;
      if (!rows.length) { tbl.innerHTML = `<tbody><tr><td colspan="10" class="text-center text-slate-400 py-12"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucune transaction</td></tr></tbody>`; return; }
      tbl.innerHTML = `
        <thead><tr><th>Date</th><th>Référence</th><th>Type</th><th>Catégorie</th><th>Élève</th><th>Description</th><th>Payeur / Bénéficiaire</th><th>Montant</th><th>Statut</th><th class="text-right">Actions</th></tr></thead>
        <tbody>
          ${rows.map(r => {
            const isIncome = r.type === 'income';
            const party = partyOf(r);
            const partyIcon = isIncome ? 'fa-hand-holding-dollar text-green-600' : 'fa-hand-holding text-red-600';
            const partyTag = isIncome ? 'Payeur' : 'Bénéficiaire';
            return `
            <tr>
              <td class="text-xs">${window.Utils.fmtDate(r.date)}</td>
              <td class="font-mono text-xs">${window.Utils.escapeHtml(r.ref||'-')}</td>
              <td><span class="badge ${isIncome?'badge-green':'badge-red'}"><i class="fa-solid ${isIncome?'fa-arrow-down':'fa-arrow-up'}"></i>${isIncome?'Recette':'Dépense'}</span></td>
              <td class="text-xs">${window.Utils.escapeHtml(r.category||'-')}</td>
              <td class="text-xs">
                ${r.studentName ? `<div class="font-semibold text-slate-700">${window.Utils.escapeHtml(r.studentName)}</div>` : '<span class="text-slate-400">—</span>'}
                ${r.studentMatricule ? `<div class="font-mono text-[10px] text-slate-500">${window.Utils.escapeHtml(r.studentMatricule)}</div>` : ''}
              </td>
              <td>${window.Utils.escapeHtml(r.description||'-')}</td>
              <td class="text-xs">
                ${party ? `<div class="flex items-center gap-1"><i class="fa-solid ${partyIcon}"></i><span>${window.Utils.escapeHtml(party)}</span></div><div class="text-[10px] text-slate-400 uppercase">${partyTag}</div>` : '<span class="text-slate-400">—</span>'}
              </td>
              <td class="font-bold ${isIncome?'text-green-600':'text-red-600'}">${isIncome?'+':'-'}${window.Utils.fmtMoney(r.amount)}</td>
              <td><span class="badge ${this.statusBadge(r.status)}">${this.statusLabel(r.status)}</span></td>
              <td class="text-right">
                <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
              </td>
            </tr>
          `;}).join('')}
        </tbody>`;
      tbl.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      tbl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    statusBadge(s) { return { paid: 'badge-green', pending: 'badge-orange', overdue: 'badge-red' }[s] || 'badge-gray'; },
    statusLabel(s) { return { paid: 'Payé', pending: 'En attente', overdue: 'En retard' }[s] || (s || 'Payé'); },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('cashier', id) : { type: 'income', status: 'paid', date: window.Utils.today() };
      const students = window.DB.list('students');
      const teachers = window.DB.list('teachers').map(x => ({
        name: ((x.firstName||'')+' '+(x.lastName||'')).trim(),
        meta: 'Enseignant' + (x.matricule ? ' · ' + x.matricule : '')
      }));
      const employees = window.DB.list('hr_employees').map(x => ({
        name: ((x.firstName||'')+' '+(x.lastName||'')).trim(),
        meta: (x.poste || 'Employé') + (x.matricule ? ' · ' + x.matricule : '')
      }));
      const staffOptions = [...teachers, ...employees].filter(x => x.name);
      const isIncome = r.type !== 'expense';
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-red-600 mr-2"></i>${id?'Modifier transaction':'Nouvelle transaction'}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="c-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="label">Type *</label>
              <div class="grid grid-cols-2 gap-2">
                <label class="cursor-pointer rounded-xl border-2 ${r.type==='income'?'border-green-500 bg-green-50':'border-slate-200'} p-3 text-center" data-type="income">
                  <input type="radio" name="type" value="income" class="hidden" ${r.type==='income'?'checked':''}>
                  <i class="fa-solid fa-arrow-down text-green-600 text-xl block mb-1"></i>
                  <span class="text-sm font-semibold">Recette</span>
                </label>
                <label class="cursor-pointer rounded-xl border-2 ${r.type==='expense'?'border-red-500 bg-red-50':'border-slate-200'} p-3 text-center" data-type="expense">
                  <input type="radio" name="type" value="expense" class="hidden" ${r.type==='expense'?'checked':''}>
                  <i class="fa-solid fa-arrow-up text-red-600 text-xl block mb-1"></i>
                  <span class="text-sm font-semibold">Dépense</span>
                </label>
              </div>
            </div>
            <div><label class="label">Date *</label><input type="date" name="date" required class="input" value="${r.date||window.Utils.today()}"></div>
            <div><label class="label">Référence</label><input name="ref" class="input" value="${window.Utils.escapeHtml(r.ref||'')}" placeholder="REC-001"></div>
            <div>
              <label class="label">Catégorie</label>
              <select name="category" class="select">
                <option ${r.category==='Frais de scolarité'?'selected':''}>Frais de scolarité</option>
                <option ${r.category==='Inscription'?'selected':''}>Inscription</option>
                <option ${r.category==='Examen'?'selected':''}>Examen</option>
                <option ${r.category==='Uniforme'?'selected':''}>Uniforme</option>
                <option ${r.category==='Cantine'?'selected':''}>Cantine</option>
                <option ${r.category==='Transport'?'selected':''}>Transport</option>
                <option ${r.category==='Salaire'?'selected':''}>Salaire</option>
                <option ${r.category==='Fournitures'?'selected':''}>Fournitures</option>
                <option ${r.category==='Maintenance'?'selected':''}>Maintenance</option>
                <option ${r.category==='Loyer'?'selected':''}>Loyer</option>
                <option ${r.category==='Électricité'?'selected':''}>Électricité</option>
                <option ${r.category==='Autre'?'selected':''}>Autre</option>
              </select>
            </div>
            <div><label class="label">Montant (${window.DB.settings.currency}) *</label><input type="number" step="0.01" name="amount" required class="input" value="${r.amount||''}"></div>

            <!-- Section Élève concerné -->
            <div class="sm:col-span-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-3">
              <div class="flex items-center justify-between mb-2">
                <label class="label !mb-0"><i class="fa-solid fa-user-graduate text-blue-600 mr-1"></i>Élève concerné (optionnel)</label>
                <button type="button" id="c-clear-student" class="text-[11px] text-slate-500 hover:text-red-600"><i class="fa-solid fa-eraser"></i> Effacer</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label class="text-[11px] text-slate-500">Sélectionner un élève</label>
                  <select id="c-student-select" class="select">
                    <option value="">— Aucun —</option>
                    ${students.map(s => {
                      const lbl = ((s.lastName||'')+' '+(s.firstName||'')).trim() + (s.className ? ' — ' + s.className : '');
                      return `<option value="${s.id}" ${r.studentId===s.id?'selected':''} data-matricule="${window.Utils.escapeHtml(s.matricule||'')}" data-name="${window.Utils.escapeHtml(((s.lastName||'')+' '+(s.firstName||'')).trim())}">${window.Utils.escapeHtml(lbl)}</option>`;
                    }).join('')}
                  </select>
                </div>
                <div>
                  <label class="text-[11px] text-slate-500">Matricule élève</label>
                  <input id="c-student-matricule" name="studentMatricule" class="input" placeholder="EL000123" value="${window.Utils.escapeHtml(r.studentMatricule||'')}">
                </div>
              </div>
              <input type="hidden" name="studentId" id="c-student-id" value="${window.Utils.escapeHtml(r.studentId||'')}">
              <input type="hidden" name="studentName" id="c-student-name" value="${window.Utils.escapeHtml(r.studentName||'')}">
              <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-circle-info"></i> Sélectionnez un élève pour pré-remplir automatiquement le matricule (et le payeur si recette).</p>
            </div>

            <div class="sm:col-span-2"><label class="label">Description</label><input name="description" class="input" value="${window.Utils.escapeHtml(r.description||'')}"></div>

            <!-- Payeur (recette) -->
            <div class="sm:col-span-2" id="c-payer-block">
              <label class="label"><i class="fa-solid fa-hand-holding-dollar text-green-600 mr-1"></i>Payeur (qui verse l'argent) *</label>
              <input list="c-payer-list" name="payer" id="c-payer" class="input" placeholder="Ex: parent de l'élève, organisme, donateur..." value="${window.Utils.escapeHtml(r.payer || (r.type==='income'?r.party:'') || '')}">
              <datalist id="c-payer-list">
                ${students.map(s => `<option value="Parent de ${window.Utils.escapeHtml(((s.lastName||'')+' '+(s.firstName||'')).trim())}"></option>`).join('')}
              </datalist>
              <p class="text-[11px] text-slate-500 mt-1">Personne ou entité qui paye (parent, donateur, État…).</p>
            </div>

            <!-- Bénéficiaire (dépense) -->
            <div class="sm:col-span-2" id="c-bene-block">
              <label class="label"><i class="fa-solid fa-hand-holding text-red-600 mr-1"></i>Bénéficiaire (qui reçoit l'argent) *</label>
              <input list="c-bene-list" name="beneficiary" id="c-bene" class="input" placeholder="Ex: fournisseur, enseignant, prestataire..." value="${window.Utils.escapeHtml(r.beneficiary || (r.type==='expense'?r.party:'') || '')}">
              <datalist id="c-bene-list">
                ${staffOptions.map(p => `<option value="${window.Utils.escapeHtml(p.name)}">${window.Utils.escapeHtml(p.meta)}</option>`).join('')}
              </datalist>
              <p class="text-[11px] text-slate-500 mt-1">Personne ou entité qui reçoit (fournisseur, employé, prestataire…).</p>
            </div>
            <div>
              <label class="label">Mode de paiement</label>
              <select name="method" class="select">
                ${['Espèces','Chèque','Virement','Mobile Money','MVola','Orange Money','Airtel Money'].map(x=>`<option ${r.method===x?'selected':''}>${x}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="label">Statut</label>
              <select name="status" class="select">
                <option value="paid" ${r.status==='paid'?'selected':''}>Payé</option>
                <option value="pending" ${r.status==='pending'?'selected':''}>En attente</option>
                <option value="overdue" ${r.status==='overdue'?'selected':''}>En retard</option>
              </select>
            </div>
            <div><label class="label">Échéance</label><input type="date" name="dueDate" class="input" value="${r.dueDate||''}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);

      const payerBlock = ov.querySelector('#c-payer-block');
      const beneBlock = ov.querySelector('#c-bene-block');
      const payerInput = ov.querySelector('#c-payer');
      const beneInput = ov.querySelector('#c-bene');

      // Affiche/masque les blocs payeur ↔ bénéficiaire selon le type
      const toggleParty = (type) => {
        if (type === 'income') {
          payerBlock.classList.remove('hidden');
          beneBlock.classList.add('hidden');
          payerInput.setAttribute('required', 'required');
          beneInput.removeAttribute('required');
        } else {
          payerBlock.classList.add('hidden');
          beneBlock.classList.remove('hidden');
          beneInput.setAttribute('required', 'required');
          payerInput.removeAttribute('required');
        }
      };
      toggleParty(isIncome ? 'income' : 'expense');

      ov.querySelectorAll('[data-type]').forEach(l => l.addEventListener('click', () => {
        const v = l.dataset.type;
        ov.querySelectorAll('[data-type]').forEach(x => {
          x.classList.remove('border-green-500','bg-green-50','border-red-500','bg-red-50');
          x.classList.add('border-slate-200');
        });
        if (v === 'income') l.classList.add('border-green-500','bg-green-50');
        else l.classList.add('border-red-500','bg-red-50');
        l.classList.remove('border-slate-200');
        l.querySelector('input').checked = true;
        toggleParty(v);
      }));

      // Synchronisation Élève → matricule + nom + suggestion payeur
      const studentSel = ov.querySelector('#c-student-select');
      const studentIdHid = ov.querySelector('#c-student-id');
      const studentNameHid = ov.querySelector('#c-student-name');
      const matrInput = ov.querySelector('#c-student-matricule');
      studentSel.addEventListener('change', () => {
        const opt = studentSel.selectedOptions[0];
        const matr = opt ? (opt.dataset.matricule || '') : '';
        const name = opt ? (opt.dataset.name || '') : '';
        const sid = studentSel.value;
        studentIdHid.value = sid;
        studentNameHid.value = name;
        matrInput.value = matr;
        // Si recette et payeur vide, pré-remplir avec "Parent de NOM"
        const currentType = ov.querySelector('input[name="type"]:checked')?.value || 'income';
        if (currentType === 'income' && name && !payerInput.value.trim()) {
          payerInput.value = 'Parent de ' + name;
        }
      });
      ov.querySelector('#c-clear-student').addEventListener('click', () => {
        studentSel.value = '';
        studentIdHid.value = '';
        studentNameHid.value = '';
        matrInput.value = '';
      });

      ov.querySelector('#c-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        obj.amount = window.Utils.parseMoney(obj.amount);

        // Nettoyer payeur/bénéficiaire selon le type et garder 'party' pour rétrocompatibilité
        if (obj.type === 'income') {
          obj.beneficiary = '';
          obj.party = obj.payer || '';
          if (!obj.payer || !obj.payer.trim()) {
            window.Utils.toast('Veuillez renseigner le payeur', 'warning'); return;
          }
        } else {
          obj.payer = '';
          obj.party = obj.beneficiary || '';
          if (!obj.beneficiary || !obj.beneficiary.trim()) {
            window.Utils.toast('Veuillez renseigner le bénéficiaire', 'warning'); return;
          }
        }

        if (id) { window.DB.update('cashier', id, obj); window.Utils.toast(t('updated')); }
        else { if (!obj.ref) obj.ref = (obj.type === 'income' ? 'REC' : 'DEP') + '-' + Date.now().toString().slice(-6); window.DB.add('cashier', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.render(document.getElementById('view-container').firstElementChild);
      });
    },

    delete(id) {
      const r = window.DB.get('cashier', id);
      if (!r) return;
      window.Utils.confirm('Supprimer la transaction "' + (r.description || r.ref) + '" ?', () => {
        window.DB.delete('cashier', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.render(document.getElementById('view-container').firstElementChild);
      });
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('caisse_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Journal de caisse', r, COLS()); },
    print() { window.Exports.print('Journal de caisse', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('cashier', r => {
        const type = (r.type || r.Type || 'income') === 'Recette' ? 'income' : (r.type === 'expense' || r.Type === 'Dépense' ? 'expense' : (r.type || 'income'));
        const payer = r.payer || r.Payeur || (type === 'income' ? (r.party || r.Bénéficiaire || '') : '');
        const beneficiary = r.beneficiary || r.Bénéficiaire || (type === 'expense' ? (r.party || '') : '');
        return {
          date: r.date || r.Date || window.Utils.today(),
          ref: r.ref || r.Référence || '',
          type,
          category: r.category || r.Catégorie || 'Autre',
          description: r.description || r.Description || '',
          studentName: r.studentName || r['Élève'] || '',
          studentMatricule: r.studentMatricule || r['Matricule'] || '',
          payer,
          beneficiary,
          party: type === 'income' ? payer : beneficiary,
          amount: window.Utils.parseMoney(r.amount || r.Montant || 0),
          status: r.status || 'paid',
          method: r.method || r.Mode || 'Espèces'
        };
      }, () => this.renderTable());
    }
  };
})();
