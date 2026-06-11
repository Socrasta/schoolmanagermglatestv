/* ============================================================
   SCHOOL MANAGER MG — Authentification PIN + Mot de passe
   Design intégré au thème de l'application (bleu MEN + orange)
   API : Auth.showLogin() → Promise<user>
         Auth.confirmLogout()
   ============================================================ */
(function (global) {
  'use strict';

  // Construit les initiales d'un nom (max 2 lettres)
  function initials(name) {
    if (!name) return '?';
    return name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map(w => w[0].toUpperCase()).join('') || '?';
  }

  function escapeHtml(s) {
    if (window.Utils && window.Utils.escapeHtml) return window.Utils.escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const Auth = {
    failedAttempts: 0,
    lockoutUntil: 0,

    /**
     * Affiche l'écran de connexion (PIN + mot de passe).
     * Renvoie une Promise<user> qui résout quand l'authentification réussit.
     */
    showLogin() {
      return new Promise((resolve) => {
        // === Réinitialiser les compteurs d'échec à chaque affichage ===
        // L'utilisateur ne doit JAMAIS voir un message "tentative restante"
        // au premier démarrage de l'application.
        Auth.failedAttempts = 0;
        Auth.lockoutUntil = 0;

        // 1) Masquer le splash screen pour éviter un clignotement
        const splash = document.getElementById('splash-screen');
        if (splash) {
          splash.classList.add('splash-hidden');
          setTimeout(() => splash.remove(), 200);
        }

        // 2) Préparer le conteneur racine
        let root = document.getElementById('auth-root');
        if (!root) {
          root = document.createElement('div');
          root.id = 'auth-root';
          document.body.appendChild(root);
        }

        const settings = window.DB.settings || {};
        const users = (window.DB.data && window.DB.data.users) || [];
        const meta = (window.DB.data && window.DB.data.meta) || {};

        // Logo : on préfère la photo de l'école si définie, sinon le logo MEN
        const logoSrc = settings.schoolLogo || '/static/img/logo-men.png';
        // Image de fond : bâtiment MEN (présent dans /static/img)
        const bgImg = '/static/img/men-building.jpg';

        const schoolName = (meta.schoolName && meta.schoolName.trim()) ? meta.schoolName.trim() : 'SCHOOL MANAGER MG';
        const schoolYear = meta.schoolYear ? ` · ${escapeHtml(meta.schoolYear)}` : '';

        const html = `
          <div class="auth-screen">
            <div class="auth-bg" style="background-image:url('${bgImg}')"></div>
            <div class="auth-overlay"></div>

            <div class="auth-card" id="auth-card">
              <!-- Marque -->
              <div class="auth-brand">
                <div class="auth-logo">
                  <img src="${logoSrc}" alt="logo"/>
                </div>
                <div class="auth-brand-text">
                  <h1 class="auth-title">${escapeHtml(schoolName)}</h1>
                  <p class="auth-subtitle">
                    <i class="fa-solid fa-graduation-cap"></i>
                    <span>Gestion scolaire Premium${schoolYear}</span>
                  </p>
                  <p class="auth-ministry">Ministère de l'Éducation Nationale · Madagascar</p>
                </div>
              </div>

              <!-- Onglets -->
              <div class="auth-tabs">
                <button class="auth-tab active" data-tab="login" type="button">
                  <i class="fa-solid fa-key"></i> Connexion
                </button>
                <button class="auth-tab" data-tab="users" type="button">
                  <i class="fa-solid fa-users"></i> Comptes
                </button>
              </div>

              <!-- Panneau Connexion -->
              <div id="auth-panel-login" class="auth-panel active">
                <div class="auth-field">
                  <label><i class="fa-solid fa-hashtag"></i> Code PIN (4 chiffres)</label>
                  <div class="auth-input-wrap">
                    <input type="password" id="auth-pin" maxlength="4" inputmode="numeric"
                           pattern="[0-9]{4}" placeholder="Entrez votre code PIN à 4 chiffres"
                           autocomplete="off"/>
                    <button type="button" class="auth-toggle" id="pin-toggle" title="Afficher/Masquer">
                      <i class="fa-solid fa-eye"></i>
                    </button>
                  </div>
                </div>

                <div class="auth-field">
                  <label><i class="fa-solid fa-lock"></i> Mot de passe</label>
                  <div class="auth-input-wrap">
                    <input type="password" id="auth-password"
                           placeholder="Entrez votre mot de passe"
                           autocomplete="current-password"/>
                    <button type="button" class="auth-toggle" id="pwd-toggle" title="Afficher/Masquer">
                      <i class="fa-solid fa-eye"></i>
                    </button>
                  </div>
                </div>

                <div id="auth-error" class="auth-error" style="display:none"></div>

                <button class="auth-btn" id="btn-login" type="button">
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                  <span>Se connecter</span>
                </button>

                <div class="auth-help">
                  <i class="fa-solid fa-circle-info"></i>
                  <div>
                    Compte administrateur par défaut :
                    PIN <span class="auth-code">1234</span> ·
                    Mot de passe <span class="auth-code">admin</span>
                  </div>
                </div>
              </div>

              <!-- Panneau Comptes -->
              <div id="auth-panel-users" class="auth-panel">
                <p class="auth-users-label">
                  <i class="fa-solid fa-hand-pointer"></i>
                  <span>Cliquez sur un compte pour pré-remplir votre PIN</span>
                </p>
                <div class="auth-users-list">
                  ${users.length === 0
                    ? `<div style="text-align:center;color:#94a3b8;padding:24px;font-size:13px"><i class="fa-solid fa-user-slash" style="font-size:24px;margin-bottom:8px;display:block"></i>Aucun compte enregistré</div>`
                    : users.map(u => {
                      const avatar = u.avatar
                        ? `<img src="${u.avatar}" alt=""/>`
                        : escapeHtml(initials(u.name));
                      return `
                        <button type="button" class="auth-user-card" data-user="${escapeHtml(u.id)}">
                          <div class="auth-user-avatar">${avatar}</div>
                          <div class="auth-user-info">
                            <div class="auth-user-name">${escapeHtml(u.name || 'Sans nom')}</div>
                            <div class="auth-user-role">
                              ${u.isAdmin
                                ? '<span class="auth-user-tag tag-admin"><i class="fa-solid fa-crown"></i> Administrateur</span>'
                                : `<span class="auth-user-tag tag-user"><i class="fa-solid fa-user"></i> ${escapeHtml(u.role || 'Utilisateur')}</span>`}
                            </div>
                          </div>
                          <i class="fa-solid fa-chevron-right auth-user-arrow"></i>
                        </button>
                      `;
                    }).join('')}
                </div>
              </div>

              <!-- Pied -->
              <div class="auth-footer">
                <div class="auth-corp"><i class="fa-solid fa-copyright"></i> 2026 SCHOOL MANAGER MG</div>
                <div class="auth-corp-sub">RAMAH CORPORATION</div>
                <div class="auth-corp-tagline">Tous droits réservés · Fonctionne hors-ligne</div>
              </div>
            </div>
          </div>
        `;

        root.innerHTML = html;

        // === Bindings ===
        const card = document.getElementById('auth-card');
        const pinInput = document.getElementById('auth-pin');
        const pwdInput = document.getElementById('auth-password');
        const errEl = document.getElementById('auth-error');
        const btnLogin = document.getElementById('btn-login');

        // Switch onglets
        document.querySelectorAll('.auth-tab').forEach(t => {
          t.addEventListener('click', () => {
            document.querySelectorAll('.auth-tab').forEach(x => x.classList.remove('active'));
            t.classList.add('active');
            document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
            const target = document.getElementById('auth-panel-' + t.dataset.tab);
            if (target) target.classList.add('active');
          });
        });

        // PIN : uniquement chiffres, max 4
        pinInput.addEventListener('input', (e) => {
          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
        });
        pinInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); btnLogin.click(); }
        });
        pwdInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); btnLogin.click(); }
        });

        // Toggle visibility
        const togglePassword = (input, toggleBtn) => {
          toggleBtn.addEventListener('click', () => {
            const isPwd = input.type === 'password';
            input.type = isPwd ? 'text' : 'password';
            const icon = toggleBtn.querySelector('i');
            if (icon) icon.className = isPwd ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
          });
        };
        togglePassword(pinInput, document.getElementById('pin-toggle'));
        togglePassword(pwdInput, document.getElementById('pwd-toggle'));

        // Click sur compte → pré-remplir PIN, focus password
        document.querySelectorAll('.auth-user-card').forEach(c => {
          c.addEventListener('click', () => {
            const userId = c.dataset.user;
            const user = users.find(u => u.id === userId);
            if (!user) return;
            // Retour à l'onglet connexion
            document.querySelector('[data-tab="login"]').click();
            pinInput.value = String(user.pin || '');
            // Focus password
            setTimeout(() => pwdInput.focus(), 100);
            if (window.Utils && window.Utils.toast) {
              window.Utils.toast(`Saisissez le mot de passe de ${user.name}`, 'info');
            }
          });
        });

        // Affichage des erreurs
        const showError = (msg) => {
          errEl.style.display = 'flex';
          errEl.innerHTML = msg;
        };
        const hideError = () => {
          errEl.style.display = 'none';
          errEl.innerHTML = '';
        };

        // Bouton de connexion
        btnLogin.addEventListener('click', () => {
          // Vérification du verrouillage
          if (Auth.lockoutUntil > Date.now()) {
            const left = Math.ceil((Auth.lockoutUntil - Date.now()) / 1000);
            showError(`<i class="fa-solid fa-clock"></i><span>Trop de tentatives. Réessayez dans <strong>${left}s</strong>.</span>`);
            return;
          }

          // ⚠️ Toujours rogner les espaces blancs (saisie clavier, autocomplete, copier-coller,
          // gestionnaires de mots de passe peuvent insérer des espaces invisibles).
          // On nettoie aussi les caractères de contrôle (NBSP, ZWSP, RTL marker…).
          const cleanInput = (v) => String(v == null ? '' : v)
            .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')  // espaces invisibles
            .trim();
          const pin = cleanInput(pinInput.value);
          const pwd = cleanInput(pwdInput.value);

          if (pin.length !== 4) {
            showError('<i class="fa-solid fa-triangle-exclamation"></i><span>Le code PIN doit comporter <strong>4 chiffres</strong>.</span>');
            pinInput.focus();
            return;
          }
          if (!pwd) {
            showError('<i class="fa-solid fa-triangle-exclamation"></i><span>Veuillez saisir votre mot de passe.</span>');
            pwdInput.focus();
            return;
          }

          const user = window.DB.verifyCredentials(pin, pwd);
          if (user) {
            // Succès
            Auth.failedAttempts = 0;
            window.DB.login(user.id);
            hideError();
            card.classList.add('auth-success');
            // Petit toast de bienvenue
            if (window.Utils && window.Utils.toast) {
              window.Utils.toast(`Bienvenue ${user.name} !`, 'success');
            }
            setTimeout(() => {
              const r = document.getElementById('auth-root');
              if (r) r.remove();
              resolve(user);
            }, 420);
          } else {
            // Échec
            Auth.failedAttempts++;
            if (Auth.failedAttempts >= 5) {
              Auth.lockoutUntil = Date.now() + 30000;
              Auth.failedAttempts = 0;
              showError('<i class="fa-solid fa-lock"></i><span>Trop de tentatives. <strong>Verrouillage 30 secondes</strong>.</span>');
            } else {
              const left = 5 - Auth.failedAttempts;
              showError(`<i class="fa-solid fa-circle-xmark"></i><span>PIN ou mot de passe incorrect (<strong>${left}</strong> tentative${left>1?'s':''} restante${left>1?'s':''}).</span>`);
            }
            card.classList.add('auth-shake');
            setTimeout(() => card.classList.remove('auth-shake'), 500);
            // Reset PIN + focus
            pinInput.value = '';
            pinInput.focus();
          }
        });

        // Focus initial
        setTimeout(() => {
          try { pinInput.focus(); } catch(e) {}
        }, 200);
      });
    },

    /**
     * Affiche une confirmation de déconnexion avant logout.
     */
    confirmLogout() {
      if (window.Utils && typeof window.Utils.confirm === 'function') {
        window.Utils.confirm(
          'Voulez-vous vraiment vous déconnecter de votre session ?',
          () => Auth.doLogout(),
          { title: 'Déconnexion', confirmLabel: '<i class="fa-solid fa-arrow-right-from-bracket"></i> Déconnexion' }
        );
      } else if (window.confirm('Voulez-vous vraiment vous déconnecter ?')) {
        Auth.doLogout();
      }
    },

    doLogout() {
      try {
        if (window.DB && window.DB.flush) window.DB.flush();
      } catch (e) {}
      window.DB.logout();
      window.location.reload();
    },

    logoutAndReload() { this.doLogout(); }
  };

  global.Auth = Auth;
})(window);
