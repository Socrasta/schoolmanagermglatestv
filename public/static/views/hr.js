// Vue Ressources Humaines - employés (incl. enseignants synchronisés), tâches, horaires, performances
// - Le module "Activités" a été retiré.
// - Le poste est désormais en saisie libre.
// - Les enseignants (collection 'teachers') sont automatiquement reflétés en lecture seule
//   dans la liste des employés (avec poste = "Enseignant").
// - Les horaires des enseignants saisis dans Emploi du temps sont reflétés en lecture seule
//   dans l'onglet "Horaires".
(function() {
  window.Views = window.Views || {};

  const STATUTS = ['CDI', 'CDD', 'Stagiaire', 'Vacataire', 'Bénévole', 'Fonctionnaire (FRAM)', 'Fonctionnaire (État)'];

  // === Synchronisation Enseignants → Employés (vue unifiée, lecture seule pour les enseignants) ===
  function teachersAsEmployees() {
    return window.DB.list('teachers').map(t => ({
      id: 'teacher::' + t.id,
      _source: 'teacher',
      _refId: t.id,
      matricule: t.matricule || '',
      lastName: t.lastName || '',
      firstName: t.firstName || '',
      gender: t.gender || '',
      poste: 'Enseignant',
      groupe: 'Pédagogie',
      phone: t.phone || '',
      email: t.email || '',
      cin: t.cin || '',
      birthDate: t.birthDate || '',
      address: t.address || '',
      contract: t.contract || '',
      hireDate: t.hireDate || '',
      salary: t.salary || 0,
      status: t.status || 'Actif',
      notes: 'Synchronisé depuis la section Enseignants — modification via "Enseignants".',
      subjects: t.subjects || [],
    }));
  }

  function allEmployees() {
    // Employés non-enseignants + enseignants (synchronisés)
    const nonTeachers = window.DB.list('hr_employees').map(e => ({ ...e, _source: 'hr' }));
    return [...teachersAsEmployees(), ...nonTeachers];
  }

  // === Synchronisation Emploi du temps → Horaires ===
  function timetableAsSchedules() {
    return window.DB.list('timetable')
      .filter(r => (r.teacher || '').trim())
      .map(r => ({
        id: 'tt::' + r.id,
        _source: 'timetable',
        _refId: r.id,
        staff: r.teacher,
        role: 'Enseignant',
        day: r.day || '',
        start: r.start || '',
        end: r.end || '',
        location: (r.room ? 'Salle ' + r.room : '') + (r.className ? ' — ' + r.className : ''),
        subject: r.subject || '',
        className: r.className || '',
      }));
  }

  function allSchedules() {
    const manual = window.DB.list('hr_schedules').map(s => ({ ...s, _source: 'hr' }));
    return [...timetableAsSchedules(), ...manual];
  }

  window.Views.hr = {
    tab: 'employees',

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      root.innerHTML = `
        <div class="space-y-4">
          <div class="card p-4 sm:p-5 bg-gradient-to-br from-orange-500 via-orange-400 to-red-500 border-0 text-white relative overflow-hidden">
            <div class="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10"></div>
            <div class="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p class="text-xs uppercase tracking-wider opacity-90"><i class="fa-solid fa-users-gear mr-1"></i>${t('hr')}</p>
                <h2 class="section-title text-2xl mt-1">Gestion du personnel scolaire</h2>
                <p class="text-xs opacity-90">Employés (enseignants inclus), tâches, horaires et performances</p>
              </div>
              <div id="hr-toolbar"></div>
            </div>
          </div>

          <div class="card p-2">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1">
              <button data-htab="employees" class="htab-btn px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1"><i class="fa-solid fa-id-badge"></i>Employés</button>
              <button data-htab="tasks" class="htab-btn px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1"><i class="fa-solid fa-list-check"></i>Tâches</button>
              <button data-htab="schedules" class="htab-btn px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1"><i class="fa-solid fa-clock"></i>Horaires</button>
              <button data-htab="performances" class="htab-btn px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1"><i class="fa-solid fa-chart-line"></i>Performances</button>
            </div>
          </div>

          <div id="hr-content"></div>
        </div>
      `;
      root.querySelectorAll('[data-htab]').forEach(b => b.addEventListener('click', () => { this.tab = b.dataset.htab; this.updateTabs(); this.renderToolbar(); this.renderContent(); }));
      this.updateTabs();
      this.renderToolbar();
      this.renderContent();
    },

    updateTabs() {
      document.querySelectorAll('[data-htab]').forEach(b => {
        const active = b.dataset.htab === this.tab;
        b.style.background = active ? 'var(--accent)' : 'transparent';
        b.style.color = active ? '#fff' : '#475569';
      });
    },

    renderToolbar() {
      const tb = document.getElementById('hr-toolbar');
      if (!tb) return;
      tb.innerHTML = '';
      const labels = {
        employees: 'Nouvel employé',
        tasks: 'Nouvelle tâche',
        schedules: 'Nouvel horaire',
        performances: 'Nouvelle éval.'
      };
      tb.appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: labels[this.tab],
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));
    },

    coll() { return 'hr_' + this.tab; },

    cols() {
      if (this.tab === 'employees') return [
        { label: 'Matricule', value: r => r.matricule || '' },
        { label: 'Nom', value: r => r.lastName || '' },
        { label: 'Prénom', value: r => r.firstName || '' },
        { label: 'Sexe', value: r => r.gender || '' },
        { label: 'Poste', value: r => r.poste || '' },
        { label: 'Téléphone', value: r => r.phone || '' },
        { label: 'Email', value: r => r.email || '' },
        { label: 'Statut contrat', value: r => r.contract || '' },
        { label: 'Salaire', value: r => r.salary ? window.Utils.fmtMoney(r.salary) : '' },
        { label: 'État', value: r => r.status || 'Actif' },
        { label: 'Source', value: r => r._source === 'teacher' ? 'Enseignants' : 'RH' }
      ];
      if (this.tab === 'tasks') return [
        { label: 'Titre', value: r => r.title || '' },
        { label: 'Assigné à', value: r => r.assignee || '' },
        { label: 'Priorité', value: r => r.priority || '' },
        { label: 'Échéance', value: r => window.Utils.fmtDate(r.dueDate) },
        { label: 'Statut', value: r => r.status || '' }
      ];
      if (this.tab === 'schedules') return [
        { label: 'Personnel', value: r => r.staff || '' },
        { label: 'Jour', value: r => r.day || '' },
        { label: 'Début', value: r => r.start || '' },
        { label: 'Fin', value: r => r.end || '' },
        { label: 'Fonction', value: r => r.role || '' },
        { label: 'Détail', value: r => r.subject ? (r.subject + (r.className ? ' (' + r.className + ')' : '')) : (r.location || '') },
        { label: 'Source', value: r => r._source === 'timetable' ? 'Emploi du temps' : 'RH' }
      ];
      return [
        { label: 'Personnel', value: r => r.staff || '' },
        { label: 'Période', value: r => r.period || '' },
        { label: 'Score', value: r => (r.score != null ? r.score + '/100' : '') },
        { label: 'Commentaire', value: r => r.comment || '' }
      ];
    },

    list() {
      if (this.tab === 'employees') return allEmployees();
      if (this.tab === 'schedules') return allSchedules();
      return window.DB.list(this.coll());
    },

    // === Liste des personnes assignables (enseignants + employés non-enseignants) ===
    allStaff() {
      const teachers = window.DB.list('teachers').map(x => ({
        name: ((x.firstName||'')+' '+(x.lastName||'')).trim(),
        role: 'Enseignant'
      }));
      const employees = window.DB.list('hr_employees').map(x => ({
        name: ((x.firstName||'')+' '+(x.lastName||'')).trim(),
        role: x.poste || 'Employé'
      }));
      return [...teachers, ...employees].filter(x => x.name);
    },

    renderContent() {
      const c = document.getElementById('hr-content');
      const rows = this.list();
      if (!rows.length) { c.innerHTML = `<div class="card p-12 text-center text-slate-400"><i class="fa-solid fa-inbox text-3xl mb-2 block opacity-50"></i>Aucune donnée</div>`; return; }

      if (this.tab === 'employees') {
        // Vue carte employés (avec badge "Synchronisé" pour les enseignants)
        c.innerHTML = `
          <div class="card p-3 mb-3 bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-start gap-2">
            <i class="fa-solid fa-circle-info mt-0.5"></i>
            <div>Les <strong>enseignants</strong> sont synchronisés automatiquement depuis la section <em>Enseignants</em>. Pour les modifier, rendez-vous dans cette section. Les autres employés sont gérés ici.</div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${rows.map(r => {
          const isTeacher = r._source === 'teacher';
          const color = isTeacher ? '#7c3aed' : '#f97316';
          const icon = isTeacher ? 'fa-chalkboard-user' : 'fa-user';
          return `
          <div class="card p-4 card-hover">
            <div class="flex items-start gap-3 mb-3">
              <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg flex-shrink-0" style="background:${color}">
                <i class="fa-solid ${icon}"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="font-bold text-slate-800 text-sm truncate">${window.Utils.escapeHtml((r.lastName||'')+' '+(r.firstName||''))}</div>
                <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(r.poste||'-')}</div>
                ${isTeacher && Array.isArray(r.subjects) && r.subjects.length ? `<div class="text-[10px] text-purple-600 truncate mt-0.5">${window.Utils.escapeHtml(r.subjects.slice(0,3).join(', '))}</div>` : ''}
              </div>
              <div class="flex flex-col items-end gap-1">
                <span class="badge ${r.status==='Inactif'?'badge-red':'badge-green'}">${r.status||'Actif'}</span>
                ${isTeacher ? `<span class="badge badge-purple" title="Synchronisé depuis Enseignants"><i class="fa-solid fa-link"></i> Sync</span>` : ''}
              </div>
            </div>
            <div class="space-y-1 text-xs">
              ${r.matricule ? `<div class="text-slate-500"><i class="fa-solid fa-hashtag w-4"></i> ${window.Utils.escapeHtml(r.matricule)}</div>` : ''}
              ${r.phone ? `<div class="text-slate-600"><i class="fa-solid fa-phone w-4"></i> ${window.Utils.escapeHtml(r.phone)}</div>` : ''}
              ${r.email ? `<div class="text-slate-600 truncate"><i class="fa-solid fa-envelope w-4"></i> ${window.Utils.escapeHtml(r.email)}</div>` : ''}
              ${r.contract ? `<div class="text-slate-500"><i class="fa-solid fa-file-contract w-4"></i> ${window.Utils.escapeHtml(r.contract)}</div>` : ''}
              ${r.salary ? `<div class="text-emerald-700 font-semibold"><i class="fa-solid fa-money-bill-wave w-4"></i> ${window.Utils.fmtMoney(r.salary)}</div>` : ''}
            </div>
            <div class="mt-3 flex gap-1 justify-end">
              ${isTeacher
                ? `<button data-goto-teacher="${r._refId}" class="btn btn-secondary !py-1 !px-2 !text-xs" title="Modifier dans la section Enseignants"><i class="fa-solid fa-arrow-up-right-from-square text-purple-600"></i></button>`
                : `<button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                   <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>`
              }
            </div>
          </div>
          `;
        }).join('')}</div>`;
      } else if (this.tab === 'tasks') {
        c.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${rows.map(r => `
          <div class="card p-4 card-hover">
            <div class="flex items-start justify-between gap-2 mb-2">
              <div class="min-w-0">
                <div class="font-bold text-slate-800 text-sm truncate">${window.Utils.escapeHtml(r.title||'-')}</div>
                <div class="text-xs text-slate-500 truncate">${window.Utils.escapeHtml(r.assignee||'-')}</div>
              </div>
              <span class="badge ${this.priorBadge(r.priority)}">${r.priority||'Normal'}</span>
            </div>
            <p class="text-xs text-slate-600 line-clamp-2 mb-3">${window.Utils.escapeHtml(r.description||'')}</p>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500"><i class="fa-solid fa-calendar mr-1"></i>${window.Utils.fmtDate(r.dueDate)}</span>
              <span class="badge ${this.statusBadge(r.status)}">${r.status||'En cours'}</span>
            </div>
            <div class="mt-3 flex gap-1 justify-end">
              <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
              <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
            </div>
          </div>
        `).join('')}</div>`;
      } else if (this.tab === 'schedules') {
        const cols = this.cols();
        c.innerHTML = `
          <div class="card p-3 mb-3 bg-teal-50 border border-teal-200 text-xs text-teal-800 flex items-start gap-2">
            <i class="fa-solid fa-circle-info mt-0.5"></i>
            <div>Les horaires des enseignants saisis dans <em>Emploi du temps</em> apparaissent ici automatiquement. Pour les modifier, rendez-vous dans la section Emploi du temps.</div>
          </div>
          <div class="card overflow-hidden"><div class="table-wrap"><table class="data-table">
            <thead><tr>${cols.map(co => `<th>${co.label}</th>`).join('')}<th class="text-right">Actions</th></tr></thead>
            <tbody>${rows.map(r => `<tr>${cols.map(co => `<td>${window.Utils.escapeHtml(String(co.value(r) ?? ''))}</td>`).join('')}
              <td class="text-right">
                ${r._source === 'timetable'
                  ? `<button data-goto-tt="${r._refId}" class="btn btn-secondary !py-1 !px-2 !text-xs" title="Voir dans Emploi du temps"><i class="fa-solid fa-arrow-up-right-from-square text-teal-600"></i></button>`
                  : `<button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                     <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>`
                }
              </td></tr>`).join('')}
            </tbody></table></div></div>
        `;
      } else {
        const cols = this.cols();
        c.innerHTML = `
          <div class="card overflow-hidden"><div class="table-wrap"><table class="data-table">
            <thead><tr>${cols.map(co => `<th>${co.label}</th>`).join('')}<th class="text-right">Actions</th></tr></thead>
            <tbody>${rows.map(r => `<tr>${cols.map(co => `<td>${window.Utils.escapeHtml(String(co.value(r) ?? ''))}</td>`).join('')}
              <td class="text-right">
                <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
              </td></tr>`).join('')}
            </tbody></table></div></div>
        `;
      }
      c.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      c.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
      c.querySelectorAll('[data-goto-teacher]').forEach(b => b.addEventListener('click', () => {
        window.Utils.toast('Rendez-vous dans la section Enseignants pour modifier.', 'info');
        if (window.App && typeof window.App.navigate === 'function') window.App.navigate('teachers');
      }));
      c.querySelectorAll('[data-goto-tt]').forEach(b => b.addEventListener('click', () => {
        window.Utils.toast('Rendez-vous dans Emploi du temps pour modifier.', 'info');
        if (window.App && typeof window.App.navigate === 'function') window.App.navigate('timetable');
      }));
    },

    priorBadge(p) { return { 'Haute': 'badge-red', 'Normale': 'badge-blue', 'Basse': 'badge-gray' }[p] || 'badge-gray'; },
    statusBadge(s) { return { 'Terminée': 'badge-green', 'En cours': 'badge-orange', 'À faire': 'badge-blue', 'En retard': 'badge-red' }[s] || 'badge-gray'; },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      // Empêcher l'édition d'un enseignant synchronisé / d'un horaire synchronisé
      if (id && typeof id === 'string' && (id.startsWith('teacher::') || id.startsWith('tt::'))) {
        window.Utils.toast('Cet élément est synchronisé. Modifiez-le dans sa section d\'origine.', 'warning');
        return;
      }
      const r = id ? window.DB.get(this.coll(), id) : {};
      const staffOptions = this.allStaff().map(x => x.name);

      let formHtml = '';
      let title = '';

      if (this.tab === 'employees') {
        title = id ? 'Modifier employé' : 'Nouvel employé';
        formHtml = `
          <div><label class="label">Matricule</label><input name="matricule" class="input" placeholder="auto" value="${window.Utils.escapeHtml(r.matricule||'')}"></div>
          <div><label class="label">Sexe</label><select name="gender" class="select"><option value="M" ${r.gender==='M'?'selected':''}>Masculin</option><option value="F" ${r.gender==='F'?'selected':''}>Féminin</option></select></div>
          <div><label class="label">Nom *</label><input name="lastName" required class="input" value="${window.Utils.escapeHtml(r.lastName||'')}"></div>
          <div><label class="label">Prénom *</label><input name="firstName" required class="input" value="${window.Utils.escapeHtml(r.firstName||'')}"></div>

          <div class="sm:col-span-2">
            <label class="label"><i class="fa-solid fa-user-tag text-orange-600 mr-1"></i>Poste / Fonction *</label>
            <input name="poste" required class="input" placeholder="ex: Comptable, Surveillant général, Bibliothécaire..." value="${window.Utils.escapeHtml(r.poste||'')}">
            <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-circle-info"></i> Saisie libre. Indiquez le poste tel qu'il figure dans votre établissement.</p>
          </div>

          <div><label class="label">Téléphone</label><input name="phone" class="input" placeholder="+261 ..." value="${window.Utils.escapeHtml(r.phone||'')}"></div>
          <div><label class="label">Email</label><input type="email" name="email" class="input" value="${window.Utils.escapeHtml(r.email||'')}"></div>
          <div><label class="label">CIN / N° Identité</label><input name="cin" class="input" value="${window.Utils.escapeHtml(r.cin||'')}"></div>
          <div><label class="label">Date de naissance</label><input type="date" name="birthDate" class="input" value="${r.birthDate||''}"></div>
          <div class="sm:col-span-2"><label class="label">Adresse</label><input name="address" class="input" value="${window.Utils.escapeHtml(r.address||'')}"></div>

          <div><label class="label">Type de contrat</label>
            <select name="contract" class="select">
              <option value="">—</option>
              ${STATUTS.map(s => `<option ${r.contract===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </div>
          <div><label class="label">Date d'embauche</label><input type="date" name="hireDate" class="input" value="${r.hireDate||window.Utils.today()}"></div>
          <div><label class="label">Salaire mensuel (${window.DB.settings.currency})</label><input type="number" min="0" step="100" name="salary" class="input" value="${r.salary||''}"></div>
          <div><label class="label">État</label>
            <select name="status" class="select">
              <option value="Actif" ${r.status!=='Inactif'&&r.status!=='Congé'?'selected':''}>Actif</option>
              <option value="Inactif" ${r.status==='Inactif'?'selected':''}>Inactif</option>
              <option value="Congé" ${r.status==='Congé'?'selected':''}>Congé</option>
            </select>
          </div>
          <div class="sm:col-span-2"><label class="label">Notes</label><textarea name="notes" rows="2" class="textarea">${window.Utils.escapeHtml(r.notes||'')}</textarea></div>
        `;
      } else if (this.tab === 'tasks') {
        title = id ? 'Modifier tâche' : 'Nouvelle tâche';
        formHtml = `
          <div class="sm:col-span-2"><label class="label">Titre *</label><input name="title" required class="input" value="${window.Utils.escapeHtml(r.title||'')}"></div>
          <div><label class="label">Assigné à</label><select name="assignee" class="select"><option value="">—</option>${staffOptions.map(n=>`<option ${r.assignee===n?'selected':''}>${window.Utils.escapeHtml(n)}</option>`).join('')}</select></div>
          <div><label class="label">Priorité</label><select name="priority" class="select">${['Basse','Normale','Haute'].map(x=>`<option ${r.priority===x?'selected':''}>${x}</option>`).join('')}</select></div>
          <div><label class="label">Échéance</label><input type="date" name="dueDate" class="input" value="${r.dueDate||''}"></div>
          <div><label class="label">Statut</label><select name="status" class="select">${['À faire','En cours','Terminée','En retard'].map(x=>`<option ${r.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
          <div class="sm:col-span-2"><label class="label">Description</label><textarea name="description" class="textarea" rows="3">${window.Utils.escapeHtml(r.description||'')}</textarea></div>
        `;
      } else if (this.tab === 'schedules') {
        title = id ? 'Modifier horaire' : 'Nouvel horaire';
        formHtml = `
          <div class="sm:col-span-2 text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-2"><i class="fa-solid fa-triangle-exclamation text-amber-600 mr-1"></i>Pour les enseignants, utilisez la section <strong>Emploi du temps</strong> — les créneaux y apparaîtront ici automatiquement.</div>
          <div><label class="label">Personnel *</label><select name="staff" required class="select"><option value="">—</option>${staffOptions.map(n=>`<option ${r.staff===n?'selected':''}>${window.Utils.escapeHtml(n)}</option>`).join('')}</select></div>
          <div><label class="label">Fonction</label><input name="role" class="input" value="${window.Utils.escapeHtml(r.role||'')}"></div>
          <div><label class="label">Jour *</label><select name="day" required class="select">${['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].map(x=>`<option ${r.day===x?'selected':''}>${x}</option>`).join('')}</select></div>
          <div><label class="label">Lieu</label><input name="location" class="input" value="${window.Utils.escapeHtml(r.location||'')}"></div>
          <div><label class="label">Heure début</label><input type="time" name="start" class="input" value="${r.start||'08:00'}"></div>
          <div><label class="label">Heure fin</label><input type="time" name="end" class="input" value="${r.end||'17:00'}"></div>
        `;
      } else {
        title = id ? 'Modifier évaluation' : 'Nouvelle évaluation';
        formHtml = `
          <div><label class="label">Personnel *</label><select name="staff" required class="select"><option value="">—</option>${staffOptions.map(n=>`<option ${r.staff===n?'selected':''}>${window.Utils.escapeHtml(n)}</option>`).join('')}</select></div>
          <div><label class="label">Période</label><input name="period" class="input" placeholder="2025-T1" value="${window.Utils.escapeHtml(r.period||'')}"></div>
          <div><label class="label">Score (/100)</label><input type="number" name="score" min="0" max="100" class="input" value="${r.score||''}"></div>
          <div><label class="label">Évaluateur</label><input name="evaluator" class="input" value="${window.Utils.escapeHtml(r.evaluator||'')}"></div>
          <div class="sm:col-span-2"><label class="label">Commentaire</label><textarea name="comment" class="textarea" rows="3">${window.Utils.escapeHtml(r.comment||'')}</textarea></div>
        `;
      }

      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-orange-600 mr-2"></i>${title}</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="hr-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${formHtml}
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" data-close class="btn btn-secondary">${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);

      ov.querySelector('#hr-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const obj = Object.fromEntries(fd.entries());

        if (this.tab === 'employees') {
          if (!obj.poste || !obj.poste.trim()) { window.Utils.toast('Veuillez saisir un poste', 'warning'); return; }
          obj.poste = obj.poste.trim();
          if (!obj.matricule) obj.matricule = 'EMP' + Date.now().toString().slice(-6);
          obj.salary = obj.salary ? Number(obj.salary) : 0;
        }

        if (id) { window.DB.update(this.coll(), id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add(this.coll(), obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderContent();
      });
    },

    delete(id) {
      if (id && typeof id === 'string' && (id.startsWith('teacher::') || id.startsWith('tt::'))) {
        window.Utils.toast('Cet élément est synchronisé et ne peut être supprimé ici.', 'warning');
        return;
      }
      window.Utils.confirm('Confirmer la suppression ?', () => {
        window.DB.delete(this.coll(), id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderContent();
      });
    },

    exportCSV() { const r = this.list(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('rh_'+this.tab+'_'+window.Utils.today()+'.csv', r, this.cols()); },
    exportPDF() { const r = this.list(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('RH - ' + this.tab, r, this.cols()); },
    print() { window.Exports.print('RH - ' + this.tab, this.list(), this.cols()); },
    importData() {
      if (this.tab === 'employees') {
        window.Exports.importDialog('hr_employees', r => ({
          firstName: r.firstName || r.Prénom || r.prenom || '',
          lastName: r.lastName || r.Nom || r.nom || '',
          matricule: r.matricule || '',
          gender: r.gender || r.Sexe || 'M',
          phone: r.phone || r.Téléphone || r.telephone || '',
          email: r.email || '',
          poste: r.poste || r.Poste || r.Fonction || '',
          contract: r.contract || r.Contrat || '',
          salary: Number(r.salary || r.Salaire || 0) || 0,
          status: r.status || r['État'] || 'Actif'
        }), () => this.renderContent());
      } else if (this.tab === 'schedules') {
        window.Exports.importDialog('hr_schedules', r => r, () => this.renderContent());
      } else {
        window.Exports.importDialog(this.coll(), r => r, () => this.renderContent());
      }
    }
  };
})();
