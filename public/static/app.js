// EduMada - Application principale
(function() {
  'use strict';

  const App = {
    currentView: 'dashboard',
    navItems: [
      { id: 'dashboard', icon: 'fa-chart-line', label: 'dashboard', color: '#1e40af' },
      { id: 'students', icon: 'fa-user-graduate', label: 'students', color: '#1e40af' },
      { id: 'teachers', icon: 'fa-chalkboard-user', label: 'teachers', color: '#7c3aed' },
      { id: 'classes', icon: 'fa-school', label: 'classes', color: '#0891b2' },
      { id: 'timetable', icon: 'fa-calendar-days', label: 'timetable', color: '#0d9488' },
      { id: 'attendance', icon: 'fa-clipboard-check', label: 'attendance', color: '#16a34a' },
      { id: 'grades', icon: 'fa-square-poll-vertical', label: 'grades', color: '#ca8a04' },
      { id: 'cashier', icon: 'fa-cash-register', label: 'cashier', color: '#dc2626', highlight: true },
      { id: 'hr', icon: 'fa-users-gear', label: 'hr', color: '#f97316', highlight: true },
      { id: 'documents', icon: 'fa-folder-open', label: 'documents', color: '#0284c7' },
      { id: 'reports', icon: 'fa-file-lines', label: 'reports', color: '#7e22ce' },
      { id: 'journal', icon: 'fa-book', label: 'journal', color: '#0ea5e9' },
      { id: 'settings', icon: 'fa-gear', label: 'settings', color: '#475569' },
    ],

    init() {
      window.Utils.applyAppearance();
      this.render();
      // Splash off
      setTimeout(() => {
        const s = document.getElementById('splash-screen');
        if (s) {
          s.classList.add('splash-hidden');
          setTimeout(() => s.remove(), 400);
        }
      }, 800);
      this.registerSW();
      // AI widget
      if (window.AIWidget) window.AIWidget.mount();
    },

    registerSW() {
      if (!('serviceWorker' in navigator)) return;
      // Enregistre le SW à la racine pour qu'il intercepte TOUT le site (scope: /)
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(reg => {
          // Vérification mise à jour à chaque chargement
          try { reg.update(); } catch(e) {}
          // Notification quand un nouveau SW est prêt
          reg.addEventListener('updatefound', () => {
            const newSW = reg.installing;
            if (!newSW) return;
            newSW.addEventListener('statechange', () => {
              if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
                if (window.Utils) window.Utils.toast('Nouvelle version disponible — rechargez la page.', 'info');
              }
            });
          });
        })
        .catch(err => console.warn('SW registration failed:', err));

      // NOTE : l'app fonctionne 100% hors-ligne (IndexedDB + Service Worker).
      // L'indicateur visuel "Mode hors ligne" a été retiré : il n'apporte plus
      // d'information utile à l'utilisateur puisque toutes les fonctionnalités
      // restent disponibles sans connexion.
    },

    render() {
      const root = document.getElementById('main-container');
      const t = window.I18n.t.bind(window.I18n);
      const brandName = this.getBrandName();
      root.innerHTML = `
        <div class="flex min-h-screen">
          <!-- Sidebar Desktop -->
          <aside class="sidebar hidden lg:flex w-64 flex-col border-r border-slate-200 bg-white">
            <div class="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
              <div id="brand-logo" class="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white shadow-lg overflow-hidden flex-shrink-0">
                <i class="fa-solid fa-graduation-cap"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div id="brand-name" class="font-extrabold text-slate-800 leading-tight text-sm truncate" title="${window.Utils.escapeHtml(brandName)}">${window.Utils.escapeHtml(brandName)}</div>
                <div class="text-[11px] text-slate-500 truncate">Gestion scolaire Premium</div>
              </div>
            </div>
            <nav id="side-nav" class="flex-1 px-3 py-4 space-y-1 overflow-y-auto"></nav>
            <div class="p-3 border-t border-slate-100 copyright-block">
              <div class="flex items-center gap-2 text-[10.5px] leading-snug">
                <i class="fa-solid fa-copyright text-accent"></i>
                <div class="min-w-0">
                  <div class="font-semibold text-slate-700 truncate">© 2026 SCHOOL MANAGER MG</div>
                  <div class="text-slate-500 text-[10px] truncate">RAMAH CORPORATION</div>
                </div>
              </div>
            </div>
          </aside>

          <!-- Main -->
          <div class="flex-1 flex flex-col min-w-0">
            <header class="topbar sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
              <div class="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3">
                <button id="menu-toggle" class="lg:hidden btn btn-secondary !p-2"><i class="fa-solid fa-bars"></i></button>
                <!-- Raccourcis langue & devise -->
                <div class="quick-shortcuts flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                  <div class="relative">
                    <button id="quick-lang" class="shortcut-btn flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition" title="Langue">
                      <i class="fa-solid fa-globe text-blue-500"></i>
                      <span id="quick-lang-label" class="text-xs font-bold text-slate-700 uppercase">${window.I18n.lang()}</span>
                      <i class="fa-solid fa-chevron-down text-[9px] text-slate-400"></i>
                    </button>
                    <div id="quick-lang-menu" class="hidden absolute left-0 top-full mt-1 w-40 bg-white rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden">
                      <button data-lang="fr" class="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2"><span class="text-base">🇫🇷</span><span class="font-medium">Français</span></button>
                      <button data-lang="mg" class="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2"><span class="text-base">🇲🇬</span><span class="font-medium">Malagasy</span></button>
                    </div>
                  </div>
                  <div class="relative">
                    <button id="quick-curr" class="shortcut-btn flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition" title="Devise">
                      <i class="fa-solid fa-coins text-amber-500"></i>
                      <span id="quick-curr-label" class="text-xs font-bold text-slate-700">${window.DB.settings.currency || 'Ar'}</span>
                      <i class="fa-solid fa-chevron-down text-[9px] text-slate-400"></i>
                    </button>
                    <div id="quick-curr-menu" class="hidden absolute left-0 top-full mt-1 w-48 bg-white rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden">
                      <button data-curr="Ar" class="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2"><i class="fa-solid fa-coins text-amber-500"></i><span class="font-medium">Ariary (Ar)</span></button>
                      <button data-curr="FMG" class="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2"><i class="fa-solid fa-money-bill text-emerald-500"></i><span class="font-medium">FMG <span class="text-[10px] text-slate-400">(×5)</span></span></button>
                    </div>
                  </div>
                </div>
                <div class="flex-1 min-w-0">
                  <h1 id="page-title" class="text-base sm:text-lg font-bold text-slate-800 truncate">${t('dashboard')}</h1>
                  <p id="page-subtitle" class="text-[11px] sm:text-xs text-slate-500 truncate"></p>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                  <button id="quick-search" class="btn btn-secondary !p-2 hidden sm:inline-flex" title="${t('search')}"><i class="fa-solid fa-magnifying-glass"></i></button>
                  <button id="toggle-theme" class="btn btn-secondary !p-2" title="${t('theme')}"><i class="fa-solid fa-moon"></i></button>
                </div>
              </div>
            </header>

            <main id="view-container" class="flex-1 p-4 sm:p-6 pb-24 lg:pb-6"></main>

            <!-- Bottom nav mobile -->
            <nav id="bottom-nav" class="bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5"></nav>
          </div>

          <!-- Drawer mobile -->
          <div id="drawer" class="fixed inset-0 z-50 hidden">
            <div class="absolute inset-0 bg-slate-900/50" data-close-drawer></div>
            <div class="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-xl animate-slide-in flex flex-col">
              <div class="flex items-center justify-between px-5 py-4 border-b">
                <div class="flex items-center gap-2 min-w-0">
                  <div id="drawer-logo" class="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0"><img src="/static/img/logo-men.png" class="w-full h-full object-contain p-0.5" alt="Logo"></div>
                  <div class="min-w-0">
                    <div id="drawer-brand-name" class="font-extrabold text-slate-800 leading-tight text-sm truncate">${window.Utils.escapeHtml(brandName)}</div>
                    <div class="text-[10px] text-slate-500 truncate">Gestion scolaire Premium</div>
                  </div>
                </div>
                <button data-close-drawer class="btn btn-secondary !p-2" title="Fermer"><i class="fa-solid fa-xmark"></i></button>
              </div>
              <nav id="drawer-nav" class="flex-1 p-3 space-y-1 overflow-y-auto"></nav>
              <div class="p-3 border-t border-slate-100">
                <div class="flex items-center gap-2 text-[10.5px] leading-snug">
                  <i class="fa-solid fa-copyright text-accent"></i>
                  <div class="min-w-0">
                    <div class="font-semibold text-slate-700 truncate">© 2026 SCHOOL MANAGER MG</div>
                    <div class="text-slate-500 text-[10px] truncate">RAMAH CORPORATION</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="toast-container"></div>
      `;

      this.renderNav();
      this.bindGlobalEvents();
      this.navigate(this.currentView);
      this.updateBrandLogo();
      this.updateBrandName();
    },

    getBrandName() {
      const sn = window.DB && window.DB.data && window.DB.data.meta && window.DB.data.meta.schoolName;
      return (sn && sn.trim()) ? sn.trim() : 'SCHOOL MANAGER MG';
    },

    updateBrandName() {
      const name = this.getBrandName();
      const a = document.getElementById('brand-name');
      if (a) { a.textContent = name; a.setAttribute('title', name); }
      const b = document.getElementById('drawer-brand-name');
      if (b) b.textContent = name;
      // Met à jour titre de page si rien d'autre
      const subt = document.getElementById('page-subtitle');
      if (subt) {
        const meta = window.DB.data.meta;
        subt.textContent = (meta.schoolName ? meta.schoolName + ' · ' : '') + (meta.schoolYear || new Date().getFullYear());
      }
      // Met aussi à jour le splash si encore présent
      try { document.title = name + ' — Gestion Scolaire'; } catch(e){}
    },

    updateBrandLogo() {
      const el = document.getElementById('brand-logo');
      if (!el) return;
      const logo = window.DB.settings.schoolLogo;
      if (logo) {
        el.innerHTML = `<img src="${logo}" class="w-full h-full object-cover" alt="logo">`;
      } else {
        // Logo officiel MEN par défaut
        el.classList.remove('bg-accent');
        el.classList.add('bg-white', 'border', 'border-slate-200');
        el.innerHTML = '<img src="/static/img/logo-men.png" class="w-full h-full object-contain p-0.5" alt="MEN">';
      }
    },

    renderNav() {
      const t = window.I18n.t.bind(window.I18n);
      const side = document.getElementById('side-nav');
      const drawer = document.getElementById('drawer-nav');
      const bottom = document.getElementById('bottom-nav');

      const itemHTML = (it, isMobile) => {
        const highlight = it.highlight ? ' ring-1 ring-orange-200' : '';
        return `
          <button data-nav="${it.id}" class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50${highlight}">
            <i class="fa-solid ${it.icon} w-5 text-center" style="color:${it.color}"></i>
            <span class="truncate">${t(it.label)}</span>
            ${it.highlight ? '<span class="ml-auto badge badge-orange !text-[10px]">★</span>' : ''}
          </button>
        `;
      };
      side.innerHTML = this.navItems.map(it => itemHTML(it)).join('');
      drawer.innerHTML = this.navItems.map(it => itemHTML(it)).join('');

      // Bottom 5 items: dashboard, students, classes, cashier, more
      const bottomItems = [
        this.navItems[0], this.navItems[1], this.navItems[7], this.navItems[8],
        { id: '__more', icon: 'fa-ellipsis', label: 'more', color: '#475569' }
      ];
      bottom.innerHTML = bottomItems.map(it => `
        <button data-nav="${it.id}" class="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-slate-600 hover:bg-slate-50">
          <i class="fa-solid ${it.icon} text-lg" style="color:${it.color}"></i>
          <span class="truncate">${it.label === 'more' ? 'Plus' : t(it.label)}</span>
        </button>
      `).join('');

      // Navigation bindings
      document.querySelectorAll('[data-nav]').forEach(b => {
        b.addEventListener('click', () => {
          const id = b.dataset.nav;
          if (id === '__more') return this.openDrawer();
          this.navigate(id);
          this.closeDrawer();
        });
      });
    },

    bindGlobalEvents() {
      document.getElementById('menu-toggle')?.addEventListener('click', () => this.openDrawer());
      document.querySelectorAll('[data-close-drawer]').forEach(e => e.addEventListener('click', () => this.closeDrawer()));
      document.getElementById('toggle-theme')?.addEventListener('click', () => {
        const before = window.DB.settings.theme;
        window.DB.settings.theme = window.DB.settings.theme === 'dark' ? 'light' : 'dark';
        window.DB.saveSettings();
        window.Utils.applyAppearance();
        this.updateThemeIcon();
        if (window.Journal) window.Journal.log('settings', `Thème changé : ${before} → ${window.DB.settings.theme}`);
      });
      this.updateThemeIcon();
      document.getElementById('quick-search')?.addEventListener('click', () => this.openQuickSearch());
      this.bindShortcuts();
    },

    bindShortcuts() {
      const langBtn = document.getElementById('quick-lang');
      const langMenu = document.getElementById('quick-lang-menu');
      const currBtn = document.getElementById('quick-curr');
      const currMenu = document.getElementById('quick-curr-menu');

      const closeAll = () => {
        langMenu?.classList.add('hidden');
        currMenu?.classList.add('hidden');
      };

      langBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        currMenu?.classList.add('hidden');
        langMenu?.classList.toggle('hidden');
      });
      currBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        langMenu?.classList.add('hidden');
        currMenu?.classList.toggle('hidden');
      });
      document.addEventListener('click', closeAll);

      langMenu?.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const l = b.dataset.lang;
        window.I18n.setLang(l);
        window.Utils.toast('Langue : ' + (l === 'fr' ? 'Français' : 'Malagasy'), 'success');
        if (window.Journal) window.Journal.log('settings', 'Langue changée : ' + l);
        window.App.render();
      }));

      currMenu?.querySelectorAll('[data-curr]').forEach(b => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const c = b.dataset.curr;
        window.DB.settings.currency = c;
        window.DB.saveSettings();
        const lbl = document.getElementById('quick-curr-label');
        if (lbl) lbl.textContent = c;
        closeAll();
        window.Utils.toast('Devise : ' + c, 'success');
        if (window.Journal) window.Journal.log('settings', 'Devise changée : ' + c);
        // Rafraichir vue courante pour MAJ des montants
        window.App.navigate(window.App.currentView);
      }));
    },

    updateThemeIcon() {
      const ic = document.querySelector('#toggle-theme i');
      if (ic) ic.className = 'fa-solid ' + (window.DB.settings.theme === 'dark' ? 'fa-sun' : 'fa-moon');
    },

    openDrawer() { document.getElementById('drawer').classList.remove('hidden'); },
    closeDrawer() { document.getElementById('drawer').classList.add('hidden'); },

    navigate(viewId) {
      this.currentView = viewId;
      const t = window.I18n.t.bind(window.I18n);
      document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === viewId));
      const item = this.navItems.find(i => i.id === viewId);
      const title = document.getElementById('page-title');
      if (title) title.textContent = item ? t(item.label) : t(viewId);
      const sub = document.getElementById('page-subtitle');
      if (sub) sub.textContent = (window.DB.data.meta.schoolName ? window.DB.data.meta.schoolName + ' · ' : '') + (window.DB.data.meta.schoolYear || new Date().getFullYear());
      if (window.Journal) window.Journal.log('navigation', 'Accès à la section : ' + (item ? t(item.label) : viewId));

      const c = document.getElementById('view-container');
      c.innerHTML = '<div class="animate-fade-in"></div>';
      const target = c.firstElementChild;
      const view = window.Views && window.Views[viewId];
      if (view && typeof view.render === 'function') {
        try { view.render(target); }
        catch (e) {
          console.error(e);
          target.innerHTML = '<div class="card p-8 text-center text-red-600">Erreur de chargement : ' + window.Utils.escapeHtml(e.message) + '</div>';
        }
      } else {
        target.innerHTML = '<div class="card p-8 text-center text-slate-500">Vue introuvable</div>';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    openQuickSearch() {
      const t = window.I18n.t.bind(window.I18n);
      const html = `
        <div class="p-5">
          <div class="flex items-center gap-2 mb-3">
            <i class="fa-solid fa-magnifying-glass text-slate-400"></i>
            <input id="qs-input" class="input border-0 flex-1" placeholder="${t('search')}" autofocus>
            <button class="btn btn-secondary !p-2" data-close><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div id="qs-results" class="max-h-80 overflow-y-auto"></div>
        </div>
      `;
      const overlay = window.Utils.modal(html, { width: '32rem' });
      const inp = overlay.querySelector('#qs-input');
      const res = overlay.querySelector('#qs-results');
      const search = () => {
        const q = inp.value.toLowerCase().trim();
        if (!q) { res.innerHTML = '<p class="text-sm text-slate-500 p-3">Tapez pour rechercher dans les élèves, enseignants, classes...</p>'; return; }
        const all = [];
        window.DB.list('students').forEach(s => all.push({ type: 'Élève', icon: 'fa-user-graduate', label: (s.firstName||'') + ' ' + (s.lastName||''), nav: 'students' }));
        window.DB.list('teachers').forEach(s => all.push({ type: 'Enseignant', icon: 'fa-chalkboard-user', label: (s.firstName||'') + ' ' + (s.lastName||''), nav: 'teachers' }));
        window.DB.list('classes').forEach(s => all.push({ type: 'Classe', icon: 'fa-school', label: s.name || '', nav: 'classes' }));
        const found = all.filter(x => x.label.toLowerCase().includes(q)).slice(0, 20);
        if (!found.length) { res.innerHTML = '<p class="text-sm text-slate-500 p-3">Aucun résultat</p>'; return; }
        res.innerHTML = found.map(f => `<button data-nav="${f.nav}" class="qs-item w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 text-left">
          <i class="fa-solid ${f.icon} text-accent w-5"></i>
          <div class="flex-1 min-w-0"><div class="font-medium text-sm text-slate-800 truncate">${window.Utils.escapeHtml(f.label)}</div><div class="text-xs text-slate-500">${f.type}</div></div>
        </button>`).join('');
        res.querySelectorAll('.qs-item').forEach(b => b.addEventListener('click', () => { App.navigate(b.dataset.nav); overlay.remove(); }));
      };
      inp.addEventListener('input', search);
      search();
    }
  };

  window.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
  if (document.readyState === 'interactive' || document.readyState === 'complete') App.init();
})();
