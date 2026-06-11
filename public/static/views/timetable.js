// Vue Emploi du temps - Avec calendrier hebdomadaire visuel
(function() {
  window.Views = window.Views || {};

  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const START_HOUR = 7;
  const END_HOUR = 17;

  // Palette de couleurs pour les matières (par hash)
  const SUBJECT_COLORS = [
    { bg: 'linear-gradient(135deg,#1e40af,#3b82f6)', border: '#1e3a8a' },
    { bg: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: '#6d28d9' },
    { bg: 'linear-gradient(135deg,#0891b2,#06b6d4)', border: '#0e7490' },
    { bg: 'linear-gradient(135deg,#16a34a,#22c55e)', border: '#15803d' },
    { bg: 'linear-gradient(135deg,#ca8a04,#eab308)', border: '#a16207' },
    { bg: 'linear-gradient(135deg,#dc2626,#ef4444)', border: '#991b1b' },
    { bg: 'linear-gradient(135deg,#f97316,#fb923c)', border: '#c2410c' },
    { bg: 'linear-gradient(135deg,#db2777,#ec4899)', border: '#9d174d' },
    { bg: 'linear-gradient(135deg,#0d9488,#14b8a6)', border: '#115e59' },
    { bg: 'linear-gradient(135deg,#4f46e5,#6366f1)', border: '#3730a3' },
  ];

  const colorForSubject = (subject) => {
    let h = 0;
    for (let i = 0; i < (subject || '').length; i++) h = (h * 31 + subject.charCodeAt(i)) >>> 0;
    return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
  };

  const COLS = () => [
    { label: 'Jour', value: r => r.day },
    { label: 'Horaire', value: r => `${r.start || ''} - ${r.end || ''}` },
    { label: 'Classe', value: r => r.className || '' },
    { label: 'Matière', value: r => r.subject || '' },
    { label: 'Enseignant', value: r => r.teacher || '' },
    { label: 'Salle', value: r => r.room || '' }
  ];

  // Convertit "HH:MM" en minutes depuis minuit
  const toMin = (s) => {
    if (!s) return 0;
    const [h, m] = s.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  window.Views.timetable = {
    classFilter: '',
    viewMode: 'grid', // 'grid' | 'list'

    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const classes = window.DB.list('classes');
      root.innerHTML = `
        <div class="space-y-4">
          <!-- En-tête avec gradient -->
          <div class="card timetable-header overflow-hidden" style="background:linear-gradient(135deg,#0d9488 0%,#0891b2 100%);color:#fff;border:none">
            <div class="p-4 sm:p-5">
              <div class="flex items-start justify-between gap-3 flex-wrap">
                <div class="min-w-0">
                  <div class="text-[11px] uppercase tracking-wider opacity-90 flex items-center gap-1.5"><i class="fa-solid fa-calendar-days"></i>Emploi du temps</div>
                  <h2 class="text-xl sm:text-2xl font-extrabold mt-1">Planning hebdomadaire</h2>
                  <p class="text-xs sm:text-sm opacity-90 mt-1">Visualisation calendaire des créneaux Lundi → Samedi (${String(START_HOUR).padStart(2,'0')}h → ${String(END_HOUR).padStart(2,'0')}h)</p>
                </div>
                <div id="tt-toolbar" class="flex flex-wrap gap-2"></div>
              </div>
            </div>
          </div>

          <!-- Sélecteurs -->
          <div class="card p-4">
            <div class="flex items-center justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-2">
                <div class="flex bg-slate-100 rounded-lg p-0.5">
                  <button data-mode="grid" class="tt-mode-btn px-3 py-1.5 rounded-md text-xs font-semibold transition ${this.viewMode==='grid'?'bg-accent text-white shadow':'text-slate-600 hover:bg-white'}"><i class="fa-solid fa-table-cells mr-1"></i>Grille</button>
                  <button data-mode="list" class="tt-mode-btn px-3 py-1.5 rounded-md text-xs font-semibold transition ${this.viewMode==='list'?'bg-accent text-white shadow':'text-slate-600 hover:bg-white'}"><i class="fa-solid fa-list mr-1"></i>Liste</button>
                </div>
                <select id="cls-filter" class="select max-w-xs">
                  <option value="">Toutes les classes</option>
                  ${classes.map(c => `<option value="${c.id}" ${this.classFilter===c.id?'selected':''}>${window.Utils.escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="text-xs text-slate-500">
                <span id="tt-stats" class="font-medium"></span>
              </div>
            </div>
          </div>

          <!-- Conteneur principal -->
          <div id="tt-main"></div>
        </div>
      `;

      root.querySelector('#tt-toolbar').appendChild(window.Utils.sectionToolbar({
        onAdd: () => this.openForm(), addLabel: 'Nouveau créneau',
        onPDF: () => this.exportPDF(), onCSV: () => this.exportCSV(),
        onPrint: () => this.print(), onImport: () => this.importData()
      }));

      root.querySelector('#cls-filter').addEventListener('change', e => {
        this.classFilter = e.target.value;
        this.renderMain();
      });

      root.querySelectorAll('.tt-mode-btn').forEach(b => b.addEventListener('click', () => {
        this.viewMode = b.dataset.mode;
        this.render(root);
      }));

      this.renderMain();
    },

    filtered() {
      let rows = window.DB.list('timetable');
      if (this.classFilter) rows = rows.filter(r => r.classId === this.classFilter);
      return rows.sort((a, b) => {
        const di = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
        return di !== 0 ? di : ((a.start || '') > (b.start || '') ? 1 : -1);
      });
    },

    renderMain() {
      const rows = this.filtered();
      const main = document.getElementById('tt-main');
      const stats = document.getElementById('tt-stats');
      if (stats) stats.innerHTML = `<i class="fa-solid fa-circle-info text-teal-600"></i> ${rows.length} créneau(x)`;

      if (this.viewMode === 'grid') {
        main.innerHTML = this.renderGrid(rows);
        this.bindGridEvents(main);
      } else {
        main.innerHTML = this.renderList(rows);
        this.bindListEvents(main);
      }
    },

    renderGrid(rows) {
      const hours = [];
      for (let h = START_HOUR; h <= END_HOUR; h++) hours.push(h);
      const HOUR_HEIGHT = 72; // px par heure

      // Calculer les créneaux par jour
      const slotsByDay = {};
      DAYS.forEach(d => slotsByDay[d] = []);
      rows.forEach(r => {
        if (slotsByDay[r.day]) slotsByDay[r.day].push(r);
      });

      const dayColumn = (day) => {
        const slots = slotsByDay[day] || [];
        return `
          <div class="tt-day-col relative border-r border-slate-200 last:border-r-0" style="min-height:${(END_HOUR - START_HOUR + 1) * HOUR_HEIGHT}px">
            ${hours.map((h, i) => `
              <div class="tt-cell border-b border-slate-100" style="height:${HOUR_HEIGHT}px"></div>
            `).join('')}
            ${slots.map(s => {
              const startMin = toMin(s.start);
              const endMin = toMin(s.end);
              const topMin = startMin - START_HOUR * 60;
              const durMin = Math.max(endMin - startMin, 30);
              const top = (topMin / 60) * HOUR_HEIGHT;
              const height = (durMin / 60) * HOUR_HEIGHT - 4;
              const color = colorForSubject(s.subject);
              if (top < 0 || top > (END_HOUR - START_HOUR + 1) * HOUR_HEIGHT) return '';
              return `
                <div class="tt-slot absolute left-1 right-1 rounded-lg shadow-md overflow-hidden cursor-pointer transition hover:shadow-lg hover:scale-[1.02] text-white"
                     style="top:${top}px;height:${height}px;background:${color.bg};border-left:3px solid ${color.border}"
                     data-edit="${s.id}"
                     title="${window.Utils.escapeHtml(s.subject||'')} - ${window.Utils.escapeHtml(s.className||'')} (${s.start}-${s.end})">
                  <div class="p-2 h-full flex flex-col justify-between text-[11px] leading-tight">
                    <div>
                      <div class="font-bold truncate">${window.Utils.escapeHtml(s.subject || '-')}</div>
                      <div class="opacity-90 truncate">${window.Utils.escapeHtml(s.className || '-')}</div>
                      ${s.teacher ? `<div class="opacity-80 truncate text-[10px] mt-0.5"><i class="fa-solid fa-user mr-0.5"></i>${window.Utils.escapeHtml(s.teacher)}</div>` : ''}
                    </div>
                    <div class="flex items-center justify-between text-[9px] opacity-90 mt-1">
                      <span class="font-mono">${s.start||''}-${s.end||''}</span>
                      ${s.room ? `<span class="truncate"><i class="fa-solid fa-door-open mr-0.5"></i>${window.Utils.escapeHtml(s.room)}</span>` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      };

      return `
        <div class="card overflow-hidden">
          <div class="tt-grid-wrap overflow-x-auto">
            <div class="tt-grid" style="min-width:900px">
              <!-- Header jours -->
              <div class="tt-grid-header grid sticky top-0 z-10 bg-slate-50 border-b border-slate-200" style="grid-template-columns:80px repeat(${DAYS.length}, 1fr)">
                <div class="px-2 py-3 text-[10px] uppercase tracking-wider font-bold text-slate-500 border-r border-slate-200 text-center">Heure</div>
                ${DAYS.map(d => `<div class="px-2 py-3 text-xs font-bold text-slate-700 uppercase text-center border-r border-slate-200 last:border-r-0">${d}</div>`).join('')}
              </div>
              <!-- Corps -->
              <div class="tt-grid-body grid" style="grid-template-columns:80px repeat(${DAYS.length}, 1fr)">
                <!-- Colonne des heures -->
                <div class="tt-hours-col border-r border-slate-200">
                  ${hours.map(h => `
                    <div class="tt-hour-label border-b border-slate-100 flex items-start justify-center pt-1 text-[11px] font-mono text-slate-500" style="height:${HOUR_HEIGHT}px">
                      ${String(h).padStart(2,'0')}:00
                    </div>
                  `).join('')}
                </div>
                ${DAYS.map(d => dayColumn(d)).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    renderList(rows) {
      if (!rows.length) {
        return `<div class="card p-8 text-center text-slate-400">
          <i class="fa-solid fa-calendar-xmark text-3xl mb-2 block opacity-50"></i>
          <p>Aucun créneau planifié</p>
        </div>`;
      }
      return `
        <div class="card p-4">
          <div class="table-wrap">
            <table class="data-table" id="tt-table">
              <thead><tr><th>Jour</th><th>Horaire</th><th>Classe</th><th>Matière</th><th>Enseignant</th><th>Salle</th><th class="text-right">Actions</th></tr></thead>
              <tbody>
                ${rows.map(r => {
                  const color = colorForSubject(r.subject);
                  return `
                    <tr>
                      <td><span class="badge badge-blue">${r.day}</span></td>
                      <td class="font-mono text-xs">${r.start||'-'} → ${r.end||'-'}</td>
                      <td class="font-semibold">${window.Utils.escapeHtml(r.className||'-')}</td>
                      <td><span class="inline-block px-2 py-0.5 rounded-md text-xs font-semibold text-white" style="background:${color.bg}">${window.Utils.escapeHtml(r.subject||'-')}</span></td>
                      <td>${window.Utils.escapeHtml(r.teacher||'-')}</td>
                      <td>${window.Utils.escapeHtml(r.room||'-')}</td>
                      <td class="text-right whitespace-nowrap">
                        <button data-edit="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-pen-to-square text-blue-600"></i></button>
                        <button data-del="${r.id}" class="btn btn-secondary !py-1 !px-2 !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    },

    bindGridEvents(root) {
      root.querySelectorAll('.tt-slot').forEach(s => {
        s.addEventListener('click', () => this.openForm(s.dataset.edit));
      });
    },

    bindListEvents(root) {
      root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => this.openForm(b.dataset.edit)));
      root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => this.delete(b.dataset.del)));
    },

    // Construit la liste de matières disponibles pour une classe donnée
    subjectsForClass(classObj) {
      if (!classObj) return window.Utils.allSubjects();
      const fromCat = window.Utils.defaultSubjects(classObj.category || 'college');
      return Array.from(new Set(fromCat));
    },

    // Liste enseignants compatibles avec une matière
    teachersForSubject(subject) {
      const all = window.DB.list('teachers');
      if (!subject) return all;
      return all.filter(t => Array.isArray(t.subjects) && t.subjects.includes(subject));
    },

    openForm(id) {
      const t = window.I18n.t.bind(window.I18n);
      const r = id ? window.DB.get('timetable', id) : {};
      const classes = window.DB.list('classes');
      const teachers = window.DB.list('teachers');
      const initialClass = r.classId ? window.DB.get('classes', r.classId) : null;
      const initialSubjects = this.subjectsForClass(initialClass);
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid ${id?'fa-pen':'fa-plus'} text-teal-600 mr-2"></i>${id?'Modifier créneau':'Nouveau créneau'}</h3>
            <button type="button" data-close class="btn btn-secondary !p-2" title="Fermer"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="tt-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="label">Jour *</label><select name="day" class="select" required>${DAYS.map(d => `<option ${r.day===d?'selected':''}>${d}</option>`).join('')}</select></div>
            <div>
              <label class="label">Classe *</label>
              <select name="classId" id="tt-class" class="select" required>
                <option value="">— Sélectionner —</option>
                ${classes.map(c => `<option value="${c.id}" ${r.classId===c.id?'selected':''}>${window.Utils.escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div><label class="label">Heure début *</label><input type="time" name="start" class="input" required value="${r.start||'08:00'}"></div>
            <div><label class="label">Heure fin *</label><input type="time" name="end" class="input" required value="${r.end||'09:00'}"></div>
            <div class="sm:col-span-2">
              <label class="label">Matière *</label>
              <select name="subject" id="tt-subject" class="select" required>
                <option value="">— Sélectionner une matière —</option>
                ${initialSubjects.map(s => `<option ${r.subject===s?'selected':''}>${window.Utils.escapeHtml(s)}</option>`).join('')}
                ${r.subject && !initialSubjects.includes(r.subject) ? `<option value="${window.Utils.escapeHtml(r.subject)}" selected>${window.Utils.escapeHtml(r.subject)}</option>` : ''}
                <option value="__custom__">+ Autre matière (saisie libre)</option>
              </select>
              <input id="tt-subject-custom" class="input mt-2 hidden" placeholder="Saisir une autre matière">
              <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-circle-info"></i> Les matières proposées dépendent du niveau de la classe choisie.</p>
            </div>
            <div class="sm:col-span-2">
              <label class="label">Enseignant</label>
              <select name="teacher" id="tt-teacher" class="select">
                <option value="">— Aucun —</option>
                ${teachers.map(tt => { const n = ((tt.firstName||'')+' '+(tt.lastName||'')).trim(); return `<option value="${window.Utils.escapeHtml(n)}" ${r.teacher===n?'selected':''}>${window.Utils.escapeHtml(n)}${Array.isArray(tt.subjects)&&tt.subjects.length?' — '+window.Utils.escapeHtml(tt.subjects.slice(0,3).join(', ')):''}</option>`; }).join('')}
              </select>
              <p class="text-[11px] text-slate-500 mt-1" id="tt-teacher-hint"><i class="fa-solid fa-circle-info"></i> Sélectionnez une matière pour filtrer les enseignants compétents.</p>
            </div>
            <div class="sm:col-span-2"><label class="label">Salle</label><input name="room" class="input" value="${window.Utils.escapeHtml(r.room||'')}"></div>
            <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
              ${id ? `<button type="button" id="tt-del" class="btn btn-danger mr-auto"><i class="fa-solid fa-trash"></i>Supprimer</button>` : ''}
              <button type="button" data-close class="btn btn-secondary"><i class="fa-solid fa-xmark"></i>${t('cancel')}</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>${t('save')}</button>
            </div>
          </form>
        </div>
      `;
      const ov = window.Utils.modal(html);
      const classSel = ov.querySelector('#tt-class');
      const subjSel = ov.querySelector('#tt-subject');
      const subjCustom = ov.querySelector('#tt-subject-custom');
      const teacherSel = ov.querySelector('#tt-teacher');
      const teacherHint = ov.querySelector('#tt-teacher-hint');

      const refreshSubjects = () => {
        const cls = classSel.value ? window.DB.get('classes', classSel.value) : null;
        const subs = this.subjectsForClass(cls);
        const current = subjSel.value;
        subjSel.innerHTML = `<option value="">— Sélectionner une matière —</option>` +
          subs.map(s => `<option ${current===s?'selected':''}>${window.Utils.escapeHtml(s)}</option>`).join('') +
          `<option value="__custom__">+ Autre matière (saisie libre)</option>`;
      };

      const refreshTeachers = () => {
        const subject = subjSel.value === '__custom__' ? (subjCustom.value || '').trim() : subjSel.value;
        const list = this.teachersForSubject(subject);
        const current = teacherSel.value;
        if (subject && list.length === 0) {
          teacherSel.innerHTML = `<option value="">— Aucun enseignant pour cette matière —</option>` +
            teachers.map(tt => { const n = ((tt.firstName||'')+' '+(tt.lastName||'')).trim(); return `<option value="${window.Utils.escapeHtml(n)}" ${current===n?'selected':''}>${window.Utils.escapeHtml(n)}</option>`; }).join('');
          teacherHint.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-orange-500"></i> Aucun enseignant n'a déclaré "${window.Utils.escapeHtml(subject)}" — tous sont affichés.`;
        } else {
          teacherSel.innerHTML = `<option value="">— Aucun —</option>` +
            list.map(tt => { const n = ((tt.firstName||'')+' '+(tt.lastName||'')).trim(); return `<option value="${window.Utils.escapeHtml(n)}" ${current===n?'selected':''}>${window.Utils.escapeHtml(n)}</option>`; }).join('');
          teacherHint.innerHTML = subject
            ? `<i class="fa-solid fa-circle-check text-green-600"></i> ${list.length} enseignant(s) compétent(s) pour "${window.Utils.escapeHtml(subject)}".`
            : `<i class="fa-solid fa-circle-info"></i> Sélectionnez une matière pour filtrer les enseignants compétents.`;
        }
      };

      classSel.addEventListener('change', () => { refreshSubjects(); refreshTeachers(); });
      subjSel.addEventListener('change', () => {
        if (subjSel.value === '__custom__') {
          subjCustom.classList.remove('hidden');
          subjCustom.focus();
        } else {
          subjCustom.classList.add('hidden');
        }
        refreshTeachers();
      });
      subjCustom.addEventListener('input', refreshTeachers);
      refreshTeachers();

      ov.querySelector('#tt-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const obj = Object.fromEntries(fd.entries());
        if (obj.subject === '__custom__') obj.subject = (subjCustom.value || '').trim();
        if (!obj.subject) { window.Utils.toast('Veuillez sélectionner ou saisir une matière', 'warning'); return; }
        if (toMin(obj.end) <= toMin(obj.start)) {
          window.Utils.toast('L\'heure de fin doit être postérieure à l\'heure de début', 'warning');
          return;
        }
        const cls = obj.classId ? window.DB.get('classes', obj.classId) : null;
        obj.className = cls ? cls.name : '';
        if (id) { window.DB.update('timetable', id, obj); window.Utils.toast(t('updated')); }
        else { window.DB.add('timetable', obj); window.Utils.toast(t('saved')); }
        ov.remove(); this.renderMain();
      });

      ov.querySelector('#tt-del')?.addEventListener('click', () => {
        window.Utils.confirm('Supprimer ce créneau ?', () => {
          window.DB.delete('timetable', id);
          window.Utils.toast(t('deleted'));
          ov.remove();
          this.renderMain();
        });
      });
    },

    delete(id) {
      window.Utils.confirm('Supprimer ce créneau ?', () => {
        window.DB.delete('timetable', id);
        window.Utils.toast(window.I18n.t('deleted'));
        this.renderMain();
      });
    },

    exportCSV() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportCSV('emploi_'+window.Utils.today()+'.csv', r, COLS()); },
    exportPDF() { const r = this.filtered(); if(!r.length) return window.Utils.toast('Aucune donnée','warning'); window.Exports.exportPDF('Emploi du temps', r, COLS()); },
    print() { window.Exports.print('Emploi du temps', this.filtered(), COLS()); },
    importData() {
      window.Exports.importDialog('timetable', r => ({
        day: r.day || r.Jour || 'Lundi', start: r.start || '08:00', end: r.end || '09:00',
        className: r.className || r.Classe || '', subject: r.subject || r.Matière || '',
        teacher: r.teacher || r.Enseignant || '', room: r.room || r.Salle || ''
      }), () => this.renderMain());
    }
  };
})();
