// Vue Paramètres
(function() {
  window.Views = window.Views || {};

  const ACCENT_COLORS = [
    { name: 'Bleu Madagascar', value: '#1e40af' },
    { name: 'Rouge Vif', value: '#dc2626' },
    { name: 'Orange', value: '#f97316' },
    { name: 'Vert', value: '#16a34a' },
    { name: 'Violet', value: '#7c3aed' },
    { name: 'Cyan', value: '#0891b2' },
    { name: 'Rose', value: '#db2777' },
    { name: 'Indigo', value: '#4f46e5' },
    { name: 'Émeraude', value: '#059669' },
    { name: 'Ardoise', value: '#475569' }
  ];

  window.Views.settings = {
    render(root) {
      const t = window.I18n.t.bind(window.I18n);
      const s = window.DB.settings;
      const m = window.DB.data.meta;

      root.innerHTML = `
        <div class="settings-section space-y-4">
          <div class="card p-4">
            <h2 class="section-title text-xl text-slate-800"><i class="fa-solid fa-gear text-slate-600 mr-2"></i>${t('settings')}</h2>
            <p class="text-xs text-slate-500">Personnalisation et configuration de l'application</p>
          </div>

          <!-- Apparence -->
          <div class="card p-4">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-palette text-orange-500 mr-2"></i>${t('appearance')}</h3>

            <div class="space-y-4">
              <div>
                <label class="label">${t('theme')}</label>
                <div class="grid grid-cols-2 gap-2">
                  <button data-theme="light" class="theme-btn rounded-lg border-2 p-3 text-center ${s.theme==='light'?'border-accent bg-accent-light':'border-slate-200'}">
                    <i class="fa-solid fa-sun text-yellow-500 text-lg block mb-1"></i>
                    <span class="text-xs font-semibold">${t('light')}</span>
                  </button>
                  <button data-theme="dark" class="theme-btn rounded-lg border-2 p-3 text-center ${s.theme==='dark'?'border-accent bg-accent-light':'border-slate-200'}">
                    <i class="fa-solid fa-moon text-indigo-500 text-lg block mb-1"></i>
                    <span class="text-xs font-semibold">${t('dark')}</span>
                  </button>
                </div>
              </div>

              <div>
                <label class="label">${t('accentColor')}</label>
                <div class="grid grid-cols-5 sm:grid-cols-10 gap-2" id="accent-colors">
                  ${ACCENT_COLORS.map(c => `
                    <div class="color-swatch ${s.accentColor===c.value?'active':''}" data-color="${c.value}" style="background:${c.value}" title="${c.name}"></div>
                  `).join('')}
                </div>
                <p class="text-xs text-slate-500 mt-2">Couleur d'accent personnalisable. La couleur sélectionnée s'applique partout dans l'app.</p>
              </div>

              <div>
                <label class="label">Logo de l'application</label>
                <div class="flex items-center gap-3">
                  <div class="w-16 h-16 rounded-xl bg-accent flex items-center justify-center text-white overflow-hidden border border-slate-200" id="logo-preview">
                    ${s.schoolLogo ? `<img src="${s.schoolLogo}" class="w-full h-full object-cover">` : '<i class="fa-solid fa-graduation-cap text-2xl"></i>'}
                  </div>
                  <div class="flex-1">
                    <input type="file" id="logo-upload" accept="image/*" class="input">
                    <p class="text-xs text-slate-500 mt-1">Format: PNG, JPG, SVG (max 1 Mo)</p>
                  </div>
                  ${s.schoolLogo ? '<button id="logo-remove" class="btn btn-secondary !text-xs"><i class="fa-solid fa-trash text-red-600"></i></button>' : ''}
                </div>
              </div>
            </div>
          </div>

          <!-- Langue et devise -->
          <div class="card p-4">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-globe text-blue-500 mr-2"></i>Langue & Devise</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="label">${t('language')}</label>
                <select id="lang-select" class="select">
                  <option value="fr" ${s.lang==='fr'?'selected':''}>🇫🇷 Français</option>
                  <option value="mg" ${s.lang==='mg'?'selected':''}>🇲🇬 Malagasy</option>
                </select>
              </div>
              <div>
                <label class="label">${t('currency')}</label>
                <select id="curr-select" class="select">
                  <option value="Ar" ${s.currency==='Ar'?'selected':''}>Ariary (Ar)</option>
                  <option value="FMG" ${s.currency==='FMG'?'selected':''}>Franc Malagasy (FMG) — 1 Ar = 5 FMG</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Informations école -->
          <div class="card p-4">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-school text-cyan-500 mr-2"></i>${t('schoolInfo')}</h3>
            <form id="meta-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2"><label class="label">Nom de l'établissement</label><input name="schoolName" class="input" value="${window.Utils.escapeHtml(m.schoolName||'')}"></div>
              <div><label class="label">Année scolaire</label><input name="schoolYear" class="input" placeholder="2025-2026" value="${window.Utils.escapeHtml(m.schoolYear||'')}"></div>
              <div><label class="label">Directeur/Directrice</label><input name="director" class="input" value="${window.Utils.escapeHtml(m.director||'')}"></div>
              <div><label class="label">Téléphone</label><input name="phone" class="input" value="${window.Utils.escapeHtml(m.phone||'')}"></div>
              <div><label class="label">Email</label><input name="email" type="email" class="input" value="${window.Utils.escapeHtml(m.email||'')}"></div>
              <div class="sm:col-span-2"><label class="label">Adresse</label><input name="address" class="input" value="${window.Utils.escapeHtml(m.address||'')}"></div>
              <div class="sm:col-span-2"><button type="submit" class="btn btn-primary w-full sm:w-auto"><i class="fa-solid fa-floppy-disk"></i>Enregistrer</button></div>
            </form>
          </div>

          <!-- Import / Export -->
          <div class="card p-4">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-database text-purple-500 mr-2"></i>Sauvegarde & Données</h3>
            <p class="text-xs text-slate-500 mb-3">Exportez ou importez vos données. Les sauvegardes JSON contiennent l'intégralité de la base.</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button id="exp-json" class="btn" style="background:#16a34a;color:#fff"><i class="fa-solid fa-file-export"></i>Export JSON</button>
              <button id="imp-json" class="btn" style="background:#f97316;color:#fff"><i class="fa-solid fa-file-import"></i>Import JSON</button>
              <button id="exp-pdf" class="btn" style="background:#dc2626;color:#fff"><i class="fa-solid fa-file-pdf"></i>Export PDF</button>
              <button id="imp-pdf" class="btn" style="background:#7c3aed;color:#fff"><i class="fa-solid fa-file-pdf"></i>Import PDF</button>
            </div>
          </div>

          <!-- Notifications & IA -->
          <div class="card p-4">
            <h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-bell text-yellow-500 mr-2"></i>Notifications & IA</h3>
            <div class="space-y-2">
              <label class="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                <span class="text-sm">Notifications dans l'app</span>
                <input type="checkbox" id="opt-notif" ${s.notifications?'checked':''}>
              </label>
              <label class="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                <span class="text-sm">Assistant IA actif</span>
                <input type="checkbox" id="opt-ai" ${s.aiEnabled?'checked':''}>
              </label>
            </div>
          </div>

          <!-- Agent Gemini Pro -->
          <div class="card p-4" style="background:linear-gradient(135deg,#eff6ff,#faf5ff,#fff7ed);border-color:#dbeafe">
            <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h3 class="font-bold text-slate-800"><i class="fa-solid fa-sparkles text-purple-500 mr-2"></i>Agent Gemini Pro <span class="badge badge-purple ml-1">PRO</span></h3>
              <span id="gemini-status-badge" class="badge ${s.geminiApiKey?'badge-green':'badge-gray'}">
                <i class="fa-solid ${s.geminiApiKey?'fa-circle-check':'fa-circle'}"></i>
                ${s.geminiApiKey?'Connecté':'Non configuré'}
              </span>
            </div>
            <p class="text-xs text-slate-600 mb-3">Boostez l'Assistant IA avec <strong>Google Gemini Pro</strong> : réponses contextuelles intelligentes, conseils pédagogiques, analyses approfondies, rédaction.</p>
            <div class="space-y-3">
              <div>
                <label class="label">Clé API Gemini</label>
                <div class="flex gap-2">
                  <input id="gemini-key-input" type="password" class="input flex-1" placeholder="AIza..." value="${window.Utils.escapeHtml(s.geminiApiKey||'')}">
                  <button id="gemini-toggle-show" class="btn btn-secondary !p-2" title="Afficher/Masquer"><i class="fa-solid fa-eye"></i></button>
                </div>
                <p class="text-[11px] text-slate-500 mt-1"><i class="fa-solid fa-lock"></i> Stockée localement dans votre navigateur. Obtenez une clé gratuite sur <a href="https://aistudio.google.com/apikey" target="_blank" class="text-blue-600 underline font-semibold">aistudio.google.com/apikey</a></p>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button id="gemini-save-btn" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Enregistrer</button>
                <button id="gemini-test-btn" class="btn" style="background:#7c3aed;color:#fff"><i class="fa-solid fa-flask"></i>Tester</button>
                <button id="gemini-clear-btn" class="btn btn-secondary"><i class="fa-solid fa-trash text-red-500"></i>Effacer</button>
              </div>
              <div id="gemini-test-result" class="hidden text-xs p-2 rounded-lg"></div>
            </div>
          </div>

          <!-- Zone dangereuse -->
          <div class="card p-4 border-red-200" style="border-color:#fecaca">
            <h3 class="font-bold text-red-600 mb-3"><i class="fa-solid fa-triangle-exclamation mr-2"></i>Zone sensible</h3>
            <p class="text-xs text-slate-600 mb-3">Réinitialiser toutes les données rétablit l'application à l'état vierge. Cette action est irréversible.</p>
            <button id="reset-all" class="btn btn-danger"><i class="fa-solid fa-rotate-left"></i>Réinitialiser toutes les données</button>
          </div>

          <!-- Copyright -->
          <div class="copyright-card relative overflow-hidden rounded-2xl p-5 text-center text-white" style="background:linear-gradient(135deg,var(--accent) 0%,var(--accent-hover) 100%)">
            <div class="relative z-10">
              <div class="inline-flex items-center gap-2 mb-2">
                <i class="fa-solid fa-copyright text-xl"></i>
                <span class="text-lg font-extrabold tracking-wide">2026 SCHOOL MANAGER MG</span>
              </div>
              <div class="text-xs opacity-90 font-medium tracking-widest uppercase">RAMAH CORPORATION</div>
              <div class="text-[10px] opacity-75 mt-2">Tous droits réservés · Fonctionne hors-ligne</div>
            </div>
            <div class="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10"></div>
            <div class="absolute -left-6 -bottom-6 w-24 h-24 rounded-full bg-white/10"></div>
          </div>
        </div>
      `;

      this.bindEvents(root);
    },

    bindEvents(root) {
      const t = window.I18n.t.bind(window.I18n);

      // Theme
      root.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => {
        window.DB.settings.theme = b.dataset.theme;
        window.DB.saveSettings();
        window.Utils.applyAppearance();
        window.App.updateThemeIcon();
        this.render(root);
      }));

      // Accent color
      root.querySelectorAll('.color-swatch').forEach(s => s.addEventListener('click', () => {
        window.DB.settings.accentColor = s.dataset.color;
        window.DB.saveSettings();
        window.Utils.applyAppearance();
        root.querySelectorAll('.color-swatch').forEach(x => x.classList.remove('active'));
        s.classList.add('active');
        window.Utils.toast('Couleur d\'accent appliquée', 'success');
      }));

      // Logo
      const logoInput = root.querySelector('#logo-upload');
      logoInput?.addEventListener('change', async e => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 1024 * 1024) return window.Utils.toast('Image trop volumineuse (max 1 Mo)', 'warning');
        const data = await window.Utils.readFile(f, false);
        window.DB.settings.schoolLogo = data;
        window.DB.saveSettings();
        window.App.updateBrandLogo();
        window.Utils.toast('Logo mis à jour', 'success');
        this.render(root);
      });
      root.querySelector('#logo-remove')?.addEventListener('click', () => {
        window.DB.settings.schoolLogo = null;
        window.DB.saveSettings();
        window.App.updateBrandLogo();
        window.Utils.toast('Logo supprimé', 'success');
        this.render(root);
      });

      // Lang
      root.querySelector('#lang-select').addEventListener('change', e => {
        window.I18n.setLang(e.target.value);
        window.Utils.toast('Langue modifiée', 'success');
        window.App.render();
      });

      // Currency
      root.querySelector('#curr-select').addEventListener('change', e => {
        window.DB.settings.currency = e.target.value;
        window.DB.saveSettings();
        window.Utils.toast('Devise modifiée : ' + e.target.value, 'success');
      });

      // Meta form
      root.querySelector('#meta-form').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target); const obj = Object.fromEntries(fd.entries());
        Object.assign(window.DB.data.meta, obj);
        window.DB.save();
        window.Utils.toast('Informations enregistrées', 'success');
        // Mettre à jour le nom dans le sidebar si l'établissement a changé
        if (window.App && window.App.updateBrandName) window.App.updateBrandName();
      });

      // Notifications & AI
      root.querySelector('#opt-notif').addEventListener('change', e => { window.DB.settings.notifications = e.target.checked; window.DB.saveSettings(); });
      root.querySelector('#opt-ai').addEventListener('change', e => {
        window.DB.settings.aiEnabled = e.target.checked;
        window.DB.saveSettings();
        const fab = document.getElementById('ai-fab');
        if (fab) fab.style.display = e.target.checked ? 'flex' : 'none';
        if (e.target.checked && !fab && window.AIWidget) window.AIWidget.mount();
      });

      // Gemini Pro
      const keyInput = root.querySelector('#gemini-key-input');
      const statusBadge = root.querySelector('#gemini-status-badge');
      const testResult = root.querySelector('#gemini-test-result');

      root.querySelector('#gemini-toggle-show')?.addEventListener('click', () => {
        const isPwd = keyInput.type === 'password';
        keyInput.type = isPwd ? 'text' : 'password';
        root.querySelector('#gemini-toggle-show i').className = isPwd ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
      });

      root.querySelector('#gemini-save-btn')?.addEventListener('click', () => {
        const v = keyInput.value.trim();
        window.DB.settings.geminiApiKey = v;
        window.DB.saveSettings();
        statusBadge.className = 'badge ' + (v ? 'badge-green' : 'badge-gray');
        statusBadge.innerHTML = `<i class="fa-solid ${v?'fa-circle-check':'fa-circle'}"></i>${v?'Connecté':'Non configuré'}`;
        window.Utils.toast(v ? 'Clé Gemini enregistrée — Agent Pro activé !' : 'Configuration effacée', 'success');
        if (window.AIWidget && window.AIWidget.refreshProvider) window.AIWidget.refreshProvider();
      });

      root.querySelector('#gemini-clear-btn')?.addEventListener('click', () => {
        keyInput.value = '';
        window.DB.settings.geminiApiKey = '';
        window.DB.saveSettings();
        statusBadge.className = 'badge badge-gray';
        statusBadge.innerHTML = '<i class="fa-solid fa-circle"></i>Non configuré';
        testResult.classList.add('hidden');
        window.Utils.toast('Clé effacée', 'success');
        if (window.AIWidget && window.AIWidget.refreshProvider) window.AIWidget.refreshProvider();
      });

      root.querySelector('#gemini-test-btn')?.addEventListener('click', async () => {
        const v = keyInput.value.trim();
        if (!v) {
          testResult.classList.remove('hidden');
          testResult.className = 'text-xs p-2 rounded-lg bg-yellow-50 text-yellow-800 border border-yellow-200';
          testResult.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Saisissez d\'abord une clé API.';
          return;
        }
        testResult.classList.remove('hidden');
        testResult.className = 'text-xs p-2 rounded-lg bg-blue-50 text-blue-800 border border-blue-200';
        testResult.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Test de connexion à Gemini Pro...';
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${v}`;
          const r = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: 'Réponds en un mot : OK' }] }],
              generationConfig: { maxOutputTokens: 10 }
            })
          });
          if (r.ok) {
            testResult.className = 'text-xs p-2 rounded-lg bg-green-50 text-green-800 border border-green-200';
            testResult.innerHTML = '<i class="fa-solid fa-circle-check"></i> <strong>Connexion réussie !</strong> Gemini Pro est opérationnel. N\'oubliez pas d\'enregistrer la clé.';
          } else {
            const err = await r.text();
            testResult.className = 'text-xs p-2 rounded-lg bg-red-50 text-red-800 border border-red-200';
            testResult.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> <strong>Échec.</strong> Vérifiez votre clé (Statut ${r.status}).`;
          }
        } catch (e) {
          testResult.className = 'text-xs p-2 rounded-lg bg-red-50 text-red-800 border border-red-200';
          testResult.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Erreur réseau : ' + e.message;
        }
      });

      // Import/Export
      root.querySelector('#exp-json').addEventListener('click', () => {
        const data = window.DB.exportJSON();
        window.Utils.download('edumada_backup_' + window.Utils.today() + '.json', data, 'application/json');
        window.Utils.toast('Sauvegarde JSON exportée', 'success');
      });

      root.querySelector('#imp-json').addEventListener('click', () => {
        const html = `
          <div class="p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold"><i class="fa-solid fa-file-import text-orange-600 mr-2"></i>Importer JSON</h3>
              <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <p class="text-sm text-slate-600 mb-3">⚠️ L'import écrasera toutes les données actuelles.</p>
            <input type="file" id="json-file" accept=".json" class="input mb-3">
            <div class="flex justify-end gap-2">
              <button data-close class="btn btn-secondary">Annuler</button>
              <button id="imp-go" class="btn btn-primary"><i class="fa-solid fa-upload"></i>Importer</button>
            </div>
          </div>
        `;
        const ov = window.Utils.modal(html, { width: '28rem' });
        ov.querySelector('#imp-go').addEventListener('click', async () => {
          const f = ov.querySelector('#json-file').files[0];
          if (!f) return window.Utils.toast('Sélectionnez un fichier', 'warning');
          try {
            const text = await window.Utils.readFile(f);
            window.DB.importJSON(text);
            window.Utils.toast('Import réussi', 'success');
            ov.remove();
            window.App.render();
          } catch (e) {
            window.Utils.toast('Erreur : ' + e.message, 'error');
          }
        });
      });

      root.querySelector('#exp-pdf').addEventListener('click', () => {
        window.Views.reports.exportGlobalPDF();
      });

      root.querySelector('#imp-pdf').addEventListener('click', () => {
        const html = `
          <div class="p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-bold"><i class="fa-solid fa-file-pdf text-red-600 mr-2"></i>Importer PDF</h3>
              <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <p class="text-sm text-slate-600 mb-3">Importez un document PDF dans la bibliothèque Documents de l'app.</p>
            <input type="file" id="pdf-file" accept="application/pdf,.pdf" class="input mb-2">
            <input type="text" id="pdf-title" class="input mb-3" placeholder="Titre du document">
            <div class="flex justify-end gap-2">
              <button data-close class="btn btn-secondary">Annuler</button>
              <button id="pdf-go" class="btn btn-primary"><i class="fa-solid fa-upload"></i>Importer</button>
            </div>
          </div>
        `;
        const ov = window.Utils.modal(html, { width: '28rem' });
        ov.querySelector('#pdf-go').addEventListener('click', async () => {
          const f = ov.querySelector('#pdf-file').files[0];
          const title = ov.querySelector('#pdf-title').value.trim() || (f && f.name) || 'Document PDF';
          if (!f) return window.Utils.toast('Sélectionnez un fichier PDF', 'warning');
          if (f.size > 2 * 1024 * 1024) return window.Utils.toast('Fichier trop volumineux (max 2 Mo)', 'warning');
          const dataURL = await window.Utils.readFile(f, false);
          window.DB.add('documents', { title, type: 'Rapport', category: 'Importé', date: window.Utils.today(), author: 'Import', fileData: dataURL, fileName: f.name, description: 'Document PDF importé' });
          window.Utils.toast('PDF importé dans Documents', 'success');
          ov.remove();
        });
      });

      // Reset
      root.querySelector('#reset-all').addEventListener('click', () => {
        window.Utils.confirm('Réinitialiser toutes les données ? Cette opération efface intégralement la base.', () => {
          window.DB.resetAll();
          window.Utils.toast('Données réinitialisées', 'success');
          window.App.navigate('dashboard');
        }, { title: 'Réinitialisation totale', confirmLabel: 'Tout réinitialiser' });
      });
    }
  };
})();
