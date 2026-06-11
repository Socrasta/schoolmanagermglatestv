// EduMada - Utilitaires globaux
(function() {
  'use strict';

  const Utils = {
    // === Devises ===
    fmtMoney(amount) {
      const cur = window.DB.settings.currency || 'Ar';
      const value = Number(amount) || 0;
      let display = value;
      if (cur === 'FMG') display = value * 5;
      return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
        .format(display) + ' ' + cur;
    },
    parseMoney(input) {
      const cur = window.DB.settings.currency || 'Ar';
      let v = Number(String(input).replace(/[^0-9.-]/g, '')) || 0;
      if (cur === 'FMG') v = v / 5;
      return v;
    },

    // === Dates ===
    fmtDate(d) {
      if (!d) return '-';
      const date = new Date(d);
      if (isNaN(date)) return '-';
      return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    },
    fmtDateTime(d) {
      if (!d) return '-';
      const date = new Date(d);
      if (isNaN(date)) return '-';
      return date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    },
    today() {
      const d = new Date();
      return d.toISOString().slice(0, 10);
    },

    // === Toast ===
    toast(message, type = 'success') {
      let container = document.getElementById('toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
      }
      const div = document.createElement('div');
      div.className = `toast ${type}`;
      const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-circle-exclamation', info: 'fa-circle-info' };
      div.innerHTML = `<i class="fa-solid ${icons[type] || icons.success}"></i><span>${this.escapeHtml(message)}</span>`;
      container.appendChild(div);
      setTimeout(() => { div.style.opacity = '0'; div.style.transform = 'translateX(120%)'; }, 2800);
      setTimeout(() => div.remove(), 3200);
    },

    // === Modal ===
    confirm(message, onYes, opts = {}) {
      const t = window.I18n.t.bind(window.I18n);
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.innerHTML = `
        <div class="modal" style="max-width:26rem">
          <div class="p-6">
            <div class="flex items-start gap-4">
              <div class="flex-shrink-0 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <i class="fa-solid fa-triangle-exclamation text-red-600 text-xl"></i>
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-bold text-slate-800 mb-1">${opts.title || t('confirm')}</h3>
                <p class="text-sm text-slate-600">${this.escapeHtml(message)}</p>
                <p class="text-xs text-slate-500 mt-2">${t('deleteWarning')}</p>
              </div>
            </div>
            <div class="mt-6 flex justify-end gap-2">
              <button class="btn btn-secondary" data-act="cancel">${t('cancel')}</button>
              <button class="btn btn-danger" data-act="yes"><i class="fa-solid fa-trash"></i>${opts.confirmLabel || t('delete')}</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      overlay.addEventListener('click', e => {
        if (e.target === overlay || e.target.dataset.act === 'cancel') overlay.remove();
        if (e.target.dataset.act === 'yes') { overlay.remove(); onYes(); }
      });
    },

    modal(html, opts = {}) {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      const w = opts.width || '42rem';
      overlay.innerHTML = `<div class="modal" style="max-width:${w}">${html}</div>`;
      document.body.appendChild(overlay);
      // Close on backdrop click, on any element with [data-close], or any of its descendants (icon click)
      const closeEl = (el) => {
        if (!el || el === overlay) return false;
        if (el.closest && el.closest('[data-close]')) return true;
        return false;
      };
      overlay.addEventListener('click', e => {
        if (e.target === overlay) { overlay.remove(); return; }
        if (closeEl(e.target)) { overlay.remove(); return; }
      });
      // ESC key closes the most recent modal
      const onEsc = (e) => {
        if (e.key === 'Escape') {
          overlay.remove();
          document.removeEventListener('keydown', onEsc);
        }
      };
      document.addEventListener('keydown', onEsc);
      // Cleanup when overlay removed
      const obs = new MutationObserver(() => {
        if (!document.body.contains(overlay)) {
          document.removeEventListener('keydown', onEsc);
          obs.disconnect();
        }
      });
      obs.observe(document.body, { childList: true });
      return overlay;
    },

    // === Helpers ===
    escapeHtml(s) {
      if (s === null || s === undefined) return '';
      return String(s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
    },

    debounce(fn, ms = 250) {
      let t;
      return function(...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms);
      };
    },

    initials(name) {
      if (!name) return '?';
      return name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
    },

    randomColor(seed) {
      const colors = ['#1e40af', '#dc2626', '#f97316', '#16a34a', '#7c3aed', '#0891b2', '#db2777', '#0d9488'];
      let h = 0;
      for (let i = 0; i < (seed || '').length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
      return colors[h % colors.length];
    },

    // === Classes Madagascar — Système éducatif officiel ===
    // Primaire (6 ans) : 12e → 7e (fin: CEPE)
    // Collège (4 ans)  : 6e → 3e  (fin: BEPC)
    // Lycée général (3 ans) : Seconde, Première, Terminale (fin: Baccalauréat)
    // Lycée technique : Seconde T, Première T, Terminale T (CAP, BEP, Bac technique/professionnel)
    classCategories() {
      return [
        { id: 'primaire', label: 'Primaire', icon: 'fa-child', color: '#16a34a',
          levels: ['12ème', '11ème', '10ème', '9ème', '8ème', '7ème'] },
        { id: 'college', label: 'Collège', icon: 'fa-book-open-reader', color: '#1e40af',
          levels: ['6ème', '5ème', '4ème', '3ème'] },
        { id: 'lycee_general', label: 'Lycée Général', icon: 'fa-graduation-cap', color: '#dc2626',
          levels: ['Seconde', 'Première', 'Terminale'] },
        { id: 'lycee_technique', label: 'Lycée Technique', icon: 'fa-screwdriver-wrench', color: '#f97316',
          levels: ['Seconde T', 'Première T', 'Terminale T'] },
      ];
    },

    // === Séries par catégorie ===
    seriesByCategory(category) {
      const map = {
        // Lycée général — séries du Baccalauréat
        lycee_general: [
          { code: 'A', label: 'Série A — Lettres et Philosophie' },
          { code: 'C', label: 'Série C — Mathématiques & Sciences Physiques' },
          { code: 'D', label: 'Série D — Sciences Naturelles' },
          { code: 'OSE', label: 'Série OSE — Organisation et Sciences Économiques' },
        ],
        // Lycée technique — filières professionnelles
        lycee_technique: [
          { code: 'GC', label: 'Génie Civil' },
          { code: 'ELN', label: 'Électronique' },
          { code: 'INFO', label: 'Informatique' },
          { code: 'CPT', label: 'Comptabilité' },
          { code: 'SEC', label: 'Secrétariat' },
          { code: 'MEC', label: 'Mécanique' },
          { code: 'ELT', label: 'Électrotechnique' },
          { code: 'HT', label: 'Hôtellerie et Tourisme' },
          { code: 'TC', label: 'Technique Commerciale' },
        ],
        primaire: [],
        college: [],
      };
      return map[category] || [];
    },

    // === Diplômes par catégorie (information pour l'utilisateur) ===
    diplomasByCategory(category) {
      const map = {
        primaire: ['CEPE (Certificat d\'Études Primaires Élémentaires)'],
        college: ['BEPC (Brevet d\'Études du Premier Cycle)'],
        lycee_general: ['Baccalauréat'],
        lycee_technique: ['CAP', 'BEP', 'Baccalauréat technique', 'Baccalauréat professionnel'],
      };
      return map[category] || [];
    },
    classIcon(category) {
      const c = this.classCategories().find(x => x.id === category);
      return c ? c.icon : 'fa-school';
    },
    classColor(category) {
      const c = this.classCategories().find(x => x.id === category);
      return c ? c.color : '#1e40af';
    },

    // === Matières Madagascar ===
    defaultSubjects(category) {
      const all = {
        primaire: ['Malagasy', 'Français', 'Mathématiques', 'Éveil / Sciences', 'Histoire-Géographie', 'Éducation Civique', 'EPS', 'Dessin / Arts', 'Chant'],
        college: ['Malagasy', 'Français', 'Anglais', 'Mathématiques', 'Physique-Chimie', 'SVT', 'Histoire-Géographie', 'Éducation Civique', 'EPS', 'Technologie', 'Arts plastiques', 'Musique'],
        lycee_general: ['Malagasy', 'Français', 'Anglais', 'Allemand', 'Espagnol', 'Mathématiques', 'Physique-Chimie', 'SVT', 'Histoire-Géographie', 'Philosophie', 'Économie', 'EPS', 'Informatique'],
        lycee_technique: ['Malagasy', 'Français', 'Anglais', 'Mathématiques', 'Physique appliquée', 'Sciences Industrielles', 'Technologie', 'Dessin technique', 'Génie civil', 'Électronique', 'Électrotechnique', 'Mécanique', 'Informatique', 'Comptabilité', 'Gestion', 'Économie', 'Secrétariat', 'Hôtellerie-Tourisme', 'EPS'],
      };
      return all[category] || all.college;
    },

    // === Toutes les matières (union sans doublons) — pour formulaires globaux ===
    allSubjects() {
      const cats = ['primaire', 'college', 'lycee_general', 'lycee_technique'];
      const set = new Set();
      cats.forEach(c => this.defaultSubjects(c).forEach(s => set.add(s)));
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
    },

    // === Apparence (accent + thème) ===
    applyAppearance() {
      const s = window.DB.settings;
      // Thème
      document.body.classList.toggle('dark', s.theme === 'dark');
      // Couleur d'accent
      const hex = s.accentColor || '#1e40af';
      const rgb = this.hexToRgb(hex);
      const root = document.documentElement;
      root.style.setProperty('--accent', hex);
      root.style.setProperty('--accent-hover', this.shade(hex, -10));
      root.style.setProperty('--accent-light', this.tint(hex, 0.85));
      root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
      // Meta
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = hex;
    },
    hexToRgb(hex) {
      const m = hex.replace('#','').match(/.{1,2}/g);
      return { r: parseInt(m[0],16), g: parseInt(m[1],16), b: parseInt(m[2],16) };
    },
    shade(hex, percent) {
      const { r, g, b } = this.hexToRgb(hex);
      const f = (v) => Math.max(0, Math.min(255, Math.round(v + (v * percent / 100))));
      return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2,'0')).join('');
    },
    tint(hex, amount) {
      const { r, g, b } = this.hexToRgb(hex);
      const f = (v) => Math.round(v + (255 - v) * amount);
      return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2,'0')).join('');
    },

    // === Download ===
    download(filename, content, mime = 'text/plain') {
      const blob = (content instanceof Blob) ? content : new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 200);
    },

    // === File reader ===
    readFile(file, asText = true) {
      return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(r.error);
        if (asText) r.readAsText(file); else r.readAsDataURL(file);
      });
    },

    // === Header standard (boutons d'export) ===
    sectionToolbar({ onAdd, addLabel, onPDF, onCSV, onPrint, onImport, onExportJSON, onImportJSON }) {
      const t = window.I18n.t.bind(window.I18n);
      const wrap = document.createElement('div');
      wrap.className = 'flex flex-wrap items-center gap-2';
      wrap.innerHTML = `
        ${onAdd ? `<button id="tb-add" class="btn btn-primary"><i class="fa-solid fa-plus"></i>${addLabel || t('add')}</button>` : ''}
        ${onPDF ? `<button id="tb-pdf" class="btn" style="background:#dc2626;color:#fff" title="${t('exportPDF')}"><i class="fa-solid fa-file-pdf"></i>${t('exportPDF')}</button>` : ''}
        ${onPrint ? `<button id="tb-print" class="btn" style="background:#0f172a;color:#fff" title="${t('print')}"><i class="fa-solid fa-print"></i>${t('print')}</button>` : ''}
        ${onCSV ? `<button id="tb-csv" class="btn" style="background:#16a34a;color:#fff" title="${t('exportCSV')}"><i class="fa-solid fa-file-csv"></i>${t('exportCSV')}</button>` : ''}
        ${onImport ? `<button id="tb-import" class="btn" style="background:#f97316;color:#fff" title="${t('import')}"><i class="fa-solid fa-file-import"></i>${t('import')}</button>` : ''}
      `;
      setTimeout(() => {
        if (onAdd) wrap.querySelector('#tb-add')?.addEventListener('click', onAdd);
        if (onPDF) wrap.querySelector('#tb-pdf')?.addEventListener('click', onPDF);
        if (onCSV) wrap.querySelector('#tb-csv')?.addEventListener('click', onCSV);
        if (onPrint) wrap.querySelector('#tb-print')?.addEventListener('click', onPrint);
        if (onImport) wrap.querySelector('#tb-import')?.addEventListener('click', onImport);
      }, 0);
      return wrap;
    }
  };

  window.Utils = Utils;
})();
